"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) return toast("กรอกอีเมลและรหัสผ่านให้ครบก่อนนะ");

    if (isSignUp) {
      if (password.length < 6) {
        return toast("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษรนะ");
      }
      if (password !== confirmPassword) {
        return toast.error("รหัสผ่านกับยืนยันรหัสผ่านไม่ตรงกัน");
      }
    }

    setLoading(true);
    const { data, error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) return toast.error(error.message);
    if (data.session) {
      if (isSignUp) toast.success("สมัครสมาชิกสำเร็จ! ยินดีต้อนรับสู่ baht-buddy");
      router.replace("/");
    } else {
      toast("เช็กอีเมลเพื่อยืนยันก่อนนะ");
    }
  }

  function switchMode(signUpMode: boolean) {
    setIsSignUp(signUpMode);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FFF6F5] p-4">
            <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#FADCD9]/90 blur-3xl animate-tide" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#F79489]/45 blur-3xl animate-tide-reverse" />

      <div className="relative z-10 w-full max-w-sm rounded-3xl border border-[#FADCD9] bg-white/85 p-8 shadow-sm backdrop-blur-md">
        <div className="mb-6 text-center space-y-1">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FADCD9]/50 text-3xl shadow-inner">
            🌸
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#4A3F3F]">
            {isSignUp ? "สมัครสมาชิก" : "baht-buddy"}
          </h1>
          <p className="text-xs text-[#7D6E6E]">
            {isSignUp
              ? "สร้างบัญชีใหม่เพื่อเริ่มต้นวางแผนการเงิน"
              : "จัดการเงินง่ายๆ สบายใจทุกวัน"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-2.5">
            <Input
              type="email"
              placeholder="อีเมล"
              className="h-11 rounded-xl border-[#FADCD9] bg-white/90 focus-visible:ring-[#F79489]"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading}
            />

            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder={isSignUp ? "รหัสผ่าน (อย่างน้อย 6 ตัว)" : "รหัสผ่าน"}
                className="h-11 rounded-xl border-[#FADCD9] bg-white/90 pr-10 focus-visible:ring-[#F79489]"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A8C8C] hover:text-[#4A3F3F] transition"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {isSignUp && (
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="ยืนยันรหัสผ่านอีกครั้ง"
                  className="h-11 rounded-xl border-[#FADCD9] bg-white/90 pr-10 focus-visible:ring-[#F79489]"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(prev => !prev)}
                  aria-label={showConfirmPassword ? "ซ่อนยืนยันรหัสผ่าน" : "แสดงยืนยันรหัสผ่าน"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A8C8C] hover:text-[#4A3F3F] transition"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#F79489] font-semibold text-white hover:bg-[#f27c6e] transition"
            >
              {loading
                ? "กำลังดำเนินการ…"
                : isSignUp
                  ? "ยืนยันสมัครสมาชิก"
                  : "เข้าสู่ระบบ"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => switchMode(!isSignUp)}
              className="h-11 w-full rounded-xl border-[#FADCD9] bg-white/80 font-medium text-[#4A3F3F] hover:bg-[#FADCD9]/30 transition"
            >
              {isSignUp ? "มีบัญชีอยู่แล้ว? กลับไปเข้าสู่ระบบ" : "สมัครสมาชิก"}
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}
