import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { OrderRecord, UserProfile } from "@/lib/domain/types";

export async function generateInvoicePdf(
  order: OrderRecord,
  customer: UserProfile
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait in points
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.07, 0.08, 0.09);
  const muted = rgb(0.38, 0.4, 0.44);
  const accent = rgb(0.09, 0.42, 0.31);
  const rule = rgb(0.86, 0.84, 0.8);

  // Header Banner
  page.drawRectangle({
    x: 48,
    y: 745,
    width: 499,
    height: 52,
    color: rgb(0.07, 0.08, 0.09),
  });
  page.drawText("FOUNDRY PRESS", {
    x: 64,
    y: 774,
    size: 13,
    font: fontBold,
    color: rgb(0.96, 0.95, 0.92),
  });
  page.drawText("TAX INVOICE / ORDER RECEIPT", {
    x: 64,
    y: 757,
    size: 9,
    font: fontRegular,
    color: rgb(0.84, 0.32, 0.15),
  });
  page.drawText(order.xeroExport.invoiceNumber, {
    x: 410,
    y: 766,
    size: 12,
    font: fontBold,
    color: rgb(0.96, 0.95, 0.92),
  });

  // Bill To & Order Details
  page.drawText("BILLED TO", { x: 48, y: 710, size: 8, font: fontBold, color: muted });
  page.drawText(customer.companyName || customer.fullName || customer.email, {
    x: 48,
    y: 694,
    size: 11,
    font: fontBold,
    color: ink,
  });
  page.drawText(customer.fullName, { x: 48, y: 679, size: 9.5, font: fontRegular, color: ink });
  page.drawText(customer.email, { x: 48, y: 665, size: 9.5, font: fontRegular, color: muted });
  if (customer.vatNumber) {
    page.drawText(`VAT Reg: ${customer.vatNumber}`, {
      x: 48,
      y: 651,
      size: 9,
      font: fontRegular,
      color: muted,
    });
  }
  if (customer.shippingAddress) {
    page.drawText(customer.shippingAddress.slice(0, 68), {
      x: 48,
      y: 637,
      size: 9,
      font: fontRegular,
      color: muted,
    });
  }

  page.drawText("ORDER METADATA", { x: 350, y: 710, size: 8, font: fontBold, color: muted });
  page.drawText(`Order Ref: ${order.orderNumber}`, { x: 350, y: 694, size: 9.5, font: fontBold, color: ink });
  page.drawText(`Issue Date: ${order.xeroExport.invoiceDate}`, { x: 350, y: 679, size: 9.5, font: fontRegular, color: ink });
  page.drawText(`Payment Status: ${order.paymentStatus}`, { x: 350, y: 665, size: 9.5, font: fontBold, color: accent });
  page.drawText(`Xero Account: ${order.xeroExport.accountCode} (${order.xeroExport.taxType})`, {
    x: 350,
    y: 651,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  // Table Header
  page.drawLine({
    start: { x: 48, y: 605 },
    end: { x: 547, y: 605 },
    thickness: 1,
    color: ink,
  });
  page.drawText("PRODUCT & SPECIFICATION", { x: 48, y: 590, size: 8.5, font: fontBold, color: muted });
  page.drawText("QTY", { x: 350, y: 590, size: 8.5, font: fontBold, color: muted });
  page.drawText("UNIT (EX VAT)", { x: 400, y: 590, size: 8.5, font: fontBold, color: muted });
  page.drawText("AMOUNT", { x: 492, y: 590, size: 8.5, font: fontBold, color: muted });
  page.drawLine({
    start: { x: 48, y: 580 },
    end: { x: 547, y: 580 },
    thickness: 0.6,
    color: rule,
  });

  // Line Item
  const p = order.pricingSnapshot;
  page.drawText(order.productName ?? order.productId, {
    x: 48,
    y: 558,
    size: 11,
    font: fontBold,
    color: ink,
  });
  page.drawText(
    `Size: ${p.effectiveWidthMm}x${p.effectiveHeightMm}mm (${order.config.orientation}) | Material: ${p.materialName}`,
    { x: 48, y: 542, size: 9, font: fontRegular, color: muted }
  );
  page.drawText(
    `Finish: ${p.finishName} | Volume Tier: ${p.tierLabel} (-${p.discountPercent}%)`,
    { x: 48, y: 528, size: 9, font: fontRegular, color: muted }
  );

  page.drawText(String(p.quantity), { x: 350, y: 558, size: 10, font: fontRegular, color: ink });
  page.drawText(`GBP ${p.discountedUnitPriceExVat.toFixed(2)}`, {
    x: 400,
    y: 558,
    size: 10,
    font: fontRegular,
    color: ink,
  });
  page.drawText(`GBP ${(p.discountedUnitPriceExVat * p.quantity).toFixed(2)}`, {
    x: 485,
    y: 558,
    size: 10,
    font: fontRegular,
    color: ink,
  });

  // Setup Fee row
  page.drawText("Pre-press & Plate Setup Fee", {
    x: 48,
    y: 498,
    size: 10,
    font: fontRegular,
    color: ink,
  });
  page.drawText("1", { x: 350, y: 498, size: 10, font: fontRegular, color: ink });
  page.drawText(`GBP ${p.setupFeeExVat.toFixed(2)}`, {
    x: 400,
    y: 498,
    size: 10,
    font: fontRegular,
    color: ink,
  });
  page.drawText(`GBP ${p.setupFeeExVat.toFixed(2)}`, {
    x: 485,
    y: 498,
    size: 10,
    font: fontRegular,
    color: ink,
  });

  // Totals Box
  page.drawLine({
    start: { x: 330, y: 468 },
    end: { x: 547, y: 468 },
    thickness: 0.7,
    color: rule,
  });
  page.drawText("Subtotal (Ex-VAT)", { x: 335, y: 448, size: 10, font: fontRegular, color: muted });
  page.drawText(`GBP ${p.subtotalExVat.toFixed(2)}`, { x: 485, y: 448, size: 10, font: fontBold, color: ink });

  page.drawText(`VAT (${Math.round(p.vatRate * 100)}%)`, {
    x: 335,
    y: 430,
    size: 10,
    font: fontRegular,
    color: muted,
  });
  page.drawText(`GBP ${p.vatAmount.toFixed(2)}`, { x: 485, y: 430, size: 10, font: fontBold, color: ink });

  page.drawRectangle({
    x: 330,
    y: 392,
    width: 217,
    height: 28,
    color: rgb(0.95, 0.94, 0.91),
  });
  page.drawText("TOTAL INC. VAT", { x: 338, y: 402, size: 10.5, font: fontBold, color: ink });
  page.drawText(`GBP ${p.totalIncVat.toFixed(2)}`, {
    x: 472,
    y: 402,
    size: 11.5,
    font: fontBold,
    color: accent,
  });

  // Footer
  page.drawLine({
    start: { x: 48, y: 90 },
    end: { x: 547, y: 90 },
    thickness: 0.5,
    color: rule,
  });
  page.drawText(
    "Foundry Press · Custom Print & Production Platform · foundrypress.io",
    { x: 48, y: 72, size: 8.5, font: fontRegular, color: muted }
  );

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
