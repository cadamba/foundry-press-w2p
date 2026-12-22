"use client";

import { Download, Upload } from "lucide-react";
import { CsvMergeRow, ProductDefinition } from "@/lib/domain/types";

const SAMPLE_CSV_DATA = `event,bib_number,athlete_name,category
RIDGEWAY TRAIL HALF MARATHON,101,AARAV PATEL,WAVE A · 21.1KM
RIDGEWAY TRAIL HALF MARATHON,2048,CLARA ELIZABETH HENDERSON-VANCE,WAVE A · 21.1KM
RIDGEWAY TRAIL HALF MARATHON,89412,TARIQ AL-MANSOOR,ELITE · 21.1KM
RIDGEWAY TRAIL HALF MARATHON,77,MAYA LIN,WAVE B · 21.1KM
RIDGEWAY TRAIL HALF MARATHON,519,JORDAN O'CONNOR,VETERAN 40+`;

interface DesignerCsvPanelProps {
  product: ProductDefinition;
  csvRows: CsvMergeRow[] | null;
  csvRowIdx: number;
  uploading: boolean;
  onUploadCsv: (fileOrText: File | string) => void;
  onClearCsv: () => void;
  onSelectCsvRow: (idx: number) => void;
}

export function DesignerCsvPanel({
  product,
  csvRows,
  csvRowIdx,
  uploading,
  onUploadCsv,
  onClearCsv,
  onSelectCsvRow,
}: DesignerCsvPanelProps) {
  function downloadStarterCsv() {
    const blob = new Blob([SAMPLE_CSV_DATA], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${product.slug}-template.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-[#5A606A]">
        {product.supportsCsvMerge
          ? "Upload a CSV roster (columns like bib_number, athlete_name, category, event). The server print engine generates one bleed-ready PDF + PNG per row using automatic shrink-to-fit."
          : "This product is normally ordered as static artwork, though you can still attach a CSV dataset if needed."}
      </p>

      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#121417] px-3 py-2 text-xs font-semibold text-white hover:bg-[#23272D]">
          <Upload className="h-3.5 w-3.5" />
          Upload CSV File
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadCsv(f);
              e.target.value = "";
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => onUploadCsv(SAMPLE_CSV_DATA)}
          disabled={uploading}
          className="rounded-md border border-[#176B4E] px-3 py-2 text-xs font-semibold text-[#176B4E] hover:bg-[#176B4E]/10"
        >
          Load 5-Row Sample CSV
        </button>
        <button
          type="button"
          onClick={downloadStarterCsv}
          className="inline-flex items-center gap-1 rounded-md border border-[#DFDAD0] bg-white px-3 py-2 text-xs font-semibold text-[#121417] hover:border-[#121417]"
        >
          <Download className="h-3.5 w-3.5" />
          Starter CSV
        </button>
        {csvRows && (
          <button
            type="button"
            onClick={onClearCsv}
            className="rounded-md border border-[#DFDAD0] px-3 py-2 text-xs font-medium text-red-700"
          >
            Clear CSV
          </button>
        )}
      </div>

      {csvRows && csvRows.length > 0 && (
        <div className="max-h-48 overflow-auto rounded-lg border border-[#DFDAD0]">
          <table className="w-full text-left text-xs">
            <thead className="font-mono-tech bg-[#F5F2EB] text-[10px] uppercase">
              <tr>
                <th className="px-2.5 py-2">#</th>
                {Object.keys(csvRows[0]).map((col) => (
                  <th key={col} className="px-2.5 py-2">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {csvRows.map((row, idx) => (
                <tr
                  key={idx}
                  onClick={() => onSelectCsvRow(idx)}
                  className={`cursor-pointer border-t border-[#DFDAD0] ${
                    idx === csvRowIdx
                      ? "bg-[#176B4E]/10 font-semibold"
                      : "hover:bg-[#F5F2EB]/60"
                  }`}
                >
                  <td className="font-mono-tech px-2.5 py-1.5">{idx + 1}</td>
                  {Object.keys(csvRows[0]).map((col) => (
                    <td key={col} className="px-2.5 py-1.5">
                      {row[col]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
