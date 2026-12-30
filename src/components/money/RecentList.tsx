"use client";
import { toast } from "sonner";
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
    <Card className="gap-4 rounded-3xl border-0 bg-[#FFFACD] p-6 shadow-sm">
      <h2 className="font-bold">{title}</h2>
      {!txs.length && <p className="text-sm text-muted-foreground">ยังไม่มีรายการ กดปุ่มด้านล่างเพื่อจดได้เลย</p>}
      <ul className="space-y-3">
        {txs.map(t => {
          const c = categories.find(c => c.id === t.category_id);
          const [icon, name] =
            t.type === "income"
              ? ["💰", "รายรับ"]
              : t.type === "saving"
                ? ["🐷", "เก็บเข้าเป้าหมาย"]
                : [c?.icon ?? "📦", c?.name ?? "อื่นๆ"];
          return (
            <li key={t.id} className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-white">{icon}</span>
              <span className="flex-1">
                {t.note || name}
                <small className="block text-muted-foreground">
                  {formatThaiDate(bkkDate(t.occurred_at))}{t.note ? ` · ${name}` : ""}
                </small>
              </span>

              <b>
                {t.type === "income" ? "+" : "-"}
                {baht(Number(t.amount))}
              </b>
              {onDeleted && (
                <button
                  type="button"
                  onClick={() => handleDelete(t.id, name)}
                  title="ลบรายการนี้"
                  className="ml-1 rounded-xl p-1.5 text-sm text-muted-foreground transition hover:bg-white/80 hover:text-red-500"
                >
                  🗑️
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
