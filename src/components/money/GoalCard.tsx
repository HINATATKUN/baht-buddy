 "use client";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { baht, type Goal } from "@/lib/budget";

export function GoalCard({ goal, max, onSaved }: { goal?: Goal; max: number; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const saved = goal ? Number(goal.saved) : 0;
  const target = goal ? Number(goal.target_amount) : 0;
  const remaining = Math.max(0, target - saved);
  const pct = goal && target > 0 ? Math.min(100, (saved / target) * 100) : 0;
  const isDone = goal ? remaining <= 0 && target > 0 : false;

  async function submit() {
    const n = Math.round(Number(value) * 100) / 100;
    if (!(n > 0) || (!goal && !name.trim())) return toast("กรอกข้อมูลให้ครบก่อนนะ");
    if (goal && n > max) return toast("เก็บได้ไม่เกินเงินคงเหลือในรอบ");

    setBusy(true);
    const { error } = goal
      ? await supabase.from("transactions").insert({ type: "saving", amount: n, goal_id: goal.id })
      : await supabase.from("saving_goals").insert({ name: name.trim(), target_amount: n });
    setBusy(false);

    if (error) return toast.error("บันทึกไม่สำเร็จ");

    if (goal && saved + n >= target) {
      toast.success(`🎉 ยินดีด้วย! ออม "${goal.name}" ครบเป้าแล้ว!`);
    } else {
      toast.success(goal ? `หยอดกระปุก "${goal.name}" แล้ว` : `สร้างเป้าหมาย "${name.trim()}" แล้ว`);
    }

    setValue("");
    setName("");
    onSaved();
  }

  async function removeGoal() {
    if (!goal) return;
    const msg = isDone
      ? `เป้าหมาย "${goal.name}" สำเร็จแล้ว! ต้องการเคลียร์การ์ดนี้ออกใช่ไหม?\n(ประวัติการออมเงินเดิมจะยังอยู่ครบ)`
      : `ต้องการลบเป้าหมาย "${goal.name}" ใช่ไหม?\n(ประวัติการออมเงินเดิมจะยังอยู่ครบ)`;

    if (!window.confirm(msg)) return;

    setBusy(true);
    // 1. ปลดการผูก goal_id ในตาราง transactions ก่อน กันติด Foreign Key
    const { error: unlinkError } = await supabase
      .from("transactions")
      .update({ goal_id: null })
      .eq("goal_id", goal.id);

    if (unlinkError) {
      setBusy(false);
      return toast.error("ปลดรายการออมไม่สำเร็จ");
    }

    // 2. ลบเป้าหมายออกจากตาราง saving_goals
    const { error } = await supabase.from("saving_goals").delete().eq("id", goal.id);
    setBusy(false);

    if (error) return toast.error("ลบเป้าหมายไม่สำเร็จ");
    toast.success(isDone ? `เคลียร์เป้าหมาย "${goal.name}" เรียบร้อยแล้ว` : "ลบเป้าหมายแล้ว");
    onSaved();
  }

  return (
    <Card
      className={`gap-3 rounded-3xl border p-5 shadow-sm transition-all duration-500 ${
        isDone
          ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70"
          : "border-[#FADCD9] bg-white/90"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-bold text-[#4A3F3F]">
          {goal ? (
            <>
              <span className={isDone ? "inline-block animate-bounce text-lg" : ""}>
                {isDone ? "🎉" : "🎯"}
              </span>
              <span>{goal.name}</span>
            </>
          ) : (
            "➕ ตั้งเป้าหมายเก็บเงินซื้อของ"
          )}
        </h2>
        {goal && (
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isDone ? "bg-emerald-100 text-emerald-700" : "bg-[#FADCD9]/60 text-[#F79489]"
              }`}
            >
              {isDone ? "ครบเป้าแล้ว!" : `${pct.toFixed(0)}%`}
            </span>
            <button
              type="button"
              onClick={removeGoal}
              disabled={busy}
              aria-label="ลบเป้าหมาย"
              className="text-[#9A8C8C] transition hover:text-red-500 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {goal ? (
        <>
          <div className="h-3 overflow-hidden rounded-full bg-[#FADCD9]/50">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isDone ? "bg-emerald-500 animate-pulse" : "bg-[#F79489]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-[#7D6E6E]">
            <span>
              เก็บแล้ว <strong className="text-[#4A3F3F]">{baht(saved)}</strong> / {baht(target)}
            </span>
            <span>{isDone ? "พร้อมซื้อได้เลย!" : `ขาดอีก ${baht(remaining)}`}</span>
          </div>

          {isDone ? (
            <div className="mt-1 space-y-2 rounded-2xl border border-emerald-200/80 bg-white/80 p-3 text-center">
              <p className="text-sm font-semibold text-emerald-700">
                <span className="mr-1 inline-block animate-bounce">✨</span>
                ยินดีด้วย! ออมครบเป้าหมายแล้ว
                <span className="ml-1 inline-block animate-bounce">✨</span>
              </p>
              <p className="text-[11px] text-[#7D6E6E]">
                พร้อมซื้อของที่ตั้งใจไว้ได้เลย หรือกดเคลียร์การ์ดนี้ออกได้ถ้าไม่อยากให้รกหน้าจอ
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={removeGoal}
                className="w-full rounded-xl border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                เคลียร์เป้าหมายนี้ออก
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[50, 100, 200].map(n => (
                <button
                  key={n}
                  type="button"
                  disabled={busy}
                  onClick={() => setValue(v => String((Number(v) || 0) + n))}
                  className="rounded-lg bg-[#FFF6F5] py-1 text-xs font-medium text-[#4A3F3F] transition hover:bg-[#FADCD9]/60"
                >
                  +{n}
                </button>
              ))}
              <button
                type="button"
                disabled={busy || max <= 0}
                onClick={() => setValue(String(Math.floor(Math.min(remaining, max))))}
                className="rounded-lg bg-[#FADCD9]/50 py-1 text-xs font-medium text-[#F79489] transition hover:bg-[#FADCD9] disabled:opacity-40"
              >
                เติมเต็ม
              </button>
            </div>
          )}
        </>
      ) : (
        <Input
          placeholder="ชื่อของที่อยากได้ เช่น หูฟัง, รองเท้า"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      )}

      {!isDone && (
        <div className="flex gap-2">
          <Input
            type="number"
            inputMode="decimal"
            placeholder={goal ? "หยอดเพิ่ม (บาท)" : "ราคาเป้าหมาย (บาท)"}
            value={value}
            onChange={e => setValue(e.target.value)}
          />
          <Button
            onClick={submit}
            disabled={busy}
            className={goal ? "bg-[#F79489] text-white hover:bg-[#f27c6e]" : ""}
          >
            {goal ? "หยอดเงิน" : "สร้าง"}
          </Button>
        </div>
      )}
    </Card>
  );
}
