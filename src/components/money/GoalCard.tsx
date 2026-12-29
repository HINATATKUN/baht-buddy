"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { baht, type Goal } from "@/lib/budget";

export function GoalCard({ goal, max, onSaved }: { goal?: Goal; max: number; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const n = Number(value);
    if (!(n > 0) || (!goal && !name.trim())) return toast("กรอกข้อมูลให้ครบก่อนนะ");
    if (goal && n > max) return toast("เก็บได้ไม่เกินเงินคงเหลือในรอบ");
    setBusy(true);
    const { error } = goal
      ? await supabase.from("transactions").insert({ type: "saving", amount: n, goal_id: goal.id })
      : await supabase.from("saving_goals").insert({ name: name.trim(), target_amount: n });
    setBusy(false);
    if (error) return toast.error("บันทึกไม่สำเร็จ");
    setValue(""); onSaved();
  }
  const pct = goal ? Math.min(100, (goal.saved / goal.target_amount) * 100) : 0;

  return (
    <Card className="gap-3 rounded-3xl border-0 p-6 shadow-sm">
      <h2 className="font-bold">{goal ? `🎯 ${goal.name}` : "ตั้งเป้าหมายเก็บเงิน"}</h2>
      {goal ? <>
        <div className="h-2.5 overflow-hidden rounded-full bg-accent"><div className="h-full bg-secondary" style={{ width: `${pct}%` }} /></div>
        <p className="text-sm text-muted-foreground">{baht(Number(goal.saved))} จาก {baht(Number(goal.target_amount))}</p>
      </> : <Input placeholder="ชื่อเป้าหมาย" value={name} onChange={e => setName(e.target.value)} />}
      <div className="flex gap-2">
        <Input type="number" inputMode="decimal" placeholder={goal ? "เก็บเพิ่ม (บาท)" : "ยอดเป้าหมาย (บาท)"} value={value} onChange={e => setValue(e.target.value)} />
        <Button onClick={submit} disabled={busy}>{goal ? "เก็บเงิน" : "สร้าง"}</Button>
      </div>
    </Card>
  );
}
