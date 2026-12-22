import crypto from "node:crypto";

/**
 * Sanitizes uploaded SVG strings to prevent Stored XSS when previewed or rasterized.
 * Strips script tags, foreignObject, iframes, event handlers, and javascript: URIs.
 */
export function sanitizeSvgContent(rawSvg: string): string {
  let clean = rawSvg.trim();
  if (!/<svg[\s>]/i.test(clean)) {
    throw new Error("Invalid SVG: missing <svg> root element.");
  }

  // Remove dangerous elements completely
  clean = clean
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/<!ENTITY[\s\S]*?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "");

  // Remove inline event handlers (onload=, onclick=, onerror=, etc.)
  clean = clean.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize javascript: and data:text/html URIs in href/xlink:href/src
  clean = clean.replace(
    /(href|xlink:href|src)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[^"']*\2/gi,
    '$1=""'
  );

  return clean;
}

export type AllowedUploadKind = "png" | "jpeg" | "svg" | "pdf" | "ai";

export function validateUploadSignature(
  buffer: Buffer,
  fileName: string
): AllowedUploadKind {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error("Uploaded file exceeds 10 MB size limit.");
  }

  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    ext === "png" &&
    buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  ) {
    return "png";
  }

  // JPEG magic bytes: FF D8 FF
  if (
    (ext === "jpg" || ext === "jpeg") &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpeg";
  }

  // PDF magic bytes: %PDF-
  if (ext === "pdf" && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "pdf";
  }

  // Adobe Illustrator (.ai) files are PDF-compatible or PostScript (%!PS-Adobe)
  if (ext === "ai") {
    const head = buffer.subarray(0, 16).toString("ascii");
    if (head.startsWith("%PDF-") || head.startsWith("%!PS-Adobe")) {
      return "ai";
    }
  }

  // SVG XML validation
  if (ext === "svg") {
    const text = buffer.toString("utf8");
    if (/<svg[\s>]/i.test(text)) {
      return "svg";
    }
  }

  throw new Error(
    `Unsupported or mismatched file format for "${fileName}". Allowed: PNG, JPG, SVG, PDF, AI.`
  );
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, \t, \r) on CSV exports.
 */
export function neutralizeCsvCell(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

/**
 * PRD § 07 Naming Convention: OrderID_ProductType_Date_Output
 */
export function buildOutputFolderName(
  orderNumber: string,
  divisionSlug: string,
  date = new Date()
): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const safeOrder = orderNumber.replace(/[^A-Za-z0-9-]/g, "");
  const safeDiv = divisionSlug.replace(/[^a-z0-9-]/g, "");
  return `${safeOrder}_${safeDiv}_${yyyy}-${mm}-${dd}_Output`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
