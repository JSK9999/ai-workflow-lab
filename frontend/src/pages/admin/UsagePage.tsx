import { useState, useEffect } from "react";
import api from "../../api/client";

interface UsageItem {
  lotteryResultId: string;
  allocationId: string;
  winner: { id: string; name: string; email: string; department: string; employeeNumber: string };
  resort: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  usageId: string | null;
  actuallyUsed: boolean;
}

function fmtDate(d: string) {
  return d.slice(0, 10).replace(/-/g, ".");
}

export default function UsagePage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [items, setItems] = useState<UsageItem[]>([]);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = () => api.get(`/admin/usage?month=${month}`).then((r) => setItems(r.data));

  useEffect(() => { load(); }, [month]);

  const toggle = async (item: UsageItem) => {
    const key = `${item.winner.id}-${item.allocationId}`;
    setToggling(key);
    try {
      await api.post("/admin/usage/toggle", {
        employeeId: item.winner.id,
        allocationId: item.allocationId,
        actuallyUsed: !item.actuallyUsed,
      });
      load();
    } catch (e: any) {
      alert(e.response?.data?.error || "처리 실패");
    } finally {
      setToggling(null);
    }
  };

  const usedCount = items.filter((i) => i.actuallyUsed).length;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">이용 확인</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-blue-50 rounded-xl p-4 mb-6 flex gap-6 text-sm">
        <span>당첨자: <strong>{items.length}명</strong></span>
        <span>이용 확인: <strong className="text-green-600">{usedCount}명</strong></span>
        <span>미확인: <strong className="text-gray-500">{items.length - usedCount}명</strong></span>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">이름</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">부서</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">리조트</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">날짜</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">박수</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">이용 여부</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const key = `${item.winner.id}-${item.allocationId}`;
              return (
                <tr key={key} className="border-t border-gray-100">
                  <td className="px-4 py-3">{item.winner.name}</td>
                  <td className="px-4 py-3 text-gray-500">{item.winner.department}</td>
                  <td className="px-4 py-3">{item.resort}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtDate(item.checkInDate)} ~ {fmtDate(item.checkOutDate)}</td>
                  <td className="px-4 py-3">{item.nights}박</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggle(item)}
                      disabled={toggling === key}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                        item.actuallyUsed
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      }`}
                    >
                      {item.actuallyUsed ? "이용 완료" : "미이용"}
                    </button>
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  해당 월 당첨자가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
