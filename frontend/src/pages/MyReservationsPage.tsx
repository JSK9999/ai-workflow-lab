import { useState, useEffect } from "react";
import api from "../api/client";
import type { Reservation } from "../api/types";

const badgeColor: Record<string, string> = { PENDING: "#faad14", WON: "#52c41a", LOST: "#8c8c8c", CANCELLED: "#ff4d4f" };
const badgeLabel: Record<string, string> = { PENDING: "대기중", WON: "당첨", LOST: "미당첨", CANCELLED: "취소됨" };

function fmt(d: string) { return d.slice(0, 10); }

export default function MyReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    api.get("/reservations/my").then((r) => setReservations(r.data)).catch(() => setReservations([])).finally(() => setLoading(false));
  };

  useEffect(fetchData, []);

  const handleCancel = async (id: string) => {
    if (!confirm("예약을 취소하시겠습니까?")) return;
    try {
      await api.delete(`/reservations/${id}`);
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.message || "취소에 실패했습니다.");
    }
  };

  if (loading) return <p>로딩 중...</p>;

  return (
    <div>
      <h2 style={{ marginTop: 0, marginBottom: 20 }}>내 예약</h2>
      {reservations.length === 0 ? <p>예약 내역이 없습니다.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: 8, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
            <thead>
              <tr style={{ background: "#fafafa", textAlign: "left" }}>
                <th style={th}>리조트</th><th style={th}>체크인</th><th style={th}>체크아웃</th><th style={th}>객실</th><th style={th}>상태</th><th style={th}>신청일</th><th style={th}></th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid #f0f0f0" }}>
                  <td style={td}>{r.allocation?.resort?.name ?? "-"}</td>
                  <td style={td}>{r.allocation ? fmt(r.allocation.checkInDate) : "-"}</td>
                  <td style={td}>{r.allocation ? fmt(r.allocation.checkOutDate) : "-"}</td>
                  <td style={td}>{r.allocation?.roomType ?? "-"}</td>
                  <td style={td}>
                    <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 10, background: badgeColor[r.status] ?? "#ccc", color: "#fff" }}>
                      {badgeLabel[r.status] ?? r.status}
                    </span>
                  </td>
                  <td style={td}>{fmt(r.appliedAt)}</td>
                  <td style={td}>
                    {r.status === "PENDING" && (
                      <button onClick={() => handleCancel(r.id)}
                        style={{ background: "none", border: "1px solid #ff4d4f", color: "#ff4d4f", borderRadius: 4, padding: "4px 12px", cursor: "pointer", fontSize: 13 }}>
                        취소
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const th: React.CSSProperties = { padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#555" };
const td: React.CSSProperties = { padding: "12px 16px", fontSize: 14 };
