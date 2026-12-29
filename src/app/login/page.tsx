"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  async function go(signUp: boolean) {
    const { data, error } = signUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) return toast.error(error.message);
    if (data.session) router.replace("/"); else toast("เช็กอีเมลเพื่อยืนยันก่อนนะ");
  }
  return (
    <main className="mx-auto max-w-sm space-y-3 p-6">
      <h1 className="text-xl font-bold">เข้าสู่ระบบ 🌸</h1>
      <Input type="email" placeholder="อีเมล" value={email} onChange={e => setEmail(e.target.value)} />
      <Input type="password" placeholder="รหัสผ่าน" value={password} onChange={e => setPassword(e.target.value)} />
      <Button className="w-full" onClick={() => go(false)}>เข้าสู่ระบบ</Button>
      <Button className="w-full" variant="outline" onClick={() => go(true)}>สมัครสมาชิก</Button>
    </main>
  );
}
