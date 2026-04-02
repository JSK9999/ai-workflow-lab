import { useState, useEffect } from "react";
import api from "../../api/client";
import type { Settlement } from "../../api/types";
import * as s from "./styles";

interface Summary { totalAmount: number; employeeCount: number }

export default function SettlementPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [rows, setRows] = useState<Settlement[]>([]);
  const [summary, setSummary] = useState<Summary>({ totalAmount: 0, employeeCount: 0 });
  const [sending, setSending] = useState(false);

  const load = () =>
    api.get(`/admin/settlements?year=${year}&month=${month}`).then((r) => {
      setRows(r.data.settlements ?? []);
      setSummary(r.data.summary ?? { totalAmount: 0, employeeCount: 0 });
    });

  useEffect(() => { load(); }, [year, month]);

  const confirmAll = async () => {
    const ids = rows.map((r) => r.usageId);
    if (ids.length === 0) return;
    await api.post("/admin/settlements/confirm", { usageIds: ids });
    load();
  };

  const sendToFinance = async () => {
    setSending(true);
    try {
      await api.post("/admin/settlements/send-to-finance", { year, month });
      alert("재무팀에 전송되었습니다.");
    } finally { setSending(false); }
  };

  return (
    <div>
      <h1 style={s.heading}>정산 관리</h1>
      <div style={{ ...s.formRow, marginBottom: 20 }}>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={s.select}>
          {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
            <option key={y} value={y}>{y}년</option>
          ))}
        </select>
        <select value={month} onChange={(e) => setMonth(Number(e.target.value))} style={s.select}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>{m}월</option>
          ))}
        </select>
        <button style={s.btnPrimary} onClick={confirmAll}>정산 확정</button>
        <button style={s.btnSecondary} onClick={sendToFinance} disabled={sending}>
          {sending ? "전송 중..." : "재무팀 전송"}
        </button>
      </div>
      <div style={s.card}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>임직원</th><th style={s.th}>부서</th><th style={s.th}>리조트</th>
              <th style={s.th}>체크인</th><th style={s.th}>체크아웃</th>
              <th style={s.th}>박수</th><th style={s.th}>지원금</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.usageId}>
                <td style={s.td}>{r.employeeName} ({r.employeeNumber})</td>
                <td style={s.td}>{r.department}</td>
                <td style={s.td}>{r.resortName}</td>
                <td style={s.td}>{r.checkInDate}</td><td style={s.td}>{r.checkOutDate}</td>
                <td style={s.td}>{r.nights}</td>
                <td style={s.td}>{r.subsidyAmount.toLocaleString()}원</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td style={s.td} colSpan={7}>데이터가 없습니다.</td></tr>}
          </tbody>
          <tfoot>
            <tr style={{ fontWeight: 600, background: "#fafafa" }}>
              <td style={s.td} colSpan={5}>합계</td>
              <td style={s.td}>{summary.employeeCount}명</td>
              <td style={s.td}>{summary.totalAmount.toLocaleString()}원</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
