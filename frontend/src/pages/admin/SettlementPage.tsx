import { useState, useEffect } from "react";
import api from "../../api/client";
import type { Settlement } from "../../api/types";

interface Summary { totalAmount: number; employeeCount: number; }

function formatDate(d: string) { return d.replace(/-/g, "."); }
function formatPrice(n: number) { return `₩${n.toLocaleString("ko-KR")}`; }

export default function SettlementPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [tab, setTab] = useState<"pending" | "confirmed">("pending");
  const [rows, setRows] = useState<Settlement[]>([]);
  const [summary, setSummary] = useState<Summary>({ totalAmount: 0, employeeCount: 0 });
  const [sending, setSending] = useState(false);

  const load = () => {
    const url = tab === "pending"
      ? `/admin/settlements?year=${year}&month=${month}`
      : `/admin/settlements/confirmed?year=${year}&month=${month}`;
    api.get(url).then((r) => {
      setRows(r.data.settlements ?? []);
      setSummary(r.data.summary ?? { totalAmount: 0, employeeCount: 0 });
    });
  };

  useEffect(() => { load(); }, [year, month, tab]);

  const confirmAll = async () => {
    const ids = rows.map((r) => r.usageId);
    if (ids.length === 0) { alert("확정할 내역이 없습니다."); return; }
    if (!window.confirm(`${ids.length}건을 정산 확정하시겠습니까?`)) return;
    await api.post("/admin/settlements/confirm", { usageIds: ids });
    load();
  };

  const sendToFinance = async () => {
    if (rows.length === 0) { alert("전송할 정산 내역이 없습니다."); return; }
    const msg = `[정산 내역 - ${year}년 ${month}월]\n\n` +
      `대상: ${summary.employeeCount}명\n` +
      `합계: ${formatPrice(summary.totalAmount)}\n\n` +
      rows.map((r) => `- ${r.employeeName} (${r.department}) | ${r.resortName} | ${r.nights}박 | ${formatPrice(r.subsidyAmount)}`).join("\n") +
      `\n\n재무팀에 전송하시겠습니까?`;
    if (!window.confirm(msg)) return;
    setSending(true);
    try {
      await api.post("/admin/settlements/send-to-finance", { year, month });
      alert("재무팀에 전송되었습니다.");
    } catch {
      alert("전송 실패 (FINANCE_EMAIL 미설정). 추후 설정 후 다시 시도해주세요.");
    } finally { setSending(false); }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">정산 관리</h1>
        <div className="flex items-center gap-3">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{m}월</option>
            ))}
          </select>
          {tab === "pending" && (
            <>
              <button className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-blue-700" onClick={confirmAll}>
                정산 확정
              </button>
              <button className="bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-green-700 disabled:opacity-50"
                onClick={sendToFinance} disabled={sending}>
                {sending ? "전송 중..." : "재무팀 전송"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 탭 */}
      <div className="flex gap-1 mb-4">
        <button onClick={() => setTab("pending")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === "pending" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
          미확정
        </button>
        <button onClick={() => setTab("confirmed")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === "confirmed" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
          확정 완료
        </button>
      </div>

      <div className="bg-blue-50 rounded-xl p-4 mb-6 flex items-center justify-between">
        <div className="text-sm text-blue-800">
          <span className="font-medium">{tab === "pending" ? "정산 대상" : "확정 완료"}:</span> {summary.employeeCount}명
        </div>
        <div className="text-lg font-bold text-blue-900">합계: {formatPrice(summary.totalAmount)}</div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">임직원</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">부서</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">리조트</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">체크인</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">체크아웃</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">박수</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">지원금</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.usageId} className="border-t border-gray-100">
                <td className="px-4 py-3">{r.employeeName} <span className="text-gray-400">({r.employeeNumber})</span></td>
                <td className="px-4 py-3">{r.department}</td>
                <td className="px-4 py-3">{r.resortName}</td>
                <td className="px-4 py-3">{formatDate(r.checkInDate)}</td>
                <td className="px-4 py-3">{formatDate(r.checkOutDate)}</td>
                <td className="px-4 py-3">{r.nights}박</td>
                <td className="px-4 py-3 font-medium">{formatPrice(r.subsidyAmount)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">데이터가 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
