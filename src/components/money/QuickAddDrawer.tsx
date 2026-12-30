"use client";
import { ImportSheet, type ImportedTx } from "@/components/ImportSheet";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/lib/budget";

export function QuickAddDrawer({ categories, onSaved }: { categories: Category[]; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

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
    setOpen(false);
    setAmount("");
    setNote("");
    onSaved();
    toast("บันทึกแล้ว", {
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
    <Drawer open={open} onOpenChange={setOpen}>
            <DrawerTrigger
        className={`${buttonVariants()} fixed inset-x-6 bottom-[calc(1rem+env(safe-area-inset-bottom))] mx-auto h-14 max-w-md rounded-full text-lg font-bold`}
      >
        + จดรายจ่ายด่วน
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md space-y-3 p-5">
          <DrawerTitle>จ่ายไปเท่าไหร่</DrawerTitle>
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
            placeholder="โน้ตสั้นๆ เช่น ค่าขนมแม่, งานเสริม (ไม่บังคับ)"
            aria-label="โน้ต"
            value={note}
            onChange={e => setNote(e.target.value)}
          />
          <div className="grid grid-cols-4 gap-2">
            {[10, 20, 50, 100].map(n => (
              <Button key={n} variant="secondary" onClick={() => setAmount(a => String((Number(a) || 0) + n))}>
                +{n}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {categories.map(c => (
              <Button key={c.id} variant="ghost" disabled={busy} className="h-auto flex-col py-2" onClick={() => save("expense", c.id)}>
                <span className="text-2xl">{c.icon}</span>
                <span className="text-xs">{c.name}</span>
              </Button>
            ))}
          </div>
          <Button variant="outline" className="w-full" disabled={busy} onClick={() => save("income", null)}>
            บันทึกเป็นรายรับ
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
