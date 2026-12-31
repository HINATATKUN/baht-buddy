export type Category = { id: number; name: string; icon: string };
export type Cycle = { total_budget: number; start_date: string; end_date: string };
export type Tx = { id: string; type: "expense" | "income" | "saving"; amount: number; category_id: number | null; occurred_at: string; note?: string | null };
export type Goal = { id: string; name: string; target_amount: number; saved: number };

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });
export const bkkDate = (d: Date | string = new Date()) => fmt.format(new Date(d)); // YYYY-MM-DD
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export const bkkStart = (day: string) => `${day}T00:00:00+07:00`;
export const weekStart = (day: string) => addDays(day, -((new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7));
export const baht = (n: number) => n.toLocaleString("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 2 });
export function formatThaiDate(isoDate: string) {
  const datePart = isoDate.slice(0, 10);
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return isoDate;

  const months = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
  ];
  const thaiYearShort = String(y + 543).slice(-2);
  return `${d} ${months[m - 1]} ${thaiYearShort}`;
}

export function summarize(
  cycle: Cycle,
  txs: Tx[],
  today: string,
  countFrom: "today" | "start_date" = "start_date"
) {

  const s = (v: number) => Math.round(Number(v) * 100); // คิดเป็นสตางค์ กันเศษทศนิยม
  const sum = (f: (t: Tx) => boolean) => txs.filter(f).reduce((a, t) => a + s(t.amount), 0);
  const income = sum(t => t.type === "income");
  const saved = sum(t => t.type === "saving");
  const spent = sum(t => t.type === "expense");
  const spentToday = sum(t => t.type === "expense" && bkkDate(t.occurred_at) === today);
  const budget = s(cycle.total_budget) + income;
    const effectiveStart =
    countFrom === "start_date" && today < cycle.start_date
      ? cycle.start_date
      : today;
  const daysLeft = Math.max(1, (Date.parse(cycle.end_date) - Date.parse(effectiveStart)) / 86400000 + 1);

  // รายรับและเงินเก็บของวันนี้ ถูกเฉลี่ยไปทุกวันที่เหลือ
  const pool = budget - saved - (spent - spentToday);
  const daily = Math.max(0, Math.floor(pool / daysLeft / 100) * 100);
  return {
    daysLeft, budget: budget / 100, saved: saved / 100, spent: spent / 100,
    balance: (budget - saved - spent) / 100, daily: daily / 100,
    spentToday: spentToday / 100, todayLeft: (daily - spentToday) / 100,
  };
}
export type Summary = ReturnType<typeof summarize>;
