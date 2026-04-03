import { useState, useEffect } from "react";
import { Button, toast } from "@exem-ui/react";
import api from "../../api/client";
import type { RoomAllocation, LotteryResult } from "../../api/types";

function formatDate(d: string) {
  return d.replace(/-/g, ".");
}

export default function LotteryPage() {
  const [allocations, setAllocations] = useState<RoomAllocation[]>([]);
  const [results, setResults] = useState<LotteryResult[]>([]);
  const [running, setRunning] = useState<string | null>(null);

  const [lotteryMonth, setLotteryMonth] = useState(() => {
    const next = new Date();
    next.setMonth(next.getMonth() + 1);
    return next.toISOString().slice(0, 7);
  });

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

  const confirm = async (lotteryResultId: string) => {
    setConfirming(lotteryResultId);
    try {
      await api.post("/admin/lottery/confirm", { lotteryResultId });
      toast.success("확정 완료! 당첨자에게 알림이 발송되었습니다.");
      loadResults();
    } catch (e: any) {
      toast.error(e.response?.data?.error || "확정에 실패했습니다.");
    } finally {
      setConfirming(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#222222] mb-6">추첨 관리</h1>

      <div className="bg-white rounded-xl shadow-sm border border-[#e5e5e5] mb-6">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-semibold text-[#222222]">추첨 대상</h3>
            <input
              type="month"
              value={lotteryMonth}
              onChange={(e) => setLotteryMonth(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a6f4]"
            />
          </div>
        </div>
        <div className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#fbfbfb]">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  리조트
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  체크인
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  객실타입
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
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
                    <Button
                      color="primary"
                      variant="contained"
                      size="small"
                      disabled={running === a.id}
                      onClick={() => runLottery(a.id)}
                    >
                      {running === a.id ? "추첨 중..." : "추첨 실행"}
                    </Button>
                  </td>
                </tr>
              ))}
              {allocations.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-[#888888]"
                  >
                    배정 가능 객실이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-[#e5e5e5]">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-[#222222]">추첨 결과</h3>
        </div>
        <div className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#fbfbfb]">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  당첨자
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  리조트
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  우선순위 사유
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                  결정일
                </th>
                <th className="text-left px-4 py-3 font-semibold text-[#363636]">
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
                    <Button
                      color="accent"
                      variant="contained"
                      size="small"
                      disabled={confirming === r.id}
                      onClick={() => confirm(r.id)}
                    >
                      {confirming === r.id ? "처리 중..." : "확정 및 알림"}
                    </Button>
                  </td>
                </tr>
              ))}
              {results.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[#888888]"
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
