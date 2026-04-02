import { useState, useEffect } from "react";
import api from "../../api/client";
import type { RoomAllocation, LotteryResult } from "../../api/types";
import * as s from "./styles";

export default function LotteryPage() {
  const [allocations, setAllocations] = useState<RoomAllocation[]>([]);
  const [results, setResults] = useState<LotteryResult[]>([]);
  const [running, setRunning] = useState<string | null>(null);

  const loadAllocations = () =>
    api.get("/allocations?month=" + new Date().toISOString().slice(0, 7))
      .then((r) => setAllocations(r.data.filter((a: RoomAllocation) => a.status === "AVAILABLE")));
  const loadResults = () =>
    api.get("/admin/lottery/results").then((r) => setResults(r.data));

  useEffect(() => { loadAllocations(); loadResults(); }, []);

  const runLottery = async (allocationId: string) => {
    setRunning(allocationId);
    try {
      await api.post("/admin/lottery/run", { allocationId });
      loadAllocations();
      loadResults();
    } finally { setRunning(null); }
  };

  const confirm = async (lotteryResultId: string) => {
    await api.post("/admin/lottery/confirm", { lotteryResultId });
    loadResults();
  };

  return (
    <div>
      <h1 style={s.heading}>추첨 관리</h1>

      <div style={s.card}>
        <h3 style={{ margin: "0 0 12px" }}>배정 가능 객실</h3>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>리조트</th><th style={s.th}>체크인</th>
              <th style={s.th}>객실타입</th><th style={s.th}>액션</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((a) => (
              <tr key={a.id}>
                <td style={s.td}>{a.resort?.name ?? a.resortId}</td>
                <td style={s.td}>{a.checkInDate}</td>
                <td style={s.td}>{a.roomType}</td>
                <td style={s.td}>
                  <button style={s.btnPrimary} disabled={running === a.id} onClick={() => runLottery(a.id)}>
                    {running === a.id ? "추첨 중..." : "추첨 실행"}
                  </button>
                </td>
              </tr>
            ))}
            {allocations.length === 0 && <tr><td style={s.td} colSpan={4}>배정 가능 객실이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>

      <div style={s.card}>
        <h3 style={{ margin: "0 0 12px" }}>추첨 결과</h3>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>당첨자</th><th style={s.th}>리조트</th>
              <th style={s.th}>우선순위 사유</th><th style={s.th}>결정일</th><th style={s.th}>액션</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td style={s.td}>{r.winner?.name ?? r.winnerId}</td>
                <td style={s.td}>{r.allocation?.resort?.name ?? r.allocationId}</td>
                <td style={s.td}>{r.priorityReason}</td>
                <td style={s.td}>{new Date(r.decidedAt).toLocaleDateString()}</td>
                <td style={s.td}>
                  <button style={s.btnPrimary} onClick={() => confirm(r.id)}>확정 및 알림</button>
                </td>
              </tr>
            ))}
            {results.length === 0 && <tr><td style={s.td} colSpan={5}>결과가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
