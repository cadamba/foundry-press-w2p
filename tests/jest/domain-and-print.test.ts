import fs from "node:fs";
import path from "node:path";
import { LocalFileDataStore } from "@/lib/data/local-store";
import {
  buildDefaultDesignForProduct,
  clampElementToSafeZone,
  getProductZoneGeometry,
  validateDesignInsidePrintZones,
} from "@/lib/domain/constraints";
import { fitTextToPlaceholder } from "@/lib/domain/fitting";
import { calculatePricing } from "@/lib/domain/pricing";
import {
  buildOutputFolderName,
  neutralizeCsvCell,
  sanitizeSvgContent,
  validateUploadSignature,
} from "@/lib/domain/security";
import { SEED_PRODUCTS } from "@/lib/domain/seed-catalog";
import { generateInvoicePdf } from "@/lib/print/invoice-engine";
import { generateOrderProductionOutputs } from "@/lib/print/print-engine";

afterAll(() => {
  const jestDataDir = path.join(process.cwd(), ".local-data-jest");
  if (fs.existsSync(jestDataDir)) {
    fs.rmSync(jestDataDir, { recursive: true, force: true });
  }
});

describe("Domain Pricing, Fitting, Constraints & Print Engine", () => {
  test("computes dynamic dimensions, volume discount at 100+, and VAT accurately", () => {
    const bibProduct = SEED_PRODUCTS.find((p) => p.id === "prod-tyvek-bibs")!;
    const pSmall = calculatePricing(
      bibProduct,
      {
        widthMm: 210,
        heightMm: 148,
        orientation: "landscape",
        materialId: "tyvek-75g",
        finishId: "corner-punched",
        quantity: 20,
      },
      0.2
    );
    const pBulk = calculatePricing(
      bibProduct,
      {
        widthMm: 210,
        heightMm: 148,
        orientation: "landscape",
        materialId: "tyvek-75g",
        finishId: "corner-punched",
        quantity: 120,
      },
      0.2
    );

    expect(pSmall.discountPercent).toBe(0);
    expect(pBulk.discountPercent).toBe(24);
    expect(pBulk.discountedUnitPriceExVat).toBeLessThan(
      pSmall.discountedUnitPriceExVat
    );
    expect(pBulk.totalIncVat).toBe(
      Math.round((pBulk.subtotalExVat + pBulk.vatAmount) * 100) / 100
    );
  });

  test("shrinks long athlete names inside fixed placeholder width", () => {
    const shortFit = fitTextToPlaceholder({
      text: "101",
      boxWidthMm: 140,
      boxHeightMm: 60,
      fontFamily: "Bebas Neue",
      desiredFontSizePt: 120,
      minFontSizePt: 30,
      maxFontSizePt: 140,
      minTrackingEm: -0.04,
      maxTrackingEm: 0.04,
      shrinkToFit: true,
      uppercase: true,
    });

    const longFit = fitTextToPlaceholder({
      text: "ALEXANDER BARTHOLOMEW MONTGOMERY-SMITH III",
      boxWidthMm: 80,
      boxHeightMm: 18,
      fontFamily: "Space Grotesk",
      desiredFontSizePt: 22,
      minFontSizePt: 7,
      maxFontSizePt: 24,
      minTrackingEm: -0.04,
      maxTrackingEm: 0.05,
      shrinkToFit: true,
      uppercase: true,
    });

    expect(shortFit.fontSizePt).toBe(120);
    expect(longFit.fontSizePt).toBeLessThan(22);
    expect(longFit.fontSizePt).toBeGreaterThanOrEqual(7);
  });

  test("clamps moved and rotated elements strictly inside safe print zone", () => {
    const labelProduct = SEED_PRODUCTS.find((p) => p.id === "prod-vinyl-labels")!;
    const design = buildDefaultDesignForProduct(labelProduct, {
      widthMm: 90,
      heightMm: 55,
      orientation: "landscape",
    });
    const geom = getProductZoneGeometry(labelProduct, 90, 55);

    const rogue = {
      ...design.elements[0],
      xMm: -40,
      yMm: 200,
      widthMm: 150,
      heightMm: 90,
      rotationDeg: 25,
    };

    const clamped = clampElementToSafeZone(rogue, geom.safeZone);
    const check = validateDesignInsidePrintZones(labelProduct, {
      ...design,
      elements: [clamped],
    });
    expect(check.valid).toBe(true);
  });

  test("sanitizes XSS SVG, validates magic bytes, neutralizes CSV injection, and names output directories", () => {
    const dirtySvg = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>fetch('evil')</script><foreignObject><b>x</b></foreignObject><a href="javascript:alert(2)"><rect width="10" height="10"/></a></svg>`;
    const cleanSvg = sanitizeSvgContent(dirtySvg);
    expect(cleanSvg).not.toMatch(/script/i);
    expect(cleanSvg).not.toMatch(/onload/i);
    expect(cleanSvg).not.toMatch(/foreignObject/i);
    expect(cleanSvg).not.toMatch(/javascript:/i);

    const fakePng = Buffer.from("not-really-a-png", "utf8");
    expect(() => validateUploadSignature(fakePng, "logo.png")).toThrow();

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateUploadSignature(validPng, "logo.png")).toBe("png");

    expect(neutralizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(neutralizeCsvCell("Normal Text")).toBe("Normal Text");

    const folder = buildOutputFolderName(
      "DH-2026-0042",
      "race-event-numbers",
      new Date("2026-12-22T00:00:00Z")
    );
    expect(folder).toBe("DH-2026-0042_race-event-numbers_2026-12-22_Output");
  });

  test("blocks unapproved proof, then generates PDF, PNG, CSV rows & ZIP after approval", async () => {
    const store = new LocalFileDataStore();
    const orders = await store.listAllOrders();
    const pendingOrder = orders.find((o) => o.orderNumber === "DH-2026-0001")!;
    const approvedOrder = orders.find((o) => o.orderNumber === "DH-2026-0002")!;
    const bibProduct = (await store.getProductBySlugOrId(pendingOrder.productId))!;
    const labelProduct = (await store.getProductBySlugOrId(approvedOrder.productId))!;

    const pendingProofs = await store.listProofVersions(pendingOrder.id);
    const unapprovedProof = pendingProofs.find((p) => p.status !== "APPROVED")!;

    await expect(
      generateOrderProductionOutputs({
        order: pendingOrder,
        product: bibProduct,
        approvedProof: unapprovedProof,
      })
    ).rejects.toThrow(/Approval Gate Blocked/);

    const approvedProofs = await store.listProofVersions(approvedOrder.id);
    const approvedProof = approvedProofs.find((p) => p.status === "APPROVED")!;

    const generated = await generateOrderProductionOutputs({
      order: approvedOrder,
      product: labelProduct,
      approvedProof: {
        ...approvedProof,
        csvRows: [
          { bib_number: "901", athlete_name: "ROASTER ONE" },
          { bib_number: "902", athlete_name: "ROASTER TWO" },
        ],
      },
    });

    expect(generated).toHaveLength(7);
    const pdfFile = generated.find((f) => f.fileKind === "MASTER_PDF")!;
    const pngFile = generated.find((f) => f.fileKind === "MASTER_PNG")!;
    const zipFile = generated.find((f) => f.fileKind === "BUNDLE_ZIP")!;

    const pdfBytes = await store.readStorageObject(
      "production-outputs",
      pdfFile.storagePath
    );
    const pngBytes = await store.readStorageObject(
      "production-outputs",
      pngFile.storagePath
    );
    const zipBytes = await store.readStorageObject(
      "production-outputs",
      zipFile.storagePath
    );

    expect(pdfBytes?.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(
      pngBytes?.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    ).toBe(true);
    expect(zipBytes && zipBytes.byteLength).toBeGreaterThan(500);

    const customer = (await store.findUserById(approvedOrder.userId))!;
    const invoiceBytes = await generateInvoicePdf(approvedOrder, customer);
    expect(invoiceBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
