"use client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RecentList } from "./RecentList";
import { addDays, baht, bkkDate, weekStart, type Category, type Cycle, type Summary, type Tx } from "@/lib/budget";

export function SpendingOverview({ s, cycle, txs, categories, today }: { s: Summary; cycle: Cycle; txs: Tx[]; categories: Category[]; today: string }) {
  const [range, setRange] = useState("cycle");
  const from = range === "today" ? today : range === "week" ? weekStart(today) : cycle.start_date;
  // "สัปดาห์นี้" นับเฉพาะส่วนที่อยู่ในรอบปัจจุบัน
  const list = txs.filter(t => t.type === "expense" && bkkDate(t.occurred_at) >= from);
  const total = list.reduce((a, t) => a + Number(t.amount), 0);
  const rows = categories
    .map(c => ({ ...c, sum: list.filter(t => t.category_id === c.id).reduce((a, t) => a + Number(t.amount), 0) }))
    .filter(r => r.sum > 0).sort((a, b) => b.sum - a.sum);
  // แผน = (งบ - เงินเก็บ) เฉลี่ยตามจำนวนวันที่ผ่านมา
  let days = 1; while (addDays(cycle.start_date, days - 1) < cycle.end_date) days++;
  const fast = s.spent > ((s.budget - s.saved) * (days - s.daysLeft + 1)) / days;
  const badge = s.todayLeft < 0 ? "วันนี้เกินงบ" : fast ? "ใช้เร็วกว่าแผนนิดนึง" : "ยังอยู่ในแผน ✨";

  return (
    <div className="space-y-5">
      <Card className="gap-2 rounded-3xl border-0 p-6 shadow-sm">
        <span className={`w-fit rounded-full px-3 py-1 text-sm ${s.todayLeft < 0 ? "bg-primary" : "bg-accent"}`}>{badge}</span>
        <p>ใช้ไปในรอบนี้ <b className="text-3xl">{baht(s.spent)}</b></p>
        <p className="text-sm text-muted-foreground">จากงบใช้จ่าย {baht(s.budget - s.saved)}</p>
      </Card>
      <Tabs value={range} onValueChange={setRange}>
        <TabsList className="w-full"><TabsTrigger value="today">วันนี้</TabsTrigger><TabsTrigger value="week">สัปดาห์นี้</TabsTrigger><TabsTrigger value="cycle">รอบนี้</TabsTrigger></TabsList>
      </Tabs>
      <Card className="gap-4 rounded-3xl border-0 p-6 shadow-sm">
        <h2 className="font-bold">หมดไปกับอะไร · {baht(total)}</h2>
        {rows.map((r, i) => (
          <div key={r.id}>
            <p className="flex justify-between"><span>{r.icon} {r.name}</span><span>{baht(r.sum)} ({Math.round((r.sum / total) * 100)}%)</span></p>
            <div className="mt-1 h-2.5 rounded-full bg-accent"><div className={`h-full rounded-full ${i ? "bg-secondary" : "bg-primary"}`} style={{ width: `${(r.sum / total) * 100}%` }} /></div>
          </div>
        ))}
      </Card>
      <RecentList title="รายการ" txs={list} categories={categories} />
    </div>
  );
}
