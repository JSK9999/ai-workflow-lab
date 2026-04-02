import { useState, useEffect } from "react";
import api from "../api/client";
import type { RoomAllocation } from "../api/types";

const statusColor: Record<string, string> = { AVAILABLE: "#52c41a", RESERVED: "#1677ff", CANCELLED: "#ff4d4f", COMPLETED: "#8c8c8c" };

function fmt(d: string) { return d.slice(0, 10); }

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [allocations, setAllocations] = useState<RoomAllocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [applyId, setApplyId] = useState<string | null>(null);
  const [secondChoice, setSecondChoice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const monthStr = `${year}-${String(month).padStart(2, "0")}`;

  useEffect(() => {
    setLoading(true);
    api.get(`/allocations?month=${monthStr}`).then((r) => setAllocations(r.data)).catch(() => setAllocations([])).finally(() => setLoading(false));
  }, [monthStr]);

  const prev = () => { if (month === 1) { setYear(year - 1); setMonth(12); } else setMonth(month - 1); };
  const next = () => { if (month === 12) { setYear(year + 1); setMonth(1); } else setMonth(month + 1); };

  const availableOthers = (exclude: string) => allocations.filter((a) => a.status === "AVAILABLE" && a.id !== exclude);

  const handleApply = async (allocationId: string) => {
    setSubmitting(true);
    try {
      await api.post("/reservations", { allocationId, ...(secondChoice ? { secondChoiceId: secondChoice } : {}) });
      setApplyId(null);
      setSecondChoice("");
      const r = await api.get(`/allocations?month=${monthStr}`);
      setAllocations(r.data);
    } catch (e: any) {
      alert(e.response?.data?.message || "예약 신청에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <button onClick={prev} style={arrowBtn}>&lt;</button>
        <h2 style={{ margin: 0, minWidth: 120, textAlign: "center" }}>{monthStr}</h2>
        <button onClick={next} style={arrowBtn}>&gt;</button>
      </div>
      {loading ? <p>로딩 중...</p> : allocations.length === 0 ? <p>해당 월에 배정된 객실이 없습니다.</p> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {allocations.map((a) => (
            <div key={a.id} style={{ background: "#fff", borderRadius: 8, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <strong>{a.resort?.name ?? "리조트"}</strong>
                <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 10, background: statusColor[a.status] ?? "#ccc", color: "#fff" }}>{a.status}</span>
              </div>
              <div style={{ fontSize: 14, color: "#555", lineHeight: 1.8 }}>
                <div>{fmt(a.checkInDate)} ~ {fmt(a.checkOutDate)}</div>
                <div>객실: {a.roomType}</div>
                <div>가격: {a.pricePerNight.toLocaleString()}원/박</div>
              </div>
              {a.status === "AVAILABLE" && applyId !== a.id && (
                <button onClick={() => setApplyId(a.id)} style={{ ...primaryBtn, marginTop: 12, width: "100%" }}>예약 신청</button>
              )}
              {applyId === a.id && (
                <div style={{ marginTop: 12, padding: 12, background: "#f5f5f5", borderRadius: 6 }}>
                  <label style={{ fontSize: 13, display: "block", marginBottom: 4 }}>2순위 선택 (선택사항)</label>
                  <select value={secondChoice} onChange={(e) => setSecondChoice(e.target.value)}
                    style={{ width: "100%", padding: 6, marginBottom: 8, borderRadius: 4, border: "1px solid #d9d9d9" }}>
                    <option value="">없음</option>
                    {availableOthers(a.id).map((o) => <option key={o.id} value={o.id}>{o.resort?.name} {fmt(o.checkInDate)}</option>)}
                  </select>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => handleApply(a.id)} disabled={submitting} style={{ ...primaryBtn, flex: 1 }}>{submitting ? "신청 중..." : "확인"}</button>
                    <button onClick={() => { setApplyId(null); setSecondChoice(""); }} style={{ ...cancelBtn, flex: 1 }}>취소</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const arrowBtn: React.CSSProperties = { background: "#fff", border: "1px solid #d9d9d9", borderRadius: 4, padding: "4px 12px", cursor: "pointer", fontSize: 18 };
const primaryBtn: React.CSSProperties = { background: "#1677ff", color: "#fff", border: "none", borderRadius: 4, padding: "8px 0", cursor: "pointer", fontSize: 14 };
const cancelBtn: React.CSSProperties = { background: "#fff", color: "#333", border: "1px solid #d9d9d9", borderRadius: 4, padding: "8px 0", cursor: "pointer", fontSize: 14 };
