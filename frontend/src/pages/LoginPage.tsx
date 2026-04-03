import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
    <div className="relative flex min-h-screen">
      {/* 왼쪽: 배경 이미지 */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/80 to-indigo-900/80" />
        <div className="relative flex flex-col justify-center px-16 text-white">
          <p className="text-sm font-medium tracking-widest uppercase text-white/60 mb-4">Employee Welfare</p>
          <h1 className="text-5xl font-black leading-tight tracking-tight">
            리조트<br />예약 시스템
          </h1>
          <p className="mt-4 text-lg text-white/70 max-w-sm leading-relaxed">
            제휴 리조트를 특별한 가격으로 이용하세요. 간편하게 예약하고, 숙박지원금도 받으세요.
          </p>
          <div className="mt-10 flex gap-6">
            <div className="text-center">
              <p className="text-3xl font-black">8</p>
              <p className="text-xs text-white/50 mt-1">제휴 리조트</p>
            </div>
            <div className="w-px bg-white/20" />
            <div className="text-center">
              <p className="text-3xl font-black">10만</p>
              <p className="text-xs text-white/50 mt-1">1박 지원금</p>
            </div>
            <div className="w-px bg-white/20" />
            <div className="text-center">
              <p className="text-3xl font-black">2박</p>
              <p className="text-xs text-white/50 mt-1">기본 일정</p>
            </div>
          </div>
        </div>
      </div>

      {/* 오른쪽: 로그인 폼 */}
      <div className="flex-1 flex items-center justify-center bg-gray-50 px-6 relative">
        <div className="w-full max-w-md">
          {/* 모바일 타이틀 */}
          <div className="lg:hidden text-center mb-8">
            <h1 className="text-3xl font-black text-gray-900">리조트 예약 시스템</h1>
            <p className="text-gray-400 text-sm mt-1">Employee Welfare</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">로그인</h2>
            <p className="text-sm text-gray-400 mb-6">사내 이메일로 로그인하세요</p>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">이메일</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@company.com"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white transition" />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">비밀번호</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white transition" />
              </div>

              <button type="submit" disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 py-3 text-base font-bold text-white transition-all hover:from-blue-700 hover:to-blue-800 active:scale-[0.98] disabled:opacity-60 shadow-md shadow-blue-200">
                {submitting ? "로그인 중..." : "로그인"}
              </button>
            </form>
          </div>
        </div>

        {/* 포스트잇: 테스트 계정 */}
        <div className="absolute top-6 right-6 w-64">
          <div className="bg-yellow-100 rounded-lg shadow-md p-4 transform rotate-2 border border-yellow-200">
            <div className="w-12 h-1.5 bg-yellow-300/60 rounded-full mx-auto -mt-1 mb-3" />
            <p className="text-xs font-bold text-yellow-800 mb-3">테스트 계정 안내</p>
            <div className="space-y-2.5">
              <div className="cursor-pointer hover:bg-yellow-200/50 rounded-lg p-2 transition" onClick={() => fillAccount("admin@ex-em.com", "admin1234")}>
                <p className="text-[10px] font-bold text-yellow-700 uppercase tracking-wide">관리자</p>
                <p className="text-xs text-yellow-900 font-mono">admin@ex-em.com</p>
                <p className="text-xs text-yellow-900 font-mono">admin1234</p>
              </div>
              <div className="border-t border-yellow-200" />
              <div className="cursor-pointer hover:bg-yellow-200/50 rounded-lg p-2 transition" onClick={() => fillAccount("js@ex-em.com", "user1234")}>
                <p className="text-[10px] font-bold text-yellow-700 uppercase tracking-wide">직원</p>
                <p className="text-xs text-yellow-900 font-mono">js@ex-em.com</p>
                <p className="text-xs text-yellow-900 font-mono">user1234</p>
              </div>
            </div>
            <p className="text-[10px] text-yellow-600 mt-3 text-center">클릭하면 자동 입력</p>
          </div>
        </div>
      </div>
    </div>
  );
}
