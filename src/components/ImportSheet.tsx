"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";

export type ImportedTx = {
  title: string;
  amount: number;
  date: string;
  type: "expense" | "income";
};

// แปลงวันที่จาก Excel (serial number), DD/MM/YYYY หรือ YYYY-MM-DD ให้เป็น YYYY-MM-DD
function parseDateValue(val: unknown): string {
  const today = new Date().toISOString().slice(0, 10);
  if (val == null || val === "") return today;

  // กรณีเป็น Date object
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // กรณีเป็นเลข Serial Date ของ Excel เช่น 46384.291666666664
  if (typeof val === "number") {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const y = parsed.y;
      const m = String(parsed.m).padStart(2, "0");
      const d = String(parsed.d).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }

  const str = String(val).trim();
  if (!str) return today;

  // กรณีเป็น DD/MM/YYYY หรือ D/M/YYYY (รองรับทั้ง ค.ศ. และ พ.ศ.)
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    let year = Number(dmyMatch[3]);
    if (year > 2400) year -= 543; // แปลง พ.ศ. เป็น ค.ศ.
    const month = dmyMatch[2].padStart(2, "0");
    const day = dmyMatch[1].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // กรณีเป็น YYYY-MM-DD หรือ YYYY/MM/DD
  const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymdMatch) {
    let year = Number(ymdMatch[1]);
    if (year > 2400) year -= 543;
    const month = ymdMatch[2].padStart(2, "0");
    const day = ymdMatch[3].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return today;
}

// แปลงตัวเลขที่อาจมีลูกน้ำ (เช่น "1,200.50") หรือเครื่องหมาย ฿
function parseAmountValue(val: unknown): number {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  const cleaned = String(val ?? "").replace(/[,฿\s]/g, "");
  const num = Number(cleaned);
  return isNaN(num) ? 0 : num;
}

export function ImportSheet({
  onImport,
}: {
  onImport: (rows: ImportedTx[]) => Promise<void>;
}) {
  const [preview, setPreview] = useState<ImportedTx[]>([]);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
            const isCsv = file.name.toLowerCase().endsWith(".csv");
      const wb = isCsv
        ? XLSX.read(evt.target?.result as string, {
            type: "string",
            cellDates: true,
          })
        : XLSX.read(new Uint8Array(evt.target?.result as ArrayBuffer), {
            type: "array",
            cellDates: true,
          });

      const sheet = wb.Sheets[wb.SheetNames[0]];
      const raw: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, {
        defval: "",
      });

      const mapped: ImportedTx[] = raw
        .map((r) => {
          // ทำชื่อหัวคอลัมน์ให้เป็นตัวเล็กและตัดช่องว่างเผื่อพิมพ์ไม่ตรง
          const row: Record<string, any> = {};
          for (const [k, v] of Object.entries(r)) {
            row[k.trim().toLowerCase()] = v;
          }

          const title = String(
            row["รายการ"] ??
              row["รายละเอียด"] ??
              row["title"] ??
              row["note"] ??
              row["description"] ??
              row["category"] ??
              row["หมวดหมู่"] ??
              ""
          ).trim() || "ไม่ระบุรายการ";

          const amount = parseAmountValue(
            row["จำนวนเงิน"] ??
              row["จำนวน"] ??
              row["ราคา"] ??
              row["amount"] ??
              row["price"] ??
              0
          );

          const date = parseDateValue(
            row["วันที่"] ?? row["date"] ?? row["ว/ด/ป"] ?? ""
          );

          const typeVal = String(
            row["ประเภท"] ?? row["type"] ?? "expense"
          ).toLowerCase();
          const type: "expense" | "income" =
            typeVal.includes("รับ") || typeVal === "income"
              ? "income"
              : "expense";

          return {
            title,
            amount: Math.abs(amount),
            date,
            type,
          };
        })
        .filter((r) => r.amount > 0);

      setPreview(mapped);
    };
       if (file.name.toLowerCase().endsWith(".csv")) {
      reader.readAsText(file, "utf-8");
    } else {
      reader.readAsArrayBuffer(file);
    }

  };

  const confirmImport = async () => {
    if (preview.length === 0) return;
    setLoading(true);
    try {
      await onImport(preview);
      setPreview([]);
      setFileName("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#FADCD9] bg-white/90 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#4A3F3F]">
            นำเข้าจากไฟล์ CSV / Excel
          </h3>
          <p className="text-xs text-[#7D6E6E]">
            รองรับคอลัมน์: รายการ, จำนวนเงิน, วันที่, ประเภท (รายรับ/รายจ่าย)
          </p>
        </div>
        <label className="cursor-pointer rounded-xl bg-[#FADCD9]/60 px-3 py-1.5 text-xs font-medium text-[#4A3F3F] hover:bg-[#FADCD9]">
          เลือกไฟล์
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleFile}
          />
        </label>
      </div>

      {fileName && preview.length > 0 && (
        <div className="space-y-2 border-t border-[#FADCD9]/60 pt-3">
          <p className="text-xs text-[#4A3F3F]">
            พบ <b>{preview.length}</b> รายการจากไฟล์ <b>{fileName}</b>
          </p>
          <div className="max-h-40 overflow-y-auto rounded-lg border border-[#FADCD9]/60 text-xs">
            <table className="w-full text-left">
              <thead className="bg-[#FFF5F5] text-[#7D6E6E]">
                <tr>
                  <th className="p-2">รายการ</th>
                  <th className="p-2 text-right">จำนวน (฿)</th>
                  <th className="p-2">วันที่</th>
                </tr>
              </thead>
              <tbody>
                {preview.slice(0, 10).map((r, i) => (
                  <tr key={i} className="border-t border-[#FADCD9]/40">
                    <td className="p-2">{r.title}</td>
                    <td className="p-2 text-right">
                      {r.type === "income" ? "+" : "-"}
                      {r.amount.toLocaleString()}
                    </td>
                    <td className="p-2">{r.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            className="w-full"
            disabled={loading}
            onClick={confirmImport}
          >
            {loading ? "กำลังนำเข้า..." : `ยืนยันนำเข้า ${preview.length} รายการ`}
          </Button>
        </div>
      )}
    </div>
  );
}
