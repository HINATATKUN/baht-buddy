"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, PiggyBank } from "lucide-react";
import { bkkDate, summarize, type Category, type Cycle, type Tx } from "@/lib/budget";

const TH_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];
const TH_DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

const panel = "rounded-3xl border border-[#FADCD9] bg-white/90 shadow-[0_8px_30px_rgba(74,63,63,0.06)]";
const navButton =
  "grid size-10 place-items-center rounded-2xl border border-[#FADCD9] bg-white text-[#7D6E6E] transition hover:bg-[#FADCD9]/40 active:scale-95";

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

// ชื่อ ไอคอน สี และเครื่องหมาย ตามประเภทรายการ
function describeTx(t: Tx, cat: Category | null) {
  if (t.type === "saving") {
    return { icon: "🐷", name: "เก็บเข้าเป้าหมาย", sign: "-", color: "text-[#7D6E6E]", tint: "bg-[#FADCD9]/60" };
  }
  if (t.type === "income") {
    return { icon: "💰", name: "รายรับ", sign: "+", color: "text-emerald-600", tint: "bg-emerald-50" };
  }
  return { icon: cat?.icon ?? "📦", name: cat?.name ?? "อื่นๆ", sign: "-", color: "text-[#4A3F3F]", tint: "bg-[#FFF6F5]" };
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

  // งบของแต่ละวัน ใช้สูตรเดียวกับหน้าหลัก โดยนับเฉพาะรายการที่มีถึงวันนั้น
  function budgetFor(day: string) {
    const known = day === today ? txs : txs.filter(t => bkkDate(t.occurred_at) <= day);
    return summarize(cycle, known, day).daily;
  }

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
  const selectedBudget = budgetFor(selectedDate);
  const isSelectedOver = selectedData.spent > selectedBudget;
  const isTodayInCycle = today >= cycle.start_date && today <= cycle.end_date;

  return (
    <div className="grid grid-cols-1 items-start gap-5 text-[#4A3F3F] md:grid-cols-2">
      {/* ฝั่งซ้าย: ปฏิทินรายเดือน */}
      <div className={`${panel} min-w-0 space-y-3 p-3 sm:p-5`}>
        <div className="flex items-center justify-between">
          <button type="button" onClick={prevMonth} aria-label="เดือนก่อน" className={navButton}>
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="font-bold">
            {TH_MONTHS[viewMonth - 1]} {viewYear + 543}
          </h2>
          <button type="button" onClick={nextMonth} aria-label="เดือนถัดไป" className={navButton}>
            <ChevronRight className="size-5" />
          </button>
        </div>

        {/* หัวตาราง อา - ส */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#7D6E6E] sm:gap-1.5">
          {TH_DAYS.map(d => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        {/* ช่องวันที่ */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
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

            let cellStyle = "border-transparent bg-[#F7F3F2] text-[#9A8C8C]";
            if (inCycle && !isFuture) {
              if (spent > budgetFor(dateStr)) {
                cellStyle = "border-red-400 bg-red-50 text-red-700";
              } else {
                cellStyle = "border-emerald-400 bg-emerald-50 text-emerald-700";
              }
            } else if (dateStr === today) {
              cellStyle = "border-[#F79489] bg-white text-[#4A3F3F]";
            }

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                aria-pressed={isSelected}
                aria-label={formatThaiFull(dateStr)}
                className={`flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] transition active:scale-95 ${cellStyle} ${
                  isSelected ? "ring-2 ring-[#4A3F3F] ring-offset-1" : ""
                }`}
              >
                <span className="text-sm font-bold leading-none">{day}</span>
                <span className="text-[10px] font-medium leading-none">
                  {inCycle && !isFuture ? (spent > 0 ? `฿${Math.round(spent)}` : "฿0") : "\u00A0"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ฝั่งขวา: อธิบายเกณฑ์ + รายการของวันที่เลือก */}
      <div className="min-w-0 space-y-5">
        {/* คำอธิบายเกณฑ์สี */}
        <div className={`${panel} space-y-3 p-5`}>
          <h3 className="text-sm font-bold">
            เกณฑ์สีปฏิทิน{isTodayInCycle ? ` (งบวันนี้ ฿${budgetFor(today).toLocaleString()})` : ""}
          </h3>
          <div className="space-y-2 text-xs text-[#7D6E6E]">
            <div className="flex items-center gap-2">
              <span className="size-4 shrink-0 rounded-md border-[1.5px] border-emerald-400 bg-emerald-50" />
              <span><strong className="text-emerald-700">สีเขียว:</strong> ใช้จ่ายไม่เกินเกณฑ์ต่อวัน</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-4 shrink-0 rounded-md border-[1.5px] border-red-400 bg-red-50" />
              <span><strong className="text-red-700">สีแดง:</strong> ใช้จ่ายเกินเกณฑ์ต่อวัน</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-4 shrink-0 rounded-md bg-[#F7F3F2]" />
              <span><strong>สีเทาอ่อน:</strong> วันนอกรอบหรือวันที่ยังไม่ถึง</span>
            </div>
          </div>
          <p className="text-[11px] text-[#7D6E6E]">
            * เมื่อผ่านเที่ยงคืน ระบบจะสรุปยอดของวันก่อนหน้าและขึ้นวันใหม่ให้อัตโนมัติ
          </p>
        </div>

        {/* รายละเอียดของวันที่เลือก */}
        <div className={`${panel} space-y-3 p-5`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold">{formatThaiFull(selectedDate)}</h3>
              {isSelectedInCycle && selectedDate <= today && (
                <p className={`text-xs font-medium ${isSelectedOver ? "text-red-600" : "text-emerald-600"}`}>
                  {isSelectedOver
                    ? `เกินเกณฑ์ ฿${(selectedData.spent - selectedBudget).toLocaleString()} จากงบ ฿${selectedBudget.toLocaleString()}`
                    : `อยู่ในเกณฑ์ (เหลือ ฿${(selectedBudget - selectedData.spent).toLocaleString()} จากงบ ฿${selectedBudget.toLocaleString()})`}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#7D6E6E]">รายจ่าย</p>
              <p className="text-lg font-bold tabular-nums">฿{selectedData.spent.toLocaleString()}</p>
            </div>
          </div>

          {selectedData.items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-4 text-xs text-[#7D6E6E]">
              <PiggyBank className="size-8 text-[#F79489]" />
              <p>ไม่มีรายการในวันนี้</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#FADCD9]/60">
              {selectedData.items.map(t => {
                const cat = t.category_id ? catMap[String(t.category_id)] ?? null : null;
                const { icon, name, sign, color, tint } = describeTx(t, cat);
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2.5 last:pb-0">
                    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-2xl ${tint}`}>
                      {icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.note || name}</p>
                      {t.note && <p className="truncate text-[11px] text-[#7D6E6E]">{name}</p>}
                    </div>
                    <span className={`shrink-0 text-sm font-bold tabular-nums ${color}`}>
                      {sign}฿{Number(t.amount).toLocaleString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
