import { NextResponse } from "next/server";
import Papa from "papaparse";
import { requireUser } from "@/lib/auth/server-auth";
import { MAX_SYNC_CSV_MERGE_ROWS } from "@/lib/print/print-engine";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    let csvText = "";
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "CSV file missing." }, { status: 400 });
      }
      if (file.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: "CSV file exceeds 2 MB limit." }, { status: 400 });
      }
      csvText = await file.text();
    } else {
      const body = (await request.json()) as { csvText?: string };
      csvText = body.csvText ?? "";
    }

    if (!csvText.trim()) {
      return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
    }

    const parsed = Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      transform: (v) => v.trim(),
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json(
        { error: parsed.errors[0].message },
        { status: 400 }
      );
    }

    const rows = parsed.data.filter((r) =>
      Object.values(r).some((val) => val && val.trim().length > 0)
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No valid data rows found in CSV." },
        { status: 400 }
      );
    }

    if (rows.length > MAX_SYNC_CSV_MERGE_ROWS) {
      return NextResponse.json(
        {
          error: `CSV contains ${rows.length} rows; max ${MAX_SYNC_CSV_MERGE_ROWS} rows supported per batch.`,
        },
        { status: 400 }
      );
    }

    const headers = parsed.meta.fields ?? Object.keys(rows[0]);
    return NextResponse.json({ headers, rows, totalRows: rows.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "CSV parsing failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
