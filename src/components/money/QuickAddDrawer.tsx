"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/lib/budget";

const fieldClass =
  "rounded-2xl border-[#FADCD9] !bg-white text-[#4A3F3F] focus-visible:border-[#F79489] focus-visible:ring-[#F79489]/30";
const fabClass =
  "pointer-events-auto h-14 min-w-0 rounded-full text-base font-bold shadow-[0_8px_24px_rgba(74,63,63,0.16)] transition active:scale-[0.98]";

export function QuickAddDrawer({ categories, onSaved }: { categories: Category[]; onSaved: () => void }) {
  const [mode, setMode] = useState<"income" | "expense" | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const isIncome = mode === "income";

  function openMode(nextMode: "income" | "expense") {
    setMode(nextMode);
    setAmount("");
    setNote("");
  }

  async function save(type: "expense" | "income", category_id: number | null) {
    const value = Math.round(Number(amount) * 100) / 100;
    if (!(value > 0)) return toast("ใส่จำนวนเงินก่อนนะ");
    setBusy(true);
    const { data, error } = await supabase
      .from("transactions")
      .insert({ type, amount: value, category_id, note: note.trim() || null })
      .select("id")
      .single();
    setBusy(false);
    if (error) return toast.error("บันทึกไม่สำเร็จ ลองอีกครั้ง");
    setMode(null);
    setAmount("");
    setNote("");
    onSaved();
    toast(type === "income" ? "บันทึกรายรับแล้ว" : "บันทึกรายจ่ายแล้ว", {
      action: {
        label: "เลิกทำ",
        onClick: async () => {
          const { error } = await supabase.from("transactions").delete().eq("id", data.id);
          if (error) toast.error("เลิกทำไม่สำเร็จ");
          else onSaved();
        },
      },
    });
  }

  return (
    <>
      {/* พื้นไล่สีจางๆ ช่วยแยกปุ่มออกจากเนื้อหาด้านหลัง */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#FFF6F5] via-[#FFF6F5]/80 to-transparent px-4 pt-8 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-sm grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => openMode("income")}
            className={`${fabClass} bg-emerald-600 text-white hover:bg-emerald-700`}
          >
            + รายรับ
          </button>
          <button
            type="button"
            onClick={() => openMode("expense")}
            className={`${fabClass} bg-[#F79489] text-[#4A3F3F] hover:bg-[#F8AFA6]`}
          >
            − รายจ่าย
          </button>
        </div>
      </div>

      <Drawer open={mode !== null} onOpenChange={open => !open && setMode(null)}>
        <DrawerContent className="!rounded-t-3xl border-[#FADCD9] !bg-white text-[#4A3F3F]">
          <div className="mx-auto min-h-0 w-full max-w-md space-y-4 overflow-y-auto px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <DrawerTitle className={`text-center text-lg font-bold ${isIncome ? "text-emerald-700" : "text-[#4A3F3F]"}`}>
              {isIncome ? "ได้รับเงินมาเท่าไหร่" : "จ่ายไปเท่าไหร่"}
            </DrawerTitle>

            <Input
              type="number"
              inputMode="decimal"
              placeholder="0"
              aria-label="จำนวนเงิน"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className={`${fieldClass} h-20 text-center text-4xl font-bold tabular-nums md:text-4xl`}
            />

            <div className="grid grid-cols-4 gap-2">
              {(isIncome ? [100, 500, 1000, 5000] : [10, 20, 50, 100]).map(n => (
                <Button
                  key={n}
                  type="button"
                  variant="secondary"
                  className={`h-11 rounded-2xl font-semibold text-[#4A3F3F] ${
                    isIncome ? "bg-emerald-50 hover:bg-emerald-100" : "bg-[#FADCD9]/50 hover:bg-[#FADCD9]"
                  }`}
                  onClick={() => setAmount(a => String((Number(a) || 0) + n))}
                >
                  +{n.toLocaleString()}
                </Button>
              ))}
            </div>

            <Input
              type="text"
              placeholder={
                isIncome
                  ? "โน้ตสั้นๆ เช่น เงินเดือน, งานเสริม, แม่โอนให้"
                  : "โน้ตสั้นๆ เช่น ค่าข้าว, ค่าน้ำ (ไม่บังคับ)"
              }
              aria-label="โน้ต"
              value={note}
              onChange={e => setNote(e.target.value)}
              className={`${fieldClass} h-12`}
            />

            {isIncome ? (
              <Button
                type="button"
                className="h-12 w-full rounded-2xl bg-emerald-600 text-base font-bold text-white hover:bg-emerald-700"
                disabled={busy}
                onClick={() => save("income", null)}
              >
                {busy ? "กำลังบันทึก…" : "บันทึกรายรับ"}
              </Button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[#7D6E6E]">
                  {busy ? "กำลังบันทึก…" : "แตะหมวดหมู่เพื่อบันทึกทันที"}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {categories.map(c => (
                    <Button
                      key={c.id}
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      className="h-auto min-h-[4.5rem] min-w-0 flex-col gap-1 whitespace-normal rounded-2xl border border-[#FADCD9] bg-white px-1 py-2 text-[#4A3F3F] hover:bg-[#FADCD9]/50 active:scale-[0.97]"
                      onClick={() => save("expense", c.id)}
                    >
                      <span className="text-2xl">{c.icon}</span>
                      <span className="text-xs leading-tight">{c.name}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
