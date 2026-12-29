import { Card } from "@/components/ui/card";
import { baht, type Summary } from "@/lib/budget";

export function BalanceCard({ s }: { s: Summary }) {
  const over = s.todayLeft < 0;
  return (
    <Card className={`gap-2 rounded-3xl border-0 border-t-8 p-6 shadow-sm ${over ? "border-primary bg-accent" : "border-secondary"}`}>
      <p>วันนี้ใช้ได้อีก · เหลือ {s.daysLeft} วัน</p>
      <p className="text-6xl font-bold tabular-nums">{baht(Math.max(0, s.todayLeft))}</p>
      <p className="text-sm text-muted-foreground">ใช้ไป {baht(s.spentToday)} จากงบวันนี้ {baht(s.daily)}</p>
      {over && <p className="rounded-2xl bg-primary p-3">วันนี้ใช้เกินงบไป {(-s.todayLeft).toLocaleString("th-TH")} บาทแล้วนะ พรุ่งนี้ค่อยๆ ประหยัดลงหน่อย</p>}
      <p className="mt-2">คงเหลือในรอบ <b className="text-2xl">{baht(s.balance)}</b></p>
    </Card>
  );
}
