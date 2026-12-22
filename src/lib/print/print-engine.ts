import JSZip from "jszip";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import sharp from "sharp";
import { getDataStoreIfNeeded } from "./store-helper";
import { getProductZoneGeometry } from "@/lib/domain/constraints";
import {
  CsvMergeRow,
  DesignDocument,
  OrderRecord,
  ProductDefinition,
  ProductionFileRecord,
  ProofVersionRecord,
} from "@/lib/domain/types";
import { composeDesignSvg } from "./svg-composer";

const MM_TO_PT = 72 / 25.4;
export const MAX_SYNC_CSV_MERGE_ROWS = 100;

async function svgToPrintPngBuffer(
  svgString: string,
  totalWidthMm: number,
  totalHeightMm: number,
  dpi: number
): Promise<Buffer> {
  // Clamp extreme pixel outputs for 600 DPI huge sheets while preserving true 300/600 DPI on normal formats
  const targetPxWidth = Math.min(
    4800,
    Math.max(300, Math.round((totalWidthMm / 25.4) * dpi))
  );
  const targetPxHeight = Math.min(
    4800,
    Math.max(300, Math.round((totalHeightMm / 25.4) * dpi))
  );

  return sharp(Buffer.from(svgString, "utf8"), { density: dpi })
    .resize(targetPxWidth, targetPxHeight, { fit: "fill" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function pngToPrintPdfBuffer(
  pngBuffer: Buffer,
  trimWidthMm: number,
  trimHeightMm: number,
  bleedMm: number,
  metadataTitle: string
): Promise<Buffer> {
  const totalW = trimWidthMm + bleedMm * 2;
  const totalH = trimHeightMm + bleedMm * 2;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(metadataTitle);
  pdfDoc.setCreator("Foundry Press Print-File Engine v1.0");
  pdfDoc.setProducer("Foundry Press Web-to-Print Platform");

  const pageWidthPt = totalW * MM_TO_PT;
  const pageHeightPt = totalH * MM_TO_PT;
  const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

  const pngImage = await pdfDoc.embedPng(pngBuffer);
  page.drawImage(pngImage, {
    x: 0,
    y: 0,
    width: pageWidthPt,
    height: pageHeightPt,
  });

  // Draw crisp vector trim crop marks when bleed > 0
  if (bleedMm > 0) {
    const bPt = bleedMm * MM_TO_PT;
    const markLen = Math.min(bPt * 0.85, 8);
    const markColor = rgb(0.1, 0.1, 0.1);

    const corners = [
      { x: bPt, y: bPt, dx: -1, dy: -1 },
      { x: pageWidthPt - bPt, y: bPt, dx: 1, dy: -1 },
      { x: bPt, y: pageHeightPt - bPt, dx: -1, dy: 1 },
      { x: pageWidthPt - bPt, y: pageHeightPt - bPt, dx: 1, dy: 1 },
    ];

    for (const c of corners) {
      page.drawLine({
        start: { x: c.x, y: c.y },
        end: { x: c.x + c.dx * markLen, y: c.y },
        thickness: 0.5,
        color: markColor,
      });
      page.drawLine({
        start: { x: c.x, y: c.y },
        end: { x: c.x, y: c.y + c.dy * markLen },
        thickness: 0.5,
        color: markColor,
      });
    }
  }

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  page.drawText(metadataTitle, {
    x: 4,
    y: 3,
    size: 4.5,
    font,
    color: rgb(0.45, 0.45, 0.45),
    opacity: 0.65,
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export async function generateProofPreviewPng(
  product: ProductDefinition,
  design: DesignDocument
): Promise<Buffer> {
  const svg = composeDesignSvg({
    product,
    design,
    includeBleedCanvas: true,
    includeProofGuides: true,
  });
  const geom = getProductZoneGeometry(product, design.widthMm, design.heightMm);
  return svgToPrintPngBuffer(
    svg,
    geom.totalWithBleedWidthMm,
    geom.totalWithBleedHeightMm,
    120
  );
}

function sanitizeRowSlug(row: CsvMergeRow, index: number): string {
  const candidate =
    row.bib_number ||
    row.number ||
    row.serial ||
    row.athlete_name ||
    row.name ||
    `row-${index + 1}`;
  const clean = candidate.replace(/[^A-Za-z0-9-_]/g, "").slice(0, 24);
  return clean || `row-${index + 1}`;
}

/**
 * Generates server-side production-ready high-resolution PDF, PNG, and per-row CSV files
 * strictly gated by an APPROVED proof version (§ 07 & § 08).
 */
export async function generateOrderProductionOutputs(params: {
  order: OrderRecord;
  product: ProductDefinition;
  approvedProof: ProofVersionRecord;
}): Promise<ProductionFileRecord[]> {
  const { order, product, approvedProof } = params;

  if (approvedProof.status !== "APPROVED") {
    throw new Error(
      `Approval Gate Blocked: Proof v${approvedProof.version} has status "${approvedProof.status}". Print-ready files only unlock after customer proof approval.`
    );
  }

  const store = getDataStoreIfNeeded();
  const folderName = order.outputFolderName;
  const design = approvedProof.design;
  const geom = getProductZoneGeometry(product, design.widthMm, design.heightMm);

  const zip = new JSZip();
  const folderInZip = zip.folder(folderName)!;

  const stagedFiles: Array<Omit<ProductionFileRecord, "id" | "createdAt">> = [];

  // 1. Master High-Res PNG & PDF
  const masterSvg = composeDesignSvg({
    product,
    design,
    includeBleedCanvas: true,
    includeProofGuides: false,
  });
  const masterPng = await svgToPrintPngBuffer(
    masterSvg,
    geom.totalWithBleedWidthMm,
    geom.totalWithBleedHeightMm,
    product.dpi
  );
  const masterPdf = await pngToPrintPdfBuffer(
    masterPng,
    geom.trimWidthMm,
    geom.trimHeightMm,
    geom.bleedMm,
    `${order.orderNumber} | ${product.name} | ${geom.trimWidthMm}x${geom.trimHeightMm}mm + ${geom.bleedMm}mm Bleed @ ${product.dpi}DPI`
  );

  const basePrefix = folderName.replace(/_Output$/, "");
  const masterPngName = `${basePrefix}_master_${product.dpi}dpi.png`;
  const masterPdfName = `${basePrefix}_master_${product.dpi}dpi.pdf`;

  const masterPngPath = await store.saveStorageObject(
    "production-outputs",
    `${folderName}/${masterPngName}`,
    masterPng,
    "image/png"
  );
  const masterPdfPath = await store.saveStorageObject(
    "production-outputs",
    `${folderName}/${masterPdfName}`,
    masterPdf,
    "application/pdf"
  );

  folderInZip.file(masterPngName, masterPng);
  folderInZip.file(masterPdfName, masterPdf);

  stagedFiles.push(
    {
      orderId: order.id,
      proofVersionId: approvedProof.id,
      folderName,
      fileName: masterPdfName,
      fileKind: "MASTER_PDF",
      storagePath: masterPdfPath,
      mimeType: "application/pdf",
      byteSize: masterPdf.byteLength,
      dpi: product.dpi,
      bleedMm: geom.bleedMm,
      rowIndex: null,
    },
    {
      orderId: order.id,
      proofVersionId: approvedProof.id,
      folderName,
      fileName: masterPngName,
      fileKind: "MASTER_PNG",
      storagePath: masterPngPath,
      mimeType: "image/png",
      byteSize: masterPng.byteLength,
      dpi: product.dpi,
      bleedMm: geom.bleedMm,
      rowIndex: null,
    }
  );

  // 2. CSV Variable-Data Merge per-row outputs (§ 07)
  const csvRows = approvedProof.csvRows ?? [];
  if (csvRows.length > MAX_SYNC_CSV_MERGE_ROWS) {
    throw new Error(
      `CSV batch exceeds synchronous limit of ${MAX_SYNC_CSV_MERGE_ROWS} rows.`
    );
  }

  for (let i = 0; i < csvRows.length; i++) {
    const row = csvRows[i];
    const rowSlug = sanitizeRowSlug(row, i);
    const rowPrefix = `row-${String(i + 1).padStart(3, "0")}_${rowSlug}`;
    const rowSvg = composeDesignSvg({
      product,
      design,
      csvRow: row,
      includeBleedCanvas: true,
      includeProofGuides: false,
    });
    const rowPng = await svgToPrintPngBuffer(
      rowSvg,
      geom.totalWithBleedWidthMm,
      geom.totalWithBleedHeightMm,
      product.dpi
    );
    const rowPdf = await pngToPrintPdfBuffer(
      rowPng,
      geom.trimWidthMm,
      geom.trimHeightMm,
      geom.bleedMm,
      `${order.orderNumber} | Row ${i + 1} (${rowSlug}) | ${product.dpi}DPI`
    );

    const rowPngName = `csv_rows/${rowPrefix}.png`;
    const rowPdfName = `csv_rows/${rowPrefix}.pdf`;

    const savedRowPng = await store.saveStorageObject(
      "production-outputs",
      `${folderName}/${rowPngName}`,
      rowPng,
      "image/png"
    );
    const savedRowPdf = await store.saveStorageObject(
      "production-outputs",
      `${folderName}/${rowPdfName}`,
      rowPdf,
      "application/pdf"
    );

    folderInZip.file(rowPngName, rowPng);
    folderInZip.file(rowPdfName, rowPdf);

    stagedFiles.push(
      {
        orderId: order.id,
        proofVersionId: approvedProof.id,
        folderName,
        fileName: `${rowPrefix}.pdf`,
        fileKind: "CSV_ROW_PDF",
        storagePath: savedRowPdf,
        mimeType: "application/pdf",
        byteSize: rowPdf.byteLength,
        dpi: product.dpi,
        bleedMm: geom.bleedMm,
        rowIndex: i + 1,
      },
      {
        orderId: order.id,
        proofVersionId: approvedProof.id,
        folderName,
        fileName: `${rowPrefix}.png`,
        fileKind: "CSV_ROW_PNG",
        storagePath: savedRowPng,
        mimeType: "image/png",
        byteSize: rowPng.byteLength,
        dpi: product.dpi,
        bleedMm: geom.bleedMm,
        rowIndex: i + 1,
      }
    );
  }

  // 3. Complete Order Output ZIP Bundle
  const zipBuffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  const zipName = `${folderName}.zip`;
  const zipPath = await store.saveStorageObject(
    "production-outputs",
    `${folderName}/${zipName}`,
    zipBuffer,
    "application/zip"
  );

  stagedFiles.unshift({
    orderId: order.id,
    proofVersionId: approvedProof.id,
    folderName,
    fileName: zipName,
    fileKind: "BUNDLE_ZIP",
    storagePath: zipPath,
    mimeType: "application/zip",
    byteSize: zipBuffer.byteLength,
    dpi: product.dpi,
    bleedMm: geom.bleedMm,
    rowIndex: null,
  });

  return store.replaceProductionFilesForOrder(order.id, stagedFiles);
}
