import { useState, useEffect } from "react";
import { Button, Tag } from "@exem-ui/react";
import api from "../api/client";
import type { Reservation } from "../api/types";

const statusLabel: Record<string, string> = {
  PENDING: "대기중",
  WON: "당첨",
  LOST: "미당첨",
  CANCELLED: "취소됨",
};

const statusTagColor: Record<string, "amber" | "green" | "mono" | "red"> = {
  PENDING: "amber",
  WON: "green",
  LOST: "mono",
  CANCELLED: "red",
};

const statusTagType: Record<string, "fill" | "line"> = {
  PENDING: "fill",
  WON: "fill",
  LOST: "line",
  CANCELLED: "line",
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
        <p className="text-[#888888]">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">내 예약 현황</h2>

      {reservations.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-[#e5e5e5] p-10 text-center">
          <p className="text-[#888888] text-lg">예약 내역이 없습니다.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-[#fbfbfb] text-left text-sm font-medium text-[#888888]">
                <th className="px-4 py-3">리조트</th>
                <th className="px-4 py-3">날짜</th>
                <th className="px-4 py-3">객실</th>
                <th className="px-4 py-3">상태</th>
                <th className="px-4 py-3">신청일</th>
                <th className="px-4 py-3">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e5]">
              {reservations.map((r) => (
                <tr key={r.id} className="text-sm">
                  <td className="px-4 py-3">
                    {r.allocation?.resort?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[#888888]">
                    {r.allocation
                      ? `${fmtDate(r.allocation.checkInDate)} ~ ${fmtDate(r.allocation.checkOutDate)}`
                      : "-"}
                  </td>
                  <td className="px-4 py-3">
                    {r.allocation?.roomType ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    <Tag
                      color={statusTagColor[r.status] ?? "mono"}
                      type={statusTagType[r.status] ?? "fill"}
                    >
                      {statusLabel[r.status] ?? r.status}
                    </Tag>
                  </td>
                  <td className="px-4 py-3 text-[#888888]">
                    {fmtDate(r.appliedAt)}
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "PENDING" && (
                      <Button
                        color="critical"
                        variant="invisible"
                        size="small"
                        onClick={() => handleCancel(r.id)}
                      >
                        취소
                      </Button>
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
