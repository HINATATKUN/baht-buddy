"use client";
import { useMemo, useState } from "react";
import { bkkDate, type Category, type Cycle, type Tx } from "@/lib/budget";

const TH_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];
const TH_DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

function formatThaiFull(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${d} ${TH_MONTHS[m - 1]} ${y + 543}`;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function toDateStr(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarTab({
  cycle,
  txs,
  categories,
  today,
}: {
  cycle: Cycle;
  txs: Tx[];
  categories: Category[];
  today: string;
}) {
  const [initY, initM] = today.split("-").map(Number);
  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM);
  const [selectedDate, setSelectedDate] = useState(today);

  // คำนวณงบเฉลี่ยต่อวันจากรอบปัจจุบัน
  const dailyBudget = useMemo(() => {
    const start = new Date(`${cycle.start_date}T00:00:00`).getTime();
    const end = new Date(`${cycle.end_date}T00:00:00`).getTime();
    const totalDays = Math.max(1, Math.round((end - start) / 86_400_000) + 1);
    return Number(cycle.total_budget) / totalDays;
  }, [cycle]);

  // จัดกลุ่มรายการตามวันที่ (ฝั่งเวลาไทย)
  const txByDate = useMemo(() => {
    const map: Record<string, { items: Tx[]; spent: number }> = {};
    for (const t of txs) {
      const d = bkkDate(t.occurred_at);
      if (!map[d]) map[d] = { items: [], spent: 0 };
      map[d].items.push(t);
      if (t.type === "expense") map[d].spent += Number(t.amount);
    }
    return map;
  }, [txs]);

  const catMap = useMemo(() => {
    const m: Record<string, Category> = {};
    for (const c of categories) m[String(c.id)] = c;
    return m;
  }, [categories]);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay();

  function prevMonth() {
    if (viewMonth === 1) {
      setViewYear(y => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth(m => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 12) {
      setViewYear(y => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth(m => m + 1);
    }
  }

  const selectedData = txByDate[selectedDate] ?? { items: [], spent: 0 };
  const isSelectedInCycle = selectedDate >= cycle.start_date && selectedDate <= cycle.end_date;
  const isSelectedOver = selectedData.spent > dailyBudget;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
      {/* ฝั่งซ้าย: ปฏิทินรายเดือน */}
      <div className="rounded-3xl border border-[#FADCD9] bg-white p-4 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="rounded-full border border-[#FADCD9] px-3 py-1 text-xs font-medium text-[#7D6E6E] hover:bg-[#FFF5F4]"
          >
            ◀ เดือนก่อน
          </button>
          <h2 className="text-sm font-bold text-[#4A3F3F]">
            {TH_MONTHS[viewMonth - 1]} {viewYear + 543}
          </h2>
          <button
            type="button"
            onClick={nextMonth}
            className="rounded-full border border-[#FADCD9] px-3 py-1 text-xs font-medium text-[#7D6E6E] hover:bg-[#FFF5F4]"
          >
            เดือนถัดไป ▶
          </button>
        </div>

        {/* หัวตาราง อา - ส */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#7D6E6E]">
          {TH_DAYS.map(d => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        {/* ช่องวันที่ */}
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dateStr = toDateStr(viewYear, viewMonth, day);
            const info = txByDate[dateStr];
            const spent = info?.spent ?? 0;
            const inCycle = dateStr >= cycle.start_date && dateStr <= cycle.end_date;
            const isFuture = dateStr > today;
            const isSelected = dateStr === selectedDate;

            let borderStyle = "border-[#F0E6E5] bg-[#FAFAFA] text-[#B0A4A4]";
            if (inCycle && !isFuture) {
              if (spent > dailyBudget) {
                borderStyle = "border-red-400 bg-red-50 text-red-700";
              } else {
                borderStyle = "border-emerald-400 bg-emerald-50 text-emerald-700";
              }
            } else if (dateStr === today) {
              borderStyle = "border-[#F79489] bg-white text-[#4A3F3F]";
            }

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`flex flex-col items-center justify-center rounded-xl border-2 py-1.5 min-h-[52px] transition ${borderStyle} ${
                  isSelected ? "ring-2 ring-[#4A3F3F] ring-offset-1" : ""
                }`}
              >
                <span className="text-xs font-bold leading-none">{day}</span>
                {inCycle && !isFuture ? (
                  <span className="mt-1 text-[9px] font-medium leading-none">
                    {spent > 0 ? `฿${Math.round(spent)}` : "฿0"}
                  </span>
                ) : (
                  <span className="mt-1 text-[9px] leading-none">&nbsp;</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ฝั่งขวา: อธิบายเกณฑ์ + รายการของวันที่เลือก */}
      <div className="space-y-4">
        {/* คำอธิบายเกณฑ์สี */}
        <div className="rounded-2xl border border-[#FADCD9] bg-white p-4 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-[#4A3F3F]">
            เกณฑ์สีปฏิทิน (งบเฉลี่ย ฿{Math.round(dailyBudget).toLocaleString()}/วัน)
          </h3>
          <div className="space-y-1.5 text-xs text-[#7D6E6E]">
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border-2 border-emerald-400 bg-emerald-50 shrink-0" />
              <span><strong className="text-emerald-700">กรอบสีเขียว:</strong> ใช้จ่ายไม่เกินเกณฑ์ต่อวัน</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border-2 border-red-400 bg-red-50 shrink-0" />
              <span><strong className="text-red-700">กรอบสีแดง:</strong> ใช้จ่ายเกินเกณฑ์ต่อวัน</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border-2 border-[#F0E6E5] bg-[#FAFAFA] shrink-0" />
              <span><strong>สีเทาอ่อน:</strong> วันนอกรอบหรือวันที่ยังไม่ถึง</span>
            </div>
          </div>
          <p className="text-[11px] text-[#9A8C8C]">
            * เมื่อผ่านเที่ยงคืน ระบบจะสรุปยอดของวันก่อนหน้าและขึ้นวันใหม่ให้อัตโนมัติ
          </p>
        </div>

        {/* รายละเอียดของวันที่เลือก */}
        <div className="rounded-2xl border border-[#FADCD9] bg-[#FFFCEB] p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#4A3F3F]">
                {formatThaiFull(selectedDate)}
              </h3>
              {isSelectedInCycle && selectedDate <= today && (
                <p className={`text-xs font-medium ${isSelectedOver ? "text-red-600" : "text-emerald-600"}`}>
                  {isSelectedOver
                    ? `เกินเกณฑ์ ฿${Math.round(selectedData.spent - dailyBudget).toLocaleString()}`
                    : `อยู่ในเกณฑ์ (เหลือ ฿${Math.round(dailyBudget - selectedData.spent).toLocaleString()})`}
                </p>
              )}
            </div>
            <span className="text-base font-bold text-[#4A3F3F]">
              ฿{selectedData.spent.toLocaleString()}
            </span>
          </div>

          {selectedData.items.length === 0 ? (
            <p className="py-3 text-center text-xs text-[#9A8C8C]">
              ไม่มีรายการใช้จ่ายในวันนี้
            </p>
          ) : (
            <div className="space-y-2">
              {selectedData.items.map(t => {
                const cat = t.category_id ? catMap[String(t.category_id)] : null;
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{cat?.icon ?? "💸"}</span>
                      <div>
                        <p className="font-semibold text-[#4A3F3F]">
                          {cat?.name ?? (t.type === "income" ? "รายรับ" : "ไม่ระบุหมวด")}
                        </p>
                        {t.note && <p className="text-[11px] text-[#7D6E6E]">{t.note}</p>}
                      </div>
                    </div>
                    <span className={`font-bold ${t.type === "expense" ? "text-[#4A3F3F]" : "text-emerald-600"}`}>
                      {t.type === "expense" ? "-" : "+"}฿{Number(t.amount).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
