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
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const raw: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet);

      // แปลงชื่อคอลัมน์ที่พบบ่อยให้เป็นรูปแบบเดียวกัน
      const mapped: ImportedTx[] = raw
        .map((r) => {
          const title = String(r["รายการ"] ?? r["title"] ?? r["Title"] ?? r["Note"] ?? "ไม่ระบุรายการ");
          const amount = Number(r["จำนวนเงิน"] ?? r["amount"] ?? r["Amount"] ?? 0);
          const rawDate = String(r["วันที่"] ?? r["date"] ?? r["Date"] ?? "");
          const typeVal = String(r["ประเภท"] ?? r["type"] ?? "expense").toLowerCase();
          const type: "expense" | "income" =
            typeVal.includes("รับ") || typeVal === "income" ? "income" : "expense";

          return {
            title,
            amount: Math.abs(amount),
            date: rawDate || new Date().toISOString().slice(0, 10),
            type,
          };
        })
        .filter((r) => r.amount > 0);

      setPreview(mapped);
    };
    reader.readAsArrayBuffer(file);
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
