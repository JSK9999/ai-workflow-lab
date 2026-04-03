import { useState, useEffect } from "react";
import api from "../../api/client";
import type { RoomAllocation, LotteryResult } from "../../api/types";

function formatDate(d: string) {
  return d.replace(/-/g, ".");
}

export default function LotteryPage() {
  const [allocations, setAllocations] = useState<RoomAllocation[]>([]);
  const [results, setResults] = useState<LotteryResult[]>([]);
  const [running, setRunning] = useState<string | null>(null);

  const [lotteryMonth, setLotteryMonth] = useState(
    () => new Date().toISOString().slice(0, 7),
  );

  const loadAllocations = () =>
    api
      .get(`/allocations?month=${lotteryMonth}`)
      .then((r) =>
        setAllocations(
          r.data.filter((a: RoomAllocation) => a.status === "AVAILABLE"),
        ),
      );
  const loadResults = () =>
    api.get("/admin/lottery/results").then((r) => setResults(r.data));

  useEffect(() => {
    loadAllocations();
  }, [lotteryMonth]);

  useEffect(() => {
    loadResults();
  }, []);

  const runLottery = async (allocationId: string) => {
    setRunning(allocationId);
    try {
      await api.post("/admin/lottery/run", { allocationId });
      loadAllocations();
      loadResults();
    } finally {
      setRunning(null);
    }
  };

  const [confirming, setConfirming] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const confirm = async (lotteryResultId: string) => {
    setConfirming(lotteryResultId);
    try {
      await api.post("/admin/lottery/confirm", { lotteryResultId });
      setToast("확정 완료! 당첨자에게 알림이 발송되었습니다.");
      setTimeout(() => setToast(""), 3000);
      loadResults();
    } catch (e: any) {
      alert(e.response?.data?.error || "확정에 실패했습니다.");
    } finally {
      setConfirming(null);
    }
  };

  return (
    <div>
      {toast && (
        <div className="fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50">
          {toast}
        </div>
      )}
      <h1 className="text-2xl font-bold text-gray-800 mb-6">추첨 관리</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-semibold text-gray-800">추첨 대상</h3>
            <input
              type="month"
              value={lotteryMonth}
              onChange={(e) => setLotteryMonth(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  리조트
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  체크인
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  객실타입
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  액션
                </th>
              </tr>
            </thead>
            <tbody>
              {allocations.map((a) => (
                <tr key={a.id} className="border-t border-gray-100">
                  <td className="px-4 py-3">
                    {a.resort?.name ?? a.resortId}
                  </td>
                  <td className="px-4 py-3">{formatDate(a.checkInDate)}</td>
                  <td className="px-4 py-3">{a.roomType}</td>
                  <td className="px-4 py-3">
                    <button
                      className="bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium transition hover:bg-blue-700 disabled:opacity-50"
                      disabled={running === a.id}
                      onClick={() => runLottery(a.id)}
                    >
                      {running === a.id ? "추첨 중..." : "추첨 실행"}
                    </button>
                  </td>
                </tr>
              ))}
              {allocations.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    배정 가능 객실이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800">추첨 결과</h3>
        </div>
        <div className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  당첨자
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  리조트
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  우선순위 사유
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  결정일
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  액션
                </th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="px-4 py-3">
                    {r.winner?.name ?? r.winnerId}
                  </td>
                  <td className="px-4 py-3">
                    {r.allocation?.resort?.name ?? r.allocationId}
                  </td>
                  <td className="px-4 py-3">{r.priorityReason}</td>
                  <td className="px-4 py-3">
                    {formatDate(
                      new Date(r.decidedAt).toISOString().slice(0, 10),
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      className="bg-green-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium transition hover:bg-green-700 disabled:opacity-50"
                      disabled={confirming === r.id}
                      onClick={() => confirm(r.id)}
                    >
                      {confirming === r.id ? "처리 중..." : "확정 및 알림"}
                    </button>
                  </td>
                </tr>
              ))}
              {results.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    결과가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
