"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, Mail, PiggyBank, Target, Wallet, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";

// dark:bg-white กันไม่ให้สไตล์ dark ของ shadcn ทับเป็นสีชมพู
const inputClass =
  "h-12 rounded-2xl border-[#FADCD9] bg-white pl-11 text-[#4A3F3F] focus-visible:border-[#F79489] focus-visible:ring-[#F79489]/40 dark:bg-white";
const iconClass = "pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D6E6E]";
const eyeClass = "absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#7D6E6E] transition hover:text-[#4A3F3F]";

const features = [
  { icon: Wallet, text: "รู้ทันทีว่าวันนี้ใช้ได้อีกกี่บาท" },
  { icon: Target, text: "เก็บเงินตามเป้าหมาย ทีละนิดก็ถึง" },
  { icon: Zap, text: "จดรายจ่ายไวใน 3 แตะ" },
];

function PiggyLogo() {
  return (
    <svg viewBox="0 0 120 110" className="h-24 w-24 md:h-40 md:w-40" aria-hidden="true">
      {/* เหรียญบาท */}
      <circle cx="62" cy="18" r="15" fill="#FFD66B" stroke="#4A3F3F" strokeWidth="3" />
      <text x="62" y="24" textAnchor="middle" fontSize="17" fontWeight="700" fill="#4A3F3F">฿</text>
      {/* ขา หู ตัว */}
      <g fill="#F79489" stroke="#4A3F3F" strokeWidth="3" strokeLinejoin="round">
        <path d="M34 84v16h14V88M74 88v12h14V84" />
        <path d="M76 44l18-12 1 24" />
        <ellipse cx="60" cy="66" rx="43" ry="30" />
        <rect x="88" y="58" width="22" height="19" rx="9" fill="#F8AFA6" />
      </g>
      <g fill="#4A3F3F">
        <circle cx="82" cy="55" r="3.5" />
        <circle cx="96" cy="67" r="2" />
        <circle cx="103" cy="67" r="2" />
        <rect x="50" y="39" width="24" height="5" rx="2.5" />
      </g>
      <ellipse cx="78" cy="69" rx="6" ry="4" fill="#FADCD9" />
      <path d="M18 60c-10-2-10-14-2-12" fill="none" stroke="#4A3F3F" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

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
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#FFF6F5] px-4 py-8 text-[#4A3F3F]">
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#FADCD9]/90 blur-3xl animate-tide-soft" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#F79489]/40 blur-3xl animate-tide-soft-reverse" />

      <div className="relative z-10 grid w-full max-w-sm items-center gap-6 md:max-w-4xl md:grid-cols-2 md:gap-14">
        <section className="flex flex-col items-center text-center md:items-start md:text-left">
          <PiggyLogo />
          <p className="mt-2 text-3xl font-bold tracking-tight md:text-5xl">baht-buddy</p>
          <p className="mt-2 text-base font-medium md:text-xl">เพื่อนคู่กระเป๋า คุมงบทุกวัน เก็บเงินถึงเป้า</p>
          <ul className="mt-8 hidden space-y-3 md:block">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[#7D6E6E]">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-[#4A3F3F] shadow-sm">
                  <Icon className="h-5 w-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[2rem] border border-[#FADCD9] bg-white/90 p-6 shadow-[0_16px_48px_rgba(74,63,63,0.08)] backdrop-blur-md sm:p-8">
          <h1 className="text-xl font-bold">{isSignUp ? "เปิดกระปุกใบใหม่กัน" : "ยินดีต้อนรับกลับมา"}</h1>
          <p className="mb-5 mt-1 text-sm text-[#7D6E6E]">
            {isSignUp ? "สมัครสมาชิกเพื่อเริ่มวางแผนการเงิน" : "เข้าสู่ระบบเพื่อดูงบของวันนี้"}
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <div className="relative">
              <Mail className={iconClass} />
              <Input type="email" autoComplete="email" aria-label="อีเมล" placeholder="อีเมล"
                className={inputClass} value={email} onChange={e => setEmail(e.target.value)} disabled={loading} />
            </div>

            <div className="relative">
              <Lock className={iconClass} />
              <Input type={showPassword ? "text" : "password"} autoComplete={isSignUp ? "new-password" : "current-password"}
                aria-label="รหัสผ่าน" placeholder={isSignUp ? "รหัสผ่าน (อย่างน้อย 6 ตัว)" : "รหัสผ่าน"}
                className={`${inputClass} pr-12`} value={password} onChange={e => setPassword(e.target.value)} disabled={loading} />
              <button type="button" onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} className={eyeClass}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {isSignUp && (
              <div className="relative">
                <Lock className={iconClass} />
                <Input type={showConfirmPassword ? "text" : "password"} autoComplete="new-password"
                  aria-label="ยืนยันรหัสผ่าน" placeholder="ยืนยันรหัสผ่านอีกครั้ง"
                  className={`${inputClass} pr-12`} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} disabled={loading} />
                <button type="button" onClick={() => setShowConfirmPassword(prev => !prev)}
                  aria-label={showConfirmPassword ? "ซ่อนยืนยันรหัสผ่าน" : "แสดงยืนยันรหัสผ่าน"} className={eyeClass}>
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}

            <Button type="submit" disabled={loading}
              className="!mt-5 h-12 w-full rounded-2xl bg-[#F79489] text-base font-bold text-[#4A3F3F] transition hover:bg-[#F8AFA6]">
              <PiggyBank className="h-5 w-5" />
              {loading ? "กำลังดำเนินการ…" : isSignUp ? "ยืนยันสมัครสมาชิก" : "เข้าสู่ระบบ"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[#7D6E6E]">
            {isSignUp ? "มีบัญชีอยู่แล้ว?" : "ยังไม่มีบัญชี?"}{" "}
            <button type="button" disabled={loading} onClick={() => switchMode(!isSignUp)}
              className="font-bold text-[#4A3F3F] underline decoration-[#F79489] decoration-2 underline-offset-4">
              {isSignUp ? "กลับไปเข้าสู่ระบบ" : "สมัครสมาชิก"}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}
