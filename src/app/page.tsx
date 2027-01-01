"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BalanceCard } from "@/components/money/BalanceCard";
import { GoalCard } from "@/components/money/GoalCard";
import { QuickAddDrawer } from "@/components/money/QuickAddDrawer";
import { RecentList } from "@/components/money/RecentList";
import { SpendingOverview } from "@/components/money/SpendingOverview";
import { CalendarTab } from "@/components/money/CalendarTab";
import { supabase } from "@/lib/supabase";
import { ImportSheet, type ImportedTx } from "@/components/ImportSheet";
import { addDays, bkkDate, bkkStart, summarize, weekStart, type Category, type Cycle, type Goal, type Tx } from "@/lib/budget";

type Data = { today: string; cycle: Cycle | null; txs: Tx[]; categories: Category[]; goals: Goal[] };

export default function Home() {
  const router = useRouter();
  const [data, setData] = useState<Data>();
  const [weeklyBudget, setWeeklyBudget] = useState("1200");
  const [weeks, setWeeks] = useState("3");
  const [countFrom, setCountFrom] = useState<"today" | "start_date">("start_date");

useEffect(() => {
  const savedMode = localStorage.getItem("countFrom");
  if (savedMode === "today" || savedMode === "start_date") setCountFrom(savedMode);
}, []);

useEffect(() => {
  localStorage.setItem("countFrom", countFrom);
}, [countFrom]);

  const [editingCycle, setEditingCycle] = useState(false);
    const dormNum = Math.max(0, Number((data?.cycle as any)?.dorm_cost) || 0);
  const electricNum = Math.max(0, Number((data?.cycle as any)?.electric_cost) || 0);
  const waterNum = Math.max(0, Number((data?.cycle as any)?.water_cost) || 0);
  const fixedNum = dormNum + electricNum + waterNum;

useEffect(() => {
    const savedBudget = localStorage.getItem("weeklyBudget");
    const savedWeeks = localStorage.getItem("weeks");
    if (savedBudget) setWeeklyBudget(savedBudget);
    if (savedWeeks) setWeeks(savedWeeks);
  }, []);

  useEffect(() => {
    localStorage.setItem("weeklyBudget", weeklyBudget);
  }, [weeklyBudget]);

  useEffect(() => {
    localStorage.setItem("weeks", weeks);
  }, [weeks]);

  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) return router.replace("/login");
    const today = bkkDate();
    const [c, cats, goals] = await Promise.all([
      supabase.from("budget_cycles").select("*").lte("start_date", today).gte("end_date", today).maybeSingle(),
      supabase.from("categories").select("*").order("id"),
      supabase.from("goal_progress").select("*").order("created_at"),
    ]);
        if (c.error || cats.error || goals.error) return void toast.error("โหลดข้อมูลไม่สำเร็จ");

    let activeCycle = c.data;
    if (!activeCycle) {
      const cLatest = await supabase
        .from("budget_cycles")
        .select("*")
        .order("start_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cLatest.data) activeCycle = cLatest.data;
    }

    let txs: Tx[] = [];
    if (activeCycle) {
      const t = await supabase.from("transactions").select("*")
        .gte("occurred_at", bkkStart(activeCycle.start_date))
        .lt("occurred_at", bkkStart(addDays(activeCycle.end_date, 1)))
        .order("occurred_at", { ascending: false });
      if (t.error) return void toast.error("โหลดรายการไม่สำเร็จ");
      txs = t.data;
    }
    setData({ today, cycle: activeCycle, txs, categories: cats.data, goals: goals.data });

  }, [router]);
  useEffect(() => {
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[#7D6E6E]">กำลังโหลด…</p>
      </div>
    );
  }

  const { cycle, txs, categories, goals, today } = data;
  if (!cycle || editingCycle) {
    return (
         <NewCycle
        today={today}
        initial={editingCycle && cycle ? cycle : undefined}
        onCancel={editingCycle ? () => setEditingCycle(false) : undefined}
        onSaved={() => {
          setEditingCycle(false);
          load();
        }}
      />

    );
  }

  const netCycle = { ...cycle, total_budget: Math.max(0, Number(cycle.total_budget) - fixedNum) };
  const s = summarize(netCycle, txs, today, countFrom);
  const budgetNum = Math.max(0, Number(weeklyBudget) || 0);
  const weeksNum = Math.max(1, Number(weeks) || 1);
  const ws = weekStart(today);
  const spentThisWeek = txs
    .filter(t => t.type === "expense" && bkkDate(t.occurred_at) >= ws)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
      <main className="relative overflow-x-hidden mx-auto max-w-md md:max-w-4xl px-4 pt-6 md:pt-10 pb-36">
            <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-28 -left-28 h-96 w-96 rounded-full bg-[#FADCD9]/35 blur-3xl animate-tide-soft" />
      <div className="absolute -bottom-28 -right-28 h-96 w-96 rounded-full bg-[#F79489]/15 blur-3xl animate-tide-soft-reverse" />
    </div>

      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-[#4A3F3F] hidden md:block">baht-buddy 🌸</h1>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditingCycle(true)}
            className="text-xs font-medium text-[#7D6E6E] hover:text-[#4A3F3F] rounded-full border border-[#FADCD9] bg-white px-3 py-1.5 shadow-sm transition"
          >
            ⚙️ แก้ไขรอบ / งบ
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-medium text-[#7D6E6E] hover:text-red-500 rounded-full border border-[#FADCD9] bg-white px-3 py-1.5 shadow-sm transition"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      <Tabs defaultValue="home" className="flex flex-col gap-5">
        <TabsList className="grid w-full md:w-96 grid-cols-3">
          <TabsTrigger value="home">หน้าหลัก</TabsTrigger>
          <TabsTrigger value="spending">การใช้จ่าย</TabsTrigger>
          <TabsTrigger value="calendar">ปฏิทิน</TabsTrigger>
        </TabsList>

        <TabsContent value="home">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            <div className="space-y-5">
                            <BalanceCard s={s} />

              <div className="flex items-center justify-between rounded-xl border border-[#FADCD9] bg-white/80 px-3 py-2 text-xs">
                <span className="text-[#7D6E6E]">การนับวันเฉลี่ยงบ:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCountFrom("start_date")}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      countFrom === "start_date"
                        ? "bg-[#F79489] text-white font-medium"
                        : "text-[#7D6E6E] hover:bg-[#FADCD9]/40"
                    }`}
                  >
                    ตามวันเริ่มรอบ
                  </button>
                  <button
                    type="button"
                    onClick={() => setCountFrom("today")}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      countFrom === "today"
                        ? "bg-[#F79489] text-white font-medium"
                        : "text-[#7D6E6E] hover:bg-[#FADCD9]/40"
                    }`}
                  >
                    นับตั้งแต่วันนี้
                  </button>
                </div>
              </div>

              {fixedNum > 0 && (
                <div className="rounded-xl border border-[#FADCD9] bg-white/80 px-3 py-2 text-xs text-[#7D6E6E] space-y-1">
                  <div className="flex justify-between font-medium text-[#4A3F3F]">
                    <span>หักค่าหอ, ไฟ, น้ำ (เดือนนี้)</span>
                    <span>฿{fixedNum.toLocaleString()}</span>
                  </div>
                  <div className="flex gap-3 text-[11px]">
                    {dormNum > 0 && <span>ค่าหอ ฿{dormNum.toLocaleString()}</span>}
                    {electricNum > 0 && <span>ค่าไฟ ฿{electricNum.toLocaleString()}</span>}
                    {waterNum > 0 && <span>ค่าน้ำ ฿{waterNum.toLocaleString()}</span>}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#FADCD9] bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#4A3F3F]">
                  <div className="flex items-center gap-1.5">
                    <span>🧮 เป้ารายสัปดาห์ (แยก)</span>
                    <Input
                      type="number"
                      inputMode="decimal"
                      className="h-7 w-20 px-2 text-sm"
                      value={weeklyBudget}
                      onChange={e => setWeeklyBudget(e.target.value)}
                      onBlur={() => {
                        if (!weeklyBudget || Number(weeklyBudget) < 0) setWeeklyBudget("0");
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[#F79489]">
                    <span>กี่สัปดาห์</span>
                    <Input
                      type="number"
                      inputMode="numeric"
                      className="h-7 w-14 px-2 text-sm"
                      value={weeks}
                      onChange={e => setWeeks(e.target.value)}
                      onBlur={() => {
                        if (!weeks || Number(weeks) < 1) setWeeks("1");
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-bold text-[#4A3F3F]">
                      ฿{Math.max(0, budgetNum - spentThisWeek).toLocaleString()}
                    </span>
                    <p className="text-[11px] text-[#7D6E6E]">
                      คงเหลือสัปดาห์นี้ (ใช้ไป ฿{spentThisWeek.toLocaleString()})
                    </p>
                  </div>
                  <span className="text-right text-xs text-[#7D6E6E]">
                    เป้า {weeksNum} สัปดาห์ = {(budgetNum * weeksNum).toLocaleString()} บ.
                    <br />
                    เฉลี่ย/วัน ({weeksNum * 7} วัน): ฿{((budgetNum * weeksNum) / (weeksNum * 7)).toFixed(0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <RecentList txs={txs.slice(0, 5)} categories={categories} onDeleted={load} />
                            {goals.length > 0 && (() => {
                const totalSaved = goals.reduce((sum, g) => sum + Number(g.saved), 0);
                const totalTarget = goals.reduce((sum, g) => sum + Number(g.target_amount), 0);
                const totalPct = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;
                return (
                  <div className="rounded-3xl border border-[#FADCD9] bg-gradient-to-br from-[#FFF6F5] to-white p-5 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-[#7D6E6E]">
                      <span>💰 ยอดออมรวมทั้งหมด ({goals.length} เป้าหมาย)</span>
                      <span className="rounded-full bg-[#FADCD9]/60 px-2 py-0.5 text-[#F79489] font-semibold">
                        {totalPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-bold text-[#4A3F3F]">
                        ฿{totalSaved.toLocaleString()}
                      </span>
                      <span className="text-xs text-[#7D6E6E]">
                        จากเป้า ฿{totalTarget.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#FADCD9]/50">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${totalPct}%` }}
                      />
                    </div>
                  </div>
                );
              })()}

              {goals.map(g => (
                <GoalCard key={g.id} goal={g} max={s.balance} onSaved={load} />
              ))}
              <GoalCard max={s.balance} onSaved={load} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="spending">
          <div className="mx-auto max-w-2xl space-y-4">
            <SpendingOverview s={s} cycle={cycle} txs={txs} categories={categories} today={today} />
            <ImportSheet
              onImport={async (rows: ImportedTx[]) => {
                const payload = rows.map((r) => ({
                  type: r.type,
                  amount: Math.round(r.amount * 100) / 100,
                  category_id: null,
                  note: r.title.trim() || null,
                }));

                const { error } = await supabase.from("transactions").insert(payload);
                if (error) {
                  toast.error("นำเข้าไม่สำเร็จ ลองอีกครั้ง");
                  return;
                }
                toast.success(`นำเข้าแล้ว ${rows.length} รายการ`);
                load();
              }}
            />
                        <Button
              type="button"
              variant="outline"
              className="w-full rounded-2xl border-[#FADCD9] bg-white/90 text-[#4A3F3F] hover:bg-[#FADCD9]/30"
              onClick={() => {
                if (txs.length === 0) return toast("ยังไม่มีรายการให้ส่งออกนะ");
                const header = ["วันที่", "ประเภท", "หมวดหมู่", "จำนวนเงิน", "โน้ต"];
                const rows = txs.map(t => {
                  const cat = categories.find(c => c.id === t.category_id)?.name ?? "-";
                  const typeLabel = t.type === "income" ? "รายรับ" : t.type === "saving" ? "ออมเงิน" : "รายจ่าย";
                  return [
                    bkkDate(t.occurred_at),
                    typeLabel,
                    cat,
                    String(t.amount),
                    `"${(t.note ?? "").replace(/"/g, '""')}"`,
                  ].join(",");
                });
                const csv = "\uFEFF" + [header.join(","), ...rows].join("\n");
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `baht-buddy-${cycle.start_date}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success(`ส่งออก ${txs.length} รายการแล้ว`);
              }}
            >
              📥 ส่งออกรายการรอบนี้เป็น CSV (Excel)
            </Button>

          </div>
        </TabsContent>
        <TabsContent value="calendar">
          <CalendarTab cycle={netCycle} txs={txs} categories={categories} today={today} />
        </TabsContent>
      </Tabs>

      <QuickAddDrawer categories={categories} onSaved={load} />
    </main>
  );
}
function NewCycle({
  today,
  initial,
  onCancel,
  onSaved,
}: {
  today: string;
  initial?: Cycle & { id?: number | string };
  onCancel?: () => void;
  onSaved: () => void;
}) {
  const [total, setTotal] = useState(initial ? String(initial.total_budget) : "");
  const [start, setStart] = useState(initial ? initial.start_date : today);
  const [end, setEnd] = useState(initial ? initial.end_date : addDays(today, 30));
  const [dorm, setDorm] = useState(initial ? String((initial as any).dorm_cost ?? "") : "");
  const [electric, setElectric] = useState(initial ? String((initial as any).electric_cost ?? "") : "");
  const [water, setWater] = useState(initial ? String((initial as any).water_cost ?? "") : "");

  const totalBills = (Number(dorm) || 0) + (Number(electric) || 0) + (Number(water) || 0);

  async function save() {
    if (!(Number(total) > 0) || start > end) return toast("ใส่งบ และเช็กวันเริ่ม–วันสิ้นสุดให้ถูกต้องนะ");
    const payload = {
      total_budget: Number(total),
      start_date: start,
      end_date: end,
      dorm_cost: Number(dorm) || 0,
      electric_cost: Number(electric) || 0,
      water_cost: Number(water) || 0,
    };
    const { error } = initial?.id
      ? await supabase.from("budget_cycles").update(payload).eq("id", initial.id)
      : await supabase.from("budget_cycles").insert(payload);

    if (error) toast.error("บันทึกไม่สำเร็จ (ช่วงวันอาจซ้อนกับรอบเดิม)");
    else {
      toast.success(initial ? "อัปเดตรอบเรียบร้อย" : "เริ่มรอบใหม่แล้ว");
      onSaved();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border border-[#FADCD9] bg-white/90 p-6 shadow-sm space-y-4">
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold text-[#4A3F3F]">
            {initial ? "แก้ไขรอบเงินเข้า" : "ตั้งรอบเงินเข้า"}
          </h1>
          <p className="text-xs text-[#7D6E6E]">
            ระบุเงินก้อนที่มีและช่วงเวลาที่ต้องการวางแผนใช้
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#4A3F3F]">
              งบประมาณรอบนี้ (บาท)
            </label>
            <Input
              type="number"
              inputMode="decimal"
              placeholder="เช่น 4000"
              value={total}
              onChange={e => setTotal(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#FADCD9] bg-[#FFF9F8] p-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#4A3F3F]">
                จ่ายค่าหอ, ไฟ, น้ำ (รายเดือน)
              </label>
              <span className="text-[11px] font-medium text-[#F79489]">
                รวม ฿{totalBills.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <span className="text-[11px] text-[#7D6E6E]">ค่าหอ</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={dorm}
                  onChange={e => setDorm(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-[#7D6E6E]">ค่าไฟ</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={electric}
                  onChange={e => setElectric(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-[#7D6E6E]">ค่าน้ำ</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={water}
                  onChange={e => setWater(e.target.value)}
                />
              </div>
            </div>
            <p className="text-[10px] text-[#9A8C8C]">
              แยกเก็บตามเดือน กันออกก่อนคิดงบต่อวัน
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#4A3F3F]">
              วันเริ่มรอบ
            </label>
            <Input type="date" aria-label="วันเริ่ม" value={start} onChange={e => setStart(e.target.value)} />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#4A3F3F]">
              วันสิ้นสุดรอบ
            </label>
            <Input type="date" aria-label="วันสิ้นสุด" value={end} onChange={e => setEnd(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <Button className="w-full" onClick={save}>
            {initial ? "บันทึกการแก้ไข" : "เริ่มรอบ"}
          </Button>
          {onCancel && (
            <Button variant="outline" className="w-full" onClick={onCancel}>
              ยกเลิก
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

 