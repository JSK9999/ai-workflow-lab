import { useState, useEffect } from "react";
import api from "../api/client";
import type { Reservation } from "../api/types";

const statusBadge: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  WON: "bg-green-100 text-green-700",
  LOST: "bg-gray-100 text-gray-500",
  CANCELLED: "bg-red-100 text-red-700",
};

const statusLabel: Record<string, string> = {
  PENDING: "대기중",
  WON: "당첨",
  LOST: "미당첨",
  CANCELLED: "취소됨",
};

function fmtDate(d: string) {
  return d.slice(0, 10).replace(/-/g, ".");
}

export default function MyReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    api
      .get("/reservations/my")
      .then((r) => setReservations(r.data))
      .catch(() => setReservations([]))
      .finally(() => setLoading(false));
  };

  useEffect(fetchData, []);

  const handleCancel = async (id: string) => {
    if (!window.confirm("예약을 취소하시겠습니까?")) return;
    try {
      await api.delete(`/reservations/${id}`);
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.message || "취소에 실패했습니다.");
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">내 예약 현황</h2>

      {reservations.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-10 text-center">
          <p className="text-gray-400 text-lg">예약 내역이 없습니다.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left text-sm font-medium text-gray-500">
                <th className="px-4 py-3">리조트</th>
                <th className="px-4 py-3">날짜</th>
                <th className="px-4 py-3">객실</th>
                <th className="px-4 py-3">상태</th>
                <th className="px-4 py-3">신청일</th>
                <th className="px-4 py-3">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reservations.map((r) => (
                <tr key={r.id} className="text-sm">
                  <td className="px-4 py-3">
                    {r.allocation?.resort?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.allocation
                      ? `${fmtDate(r.allocation.checkInDate)} ~ ${fmtDate(r.allocation.checkOutDate)}`
                      : "-"}
                  </td>
                  <td className="px-4 py-3">
                    {r.allocation?.roomType ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${statusBadge[r.status] ?? "bg-gray-100 text-gray-500"}`}
                    >
                      {statusLabel[r.status] ?? r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {fmtDate(r.appliedAt)}
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "PENDING" && (
                      <button
                        onClick={() => handleCancel(r.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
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
