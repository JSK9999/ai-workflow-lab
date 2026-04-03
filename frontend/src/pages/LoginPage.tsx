import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button, TextField } from "@exem-ui/react";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillAccount = (em: string, pw: string) => {
    setEmail(em);
    setPassword(pw);
  };

  return (
    <div className="relative flex min-h-screen" style={{ fontFamily: "'Pretendard', system-ui, sans-serif" }}>
      {/* 왼쪽: 배경 이미지 */}
      <div className="hidden md:flex md:w-[55%] relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#003d6b]/80 via-[#002952]/70 to-slate-900/90" />
        <div className="relative flex flex-col justify-center px-20 text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-xs text-white/70 font-medium mb-6 border border-white/10 w-fit">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            Employee Welfare Program
          </div>
          <h1 className="text-6xl font-black leading-[1.1] tracking-tight">
            리조트<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7dd3fc] to-[var(--color-solid-accent-default)]">예약 시스템</span>
          </h1>
          <p className="mt-6 text-lg text-white/60 max-w-md leading-relaxed">
            제휴 리조트를 특별한 가격으로 이용하세요.<br />
            간편하게 예약하고, 숙박지원금도 받으세요.
          </p>
          <div className="mt-12 flex gap-8">
            <div>
              <p className="text-4xl font-black">8</p>
              <p className="text-xs text-white/40 mt-1 tracking-wide">제휴 리조트</p>
            </div>
            <div className="w-px bg-white/15" />
            <div>
              <p className="text-4xl font-black">10<span className="text-2xl">만</span></p>
              <p className="text-xs text-white/40 mt-1 tracking-wide">1박 지원금</p>
            </div>
            <div className="w-px bg-white/15" />
            <div>
              <p className="text-4xl font-black">2<span className="text-2xl">박</span></p>
              <p className="text-xs text-white/40 mt-1 tracking-wide">기본 일정</p>
            </div>
          </div>

          {/* 하단 리조트 미니 카드 */}
          <div className="mt-16 flex gap-3">
            {["소노캄 거제", "롯데리조트 속초", "쏠비치 양양"].map((name) => (
              <div key={name} className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10">
                <p className="text-xs text-white/80 font-medium">{name}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 오른쪽: 로그인 폼 */}
      <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-[var(--color-background-secondary)] to-white px-6 relative">
        <div className="w-full max-w-[420px]">
          {/* 모바일 타이틀 */}
          <div className="md:hidden text-center mb-10">
            <h1 className="text-4xl font-black text-[var(--color-text-primary)] tracking-tight">리조트 예약 시스템</h1>
            <p className="text-[var(--color-text-tertiary)] text-sm mt-2">Employee Welfare Program</p>
          </div>

          <div className="bg-white rounded-3xl p-10" style={{ boxShadow: "0 20px 60px -15px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.03)" }}>
            <h2 className="text-3xl font-black text-[var(--color-text-primary)] mb-1 tracking-tight">로그인</h2>
            <p className="text-sm text-[var(--color-text-tertiary)] mb-8">사내 이메일로 로그인하세요</p>

            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-5">
                <TextField value={email} onChange={(e) => setEmail(e.target.value)}>
                  <TextField.Label required>이메일</TextField.Label>
                  <TextField.Input type="email" placeholder="name@company.com" />
                </TextField>
              </div>

              <div className="mb-8">
                <TextField value={password} onChange={(e) => setPassword(e.target.value)}>
                  <TextField.Label required>비밀번호</TextField.Label>
                  <TextField.Input type="password" placeholder="••••••••" />
                </TextField>
              </div>

              <Button
                type="submit"
                color="primary"
                variant="contained"
                size="large"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? "로그인 중..." : "로그인"}
              </Button>
            </form>
          </div>

          <p className="text-center text-xs text-[var(--color-text-tertiary)] mt-6">Resort Reservation System v1.0</p>
        </div>

        {/* 포스트잇: 테스트 계정 */}
        <div className="absolute top-8 right-8 w-60">
          <div className="bg-amber-50 rounded-xl p-5 transform rotate-1 border border-amber-200/60" style={{ boxShadow: "0 8px 30px -10px rgba(217,168,60,0.3)" }}>
            <div className="w-10 h-1 bg-amber-300/50 rounded-full mx-auto mb-4" />
            <p className="text-[11px] font-bold text-amber-700 mb-3 tracking-wide">TEST ACCOUNTS</p>
            <div className="space-y-3">
              <div className="cursor-pointer hover:bg-amber-100/60 rounded-lg p-2.5 transition-all" onClick={() => fillAccount("admin@ex-em.com", "admin1234")}>
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-0.5">Admin</p>
                <p className="text-xs text-amber-900 font-mono leading-relaxed">admin@ex-em.com</p>
                <p className="text-xs text-amber-900 font-mono">admin1234</p>
              </div>
              <div className="border-t border-amber-200/50" />
              <div className="cursor-pointer hover:bg-amber-100/60 rounded-lg p-2.5 transition-all" onClick={() => fillAccount("js@ex-em.com", "user1234")}>
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-0.5">Employee</p>
                <p className="text-xs text-amber-900 font-mono leading-relaxed">js@ex-em.com</p>
                <p className="text-xs text-amber-900 font-mono">user1234</p>
              </div>
            </div>
            <p className="text-[10px] text-amber-500 mt-4 text-center font-medium">Click to auto-fill</p>
          </div>
        </div>
      </div>
    </div>
  );
}
