import { useState, useEffect, type FormEvent } from "react";
import api from "../../api/client";
import type { RoomAllocation, Resort } from "../../api/types";

const statusBadge: Record<string, string> = {
  AVAILABLE: "bg-green-100 text-green-700",
  RESERVED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-gray-100 text-gray-500",
  COMPLETED: "bg-gray-200 text-gray-600",
};

function formatDate(d: string) {
  return d.replace(/-/g, ".");
}

function formatPrice(n: number) {
  return `₩${n.toLocaleString("ko-KR")}`;
}

export default function AllocationPage() {
  const [month, setMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [rows, setRows] = useState<RoomAllocation[]>([]);
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    resortId: "",
    checkInDate: "",
    checkOutDate: "",
    roomType: "",
    pricePerNight: "",
  });
  const [error, setError] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [sending, setSending] = useState(false);

  const load = () =>
    api.get(`/allocations?month=${month}`).then((r) => setRows(r.data));

  useEffect(() => {
    load();
  }, [month]);
  useEffect(() => {
    api.get("/resorts").then((r) => setResorts(r.data));
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    console.log("Submitting:", form);
    try {
      const res = await api.post("/admin/allocations", {
        ...form,
        pricePerNight: Number(form.pricePerNight),
      });
      console.log("Success:", res.data);
      setShowForm(false);
      setForm({
        resortId: "",
        checkInDate: "",
        checkOutDate: "",
        roomType: "",
        pricePerNight: "",
      });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "등록 실패";
      setError(msg);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">객실 배정</h1>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-blue-700"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? "취소" : "배정 추가"}
          </button>
          <button
            className="bg-emerald-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-emerald-700"
            onClick={async () => {
              const [y, m] = month.split("-");
              const res = await api.get(`/admin/announce/preview?year=${y}&month=${m}`);
              setPreviewHtml(res.data.html);
              setShowPreview(true);
            }}
          >
            공지 발송
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200"
        >
          {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                리조트
              </label>
              <select
                value={form.resortId}
                onChange={(e) =>
                  setForm({ ...form, resortId: e.target.value })
                }
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">리조트 선택</option>
                {resorts.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                객실 타입
              </label>
              <input
                placeholder="예: 디럭스 더블"
                value={form.roomType}
                onChange={(e) =>
                  setForm({ ...form, roomType: e.target.value })
                }
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                체크인
              </label>
              <input
                type="date"
                value={form.checkInDate}
                onChange={(e) =>
                  setForm({ ...form, checkInDate: e.target.value })
                }
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                체크아웃
              </label>
              <input
                type="date"
                value={form.checkOutDate}
                onChange={(e) =>
                  setForm({ ...form, checkOutDate: e.target.value })
                }
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                1박 가격
              </label>
              <input
                type="number"
                placeholder="원"
                value={form.pricePerNight}
                onChange={(e) =>
                  setForm({ ...form, pricePerNight: e.target.value })
                }
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="bg-blue-600 text-white rounded-lg px-6 py-2 text-sm font-medium transition hover:bg-blue-700"
              >
                등록
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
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
                체크아웃
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                객실타입
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                가격/박
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                상태
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-gray-100">
                <td className="px-4 py-3">{r.resort?.name ?? r.resortId}</td>
                <td className="px-4 py-3">{formatDate(r.checkInDate)}</td>
                <td className="px-4 py-3">{formatDate(r.checkOutDate)}</td>
                <td className="px-4 py-3">{r.roomType}</td>
                <td className="px-4 py-3">{formatPrice(r.pricePerNight)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge[r.status] ?? "bg-gray-100 text-gray-500"}`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-gray-400"
                >
                  데이터가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* 공지 미리보기 모달 */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-bold text-gray-800">공지 메일 미리보기</h3>
              <button onClick={() => setShowPreview(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
            <div className="flex justify-between items-center p-4 border-t bg-gray-50 rounded-b-2xl">
              <p className="text-xs text-gray-400">* 현재 테스트 모드: 본인 이메일로만 발송됩니다</p>
              <div className="flex gap-2">
                <button onClick={() => setShowPreview(false)}
                  className="border border-gray-300 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100 transition">
                  닫기
                </button>
                <button disabled={sending} onClick={async () => {
                    setSending(true);
                    try {
                      const [y, m] = month.split("-");
                      const res = await api.post("/admin/announce/send", { year: Number(y), month: Number(m) });
                      alert(`발송 완료! (${res.data.to})`);
                      setShowPreview(false);
                    } catch { alert("발송 실패"); }
                    finally { setSending(false); }
                  }}
                  className="bg-emerald-600 text-white rounded-lg px-6 py-2 text-sm font-medium transition hover:bg-emerald-700 disabled:opacity-50">
                  {sending ? "발송 중..." : "메일 발송"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
