import { useState, useEffect, type FormEvent } from "react";
import { Button, Tag, TextField, toast } from "@exem-ui/react";
import api from "../../api/client";
import type { RoomAllocation, Resort } from "../../api/types";

const statusTag: Record<string, { color: "green" | "blue" | "mono"; label: string }> = {
  AVAILABLE: { color: "green", label: "AVAILABLE" },
  RESERVED: { color: "blue", label: "RESERVED" },
  CANCELLED: { color: "mono", label: "CANCELLED" },
  COMPLETED: { color: "mono", label: "COMPLETED" },
};

function formatDate(d: string) {
  return d.replace(/-/g, ".");
}

function formatPrice(n: number) {
  return `\u20A9${n.toLocaleString("ko-KR")}`;
}

export default function AllocationPage() {
  const [month, setMonth] = useState(() => {
    const next = new Date();
    next.setMonth(next.getMonth() + 1);
    return next.toISOString().slice(0, 7);
  });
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
    try {
      await api.post("/admin/allocations", {
        ...form,
        pricePerNight: Number(form.pricePerNight),
      });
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
        <h1 className="text-2xl font-bold text-[#222222]">객실 배정</h1>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a6f4]"
          />
          <Button
            color="primary"
            variant="contained"
            size="small"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? "취소" : "배정 추가"}
          </Button>
          <Button
            color="accent"
            variant="contained"
            size="small"
            onClick={async () => {
              const [y, m] = month.split("-");
              const res = await api.get(`/admin/announce/preview?year=${y}&month=${m}`);
              setPreviewHtml(res.data.html);
              setShowPreview(true);
            }}
          >
            공지 발송
          </Button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-[#e5e5e5]"
        >
          {error && <p className="text-[#fb2c36] text-sm mb-3">{error}</p>}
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
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a6f4]"
              >
                <option value="">리조트 선택</option>
                {resorts.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <TextField
              value={form.roomType}
              onChange={(e) =>
                setForm({ ...form, roomType: e.target.value })
              }
              required
            >
              <TextField.Label required>객실 타입</TextField.Label>
              <TextField.Input placeholder="예: 디럭스 더블" />
            </TextField>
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
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a6f4]"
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
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a6f4]"
              />
            </div>
            <TextField
              value={form.pricePerNight}
              onChange={(e) =>
                setForm({ ...form, pricePerNight: e.target.value })
              }
              required
            >
              <TextField.Label required>1박 가격</TextField.Label>
              <TextField.Input type="number" placeholder="원" />
            </TextField>
            <div className="flex items-end">
              <Button
                type="submit"
                color="primary"
                variant="contained"
                size="small"
              >
                등록
              </Button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-[#e5e5e5]">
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
                체크아웃
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                객실타입
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                가격/박
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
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
                  <Tag
                    color={statusTag[r.status]?.color ?? "mono"}
                    type="fill"
                  >
                    {statusTag[r.status]?.label ?? r.status}
                  </Tag>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-[#888888]"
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
              <h3 className="font-bold text-[#222222]">공지 메일 미리보기</h3>
              <button onClick={() => setShowPreview(false)} className="text-[#888888] hover:text-[#363636] text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
            <div className="flex justify-between items-center p-4 border-t bg-[#fbfbfb] rounded-b-2xl">
              <p className="text-xs text-[#888888]">* 현재 테스트 모드: 본인 이메일로만 발송됩니다</p>
              <div className="flex gap-2">
                <Button
                  color="assistive"
                  variant="contained"
                  size="small"
                  onClick={() => setShowPreview(false)}
                >
                  닫기
                </Button>
                <Button
                  color="accent"
                  variant="contained"
                  size="small"
                  disabled={sending}
                  onClick={async () => {
                    setSending(true);
                    try {
                      const [y, m] = month.split("-");
                      const res = await api.post("/admin/announce/send", { year: Number(y), month: Number(m) });
                      toast.success(`발송 완료! (${res.data.to})`);
                      setShowPreview(false);
                    } catch {
                      toast.error("발송 실패");
                    } finally {
                      setSending(false);
                    }
                  }}
                >
                  {sending ? "발송 중..." : "메일 발송"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
