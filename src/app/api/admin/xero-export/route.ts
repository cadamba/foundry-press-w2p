import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { neutralizeCsvCell } from "@/lib/domain/security";

function csvEscape(val: string | number): string {
  const safe = neutralizeCsvCell(val);
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "csv";

  const store = getStore();
  const orders = await store.listAllOrders();
  const rows = orders.map((o) => o.xeroExport);

  if (format === "json") {
    return NextResponse.json({
      schema: "xero-sales-invoice-v1",
      generatedAt: new Date().toISOString(),
      invoices: rows,
    });
  }

  const headers = [
    "ContactName",
    "EmailAddress",
    "InvoiceNumber",
    "InvoiceDate",
    "DueDate",
    "Description",
    "Quantity",
    "UnitAmount",
    "AccountCode",
    "TaxType",
    "TaxAmount",
    "Total",
    "Currency",
  ];

  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        csvEscape(r.contactName),
        csvEscape(r.contactEmail),
        csvEscape(r.invoiceNumber),
        csvEscape(r.invoiceDate),
        csvEscape(r.dueDate),
        csvEscape(r.description),
        csvEscape(r.quantity),
        csvEscape(r.unitAmountExVat.toFixed(2)),
        csvEscape(r.accountCode),
        csvEscape(r.taxType),
        csvEscape(r.taxAmount.toFixed(2)),
        csvEscape(r.totalIncVat.toFixed(2)),
        csvEscape(r.currency),
      ].join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="foundry-press-xero-invoices-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
