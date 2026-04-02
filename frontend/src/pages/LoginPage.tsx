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

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
      <form onSubmit={handleSubmit} style={{ background: "#fff", padding: 40, borderRadius: 8, boxShadow: "0 2px 8px rgba(0,0,0,0.1)", width: 360 }}>
        <h1 style={{ margin: "0 0 24px", fontSize: 24, textAlign: "center" }}>리조트 예약 시스템</h1>
        {error && <div style={{ background: "#fff2f0", border: "1px solid #ffccc7", borderRadius: 4, padding: "8px 12px", marginBottom: 16, color: "#cf1322", fontSize: 14 }}>{error}</div>}
        <label style={{ display: "block", marginBottom: 4, fontSize: 14, fontWeight: 500 }}>이메일</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
          style={{ width: "100%", padding: "8px 12px", marginBottom: 16, border: "1px solid #d9d9d9", borderRadius: 4, fontSize: 14, boxSizing: "border-box" }} />
        <label style={{ display: "block", marginBottom: 4, fontSize: 14, fontWeight: 500 }}>비밀번호</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
          style={{ width: "100%", padding: "8px 12px", marginBottom: 24, border: "1px solid #d9d9d9", borderRadius: 4, fontSize: 14, boxSizing: "border-box" }} />
        <button type="submit" disabled={submitting}
          style={{ width: "100%", padding: "10px 0", background: "#1677ff", color: "#fff", border: "none", borderRadius: 4, fontSize: 16, cursor: submitting ? "not-allowed" : "pointer", opacity: submitting ? 0.6 : 1 }}>
          {submitting ? "로그인 중..." : "로그인"}
        </button>
      </form>
    </div>
  );
}
