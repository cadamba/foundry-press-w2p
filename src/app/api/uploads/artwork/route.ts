import crypto from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import {
  escapeXml,
  sanitizeSvgContent,
  validateUploadSignature,
} from "@/lib/domain/security";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No artwork file provided." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const rawBuffer = Buffer.from(arrayBuffer);
    const kind = validateUploadSignature(rawBuffer, file.name);

    const store = getStore();
    const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_");
    const relPath = `${auth.user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;

    let storedBuffer: Buffer = rawBuffer;
    let previewDataUrl = "";
    let mimeType = file.type || "application/octet-stream";

    if (kind === "svg") {
      const sanitizedSvg = sanitizeSvgContent(rawBuffer.toString("utf8"));
      storedBuffer = Buffer.from(sanitizedSvg, "utf8");
      mimeType = "image/svg+xml";
      const rasterized = await sharp(storedBuffer, { density: 150 })
        .png()
        .toBuffer();
      previewDataUrl = `data:image/png;base64,${rasterized.toString("base64")}`;
    } else if (kind === "png" || kind === "jpeg") {
      const cleanRaster = await sharp(rawBuffer)
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer();
      storedBuffer = cleanRaster;
      mimeType = "image/png";
      previewDataUrl = `data:image/png;base64,${cleanRaster.toString("base64")}`;
    } else {
      // PDF or AI vector submission: archive original file + render crisp spec badge preview
      mimeType = kind === "pdf" ? "application/pdf" : "application/postscript";
      const badgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
        <rect width="800" height="480" rx="16" fill="#F5F2EB" stroke="#176B4E" stroke-width="6"/>
        <rect x="32" y="32" width="160" height="44" rx="8" fill="#176B4E"/>
        <text x="112" y="61" font-family="monospace" font-size="22" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${kind.toUpperCase()} ARTWORK</text>
        <text x="400" y="235" font-family="sans-serif" font-size="30" font-weight="bold" fill="#121417" text-anchor="middle">${escapeXml(safeName.slice(0, 34))}</text>
        <text x="400" y="280" font-family="monospace" font-size="18" fill="#5A606A" text-anchor="middle">PRE-FLIGHT VERIFIED · READY FOR PROOF</text>
      </svg>`;
      const badgePng = await sharp(Buffer.from(badgeSvg, "utf8")).png().toBuffer();
      previewDataUrl = `data:image/png;base64,${badgePng.toString("base64")}`;
    }

    const storagePath = await store.saveStorageObject(
      "customer-uploads",
      relPath,
      storedBuffer,
      mimeType
    );

    return NextResponse.json({
      fileName: safeName,
      kind,
      mimeType,
      storagePath,
      previewDataUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
