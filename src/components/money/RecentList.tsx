"use client";
import { toast } from "sonner";
import { PiggyBank, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { baht, bkkDate, formatThaiDate, type Category, type Tx } from "@/lib/budget";

export function RecentList({
  txs,
  categories,
  title = "รายการล่าสุด",
  onDeleted,
}: {
  txs: Tx[];
  categories: Category[];
  title?: string;
  onDeleted?: () => void;
}) {
  async function handleDelete(id: number | string, name: string) {
    if (!confirm(`ต้องการลบรายการ "${name}" ใช่ไหม?`)) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      toast.error("ลบรายการไม่สำเร็จ");
    } else {
      toast.success("ลบรายการแล้ว");
      onDeleted?.();
    }
  }

  return (
    <Card className="gap-3 rounded-3xl border border-[#FADCD9] bg-white/90 p-5 text-[#4A3F3F] shadow-[0_8px_30px_rgba(74,63,63,0.06)] sm:p-6">
      <h2 className="font-bold">{title}</h2>

      {!txs.length && (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-[#7D6E6E]">
          <PiggyBank className="h-9 w-9 text-[#F79489]" />
          <p>ยังไม่มีรายการ กดปุ่มด้านล่างเพื่อจดได้เลย</p>
        </div>
      )}

      <ul className="divide-y divide-[#FADCD9]/60">
        {txs.map(t => {
          const c = categories.find(c => c.id === t.category_id);
          const [icon, name] =
            t.type === "income"
              ? ["💰", "รายรับ"]
              : t.type === "saving"
                ? ["🐷", "เก็บเข้าเป้าหมาย"]
                : [c?.icon ?? "📦", c?.name ?? "อื่นๆ"];
          const tint = t.type === "income" ? "bg-emerald-50" : t.type === "saving" ? "bg-[#FADCD9]/60" : "bg-[#FFF6F5]";
          const amountColor =
            t.type === "income" ? "text-emerald-600" : t.type === "saving" ? "text-[#7D6E6E]" : "text-[#4A3F3F]";

          return (
            <li key={t.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
              <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-2xl text-lg ${tint}`}>
                {icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{t.note || name}</span>
                <small className="block truncate text-[#7D6E6E]">
                  {formatThaiDate(bkkDate(t.occurred_at))}{t.note ? ` · ${name}` : ""}
                </small>
              </span>
              <b className={`shrink-0 tabular-nums ${amountColor}`}>
                {t.type === "income" ? "+" : "-"}
                {baht(Number(t.amount))}
              </b>
              {onDeleted && (
                <button
                  type="button"
                  onClick={() => handleDelete(t.id, name)}
                  title="ลบรายการนี้"
                  aria-label={`ลบรายการ ${t.note || name}`}
                  className="grid size-9 shrink-0 place-items-center rounded-xl text-[#7D6E6E]/70 transition hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
