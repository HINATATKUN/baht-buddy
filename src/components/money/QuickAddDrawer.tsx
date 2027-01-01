"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/lib/budget";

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
      <div className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md items-center gap-3">
        <button
          type="button"
          onClick={() => openMode("income")}
          className="h-14 flex-1 rounded-full bg-emerald-500 text-base font-bold text-white shadow-md transition hover:bg-emerald-600 active:scale-[0.98]"
        >
          + รายรับ
        </button>
        <button
          type="button"
          onClick={() => openMode("expense")}
          className="h-14 flex-1 rounded-full bg-[#F79489] text-base font-bold text-white shadow-md transition hover:bg-[#f27c6e] active:scale-[0.98]"
        >
          − รายจ่าย
        </button>
      </div>

      <Drawer open={mode !== null} onOpenChange={open => !open && setMode(null)}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-md space-y-3 p-5">
            <DrawerTitle className={isIncome ? "text-emerald-600" : "text-[#F79489]"}>
              {isIncome ? "ได้รับเงินมาเท่าไหร่" : "จ่ายไปเท่าไหร่"}
            </DrawerTitle>

            <Input
              type="number"
              inputMode="decimal"
              placeholder="0"
              aria-label="จำนวนเงิน"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="h-20 text-center text-4xl md:text-4xl"
            />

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
            />

            <div className="grid grid-cols-4 gap-2">
              {(isIncome ? [100, 500, 1000, 5000] : [10, 20, 50, 100]).map(n => (
                <Button key={n} variant="secondary" onClick={() => setAmount(a => String((Number(a) || 0) + n))}>
                  +{n.toLocaleString()}
                </Button>
              ))}
            </div>

            {isIncome ? (
              <Button
                className="h-12 w-full rounded-xl bg-emerald-500 text-base font-semibold text-white hover:bg-emerald-600"
                disabled={busy}
                onClick={() => save("income", null)}
              >
                {busy ? "กำลังบันทึก…" : "บันทึกรายรับ"}
              </Button>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {categories.map(c => (
                  <Button
                    key={c.id}
                    variant="ghost"
                    disabled={busy}
                    className="h-auto flex-col py-2"
                    onClick={() => save("expense", c.id)}
                  >
                    <span className="text-2xl">{c.icon}</span>
                    <span className="text-xs">{c.name}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
