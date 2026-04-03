import { useState, useEffect, type FormEvent } from "react";
import api from "../../api/client";
import type { Resort } from "../../api/types";
import ImageUploader from "../../components/ImageUploader";

const empty = { name: "", description: "", location: "", locationUrl: "", attractions: "" };

export default function ResortPage() {
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [form, setForm] = useState(empty);
  const [resortImages, setResortImages] = useState<string[]>([]);
  const [attractionImages, setAttractionImages] = useState<string[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const load = () => api.get("/admin/resorts").then((r) => setResorts(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const data = {
      ...form,
      imageUrl: resortImages[0] || "",
      attractionImage: attractionImages.join(", "),
    };
    try {
      if (editId) { await api.put(`/admin/resorts/${editId}`, data); }
      else { await api.post("/admin/resorts", data); }
      resetForm(); load();
    } catch (err: any) { setError(err.response?.data?.error || "저장 실패"); }
  };

  const resetForm = () => {
    setForm(empty); setResortImages([]); setAttractionImages([]);
    setEditId(null); setShowForm(false);
  };

  const startEdit = (r: Resort) => {
    setForm({
      name: r.name, description: r.description || "", location: r.location || "",
      locationUrl: r.locationUrl || "", attractions: r.attractions || "",
    });
    setResortImages(r.imageUrl ? [r.imageUrl] : []);
    setAttractionImages(r.attractionImage ? r.attractionImage.split(",").map(s => s.trim()).filter(Boolean) : []);
    setEditId(r.id); setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("이 리조트를 삭제하시겠습니까?")) return;
    try { await api.delete(`/admin/resorts/${id}`); load(); }
    catch (err: any) { alert(err.response?.data?.error || "삭제 실패"); }
  };

  const f = (key: string, val: string) => setForm({ ...form, [key]: val });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">리조트 관리</h1>
        <button onClick={() => { showForm ? resetForm() : setShowForm(true); }}
          className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-blue-700">
          {showForm ? "취소" : "리조트 추가"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200">
          <h3 className="font-bold text-gray-700 mb-4">{editId ? "리조트 수정" : "리조트 추가"}</h3>
          {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">리조트명 *</label>
              <input value={form.name} onChange={(e) => f("name", e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">위치</label>
              <input value={form.location} onChange={(e) => f("location", e.target.value)} placeholder="예: 강원 속초시"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
              <input value={form.description} onChange={(e) => f("description", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">지도 URL</label>
              <input value={form.locationUrl} onChange={(e) => f("locationUrl", e.target.value)} placeholder="https://maps.google.com/..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">주변 명소</label>
              <input value={form.attractions} onChange={(e) => f("attractions", e.target.value)} placeholder="예: 속초 해수욕장, 설악산"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <ImageUploader images={resortImages} onChange={setResortImages} label="리조트 대표 이미지" max={1} />
            <ImageUploader images={attractionImages} onChange={setAttractionImages} label="명소 이미지" max={5} />
          </div>

          <button type="submit"
            className="mt-4 bg-blue-600 text-white rounded-lg px-6 py-2 text-sm font-medium transition hover:bg-blue-700">
            {editId ? "수정" : "등록"}
          </button>
        </form>
      )}

      {/* 리조트 카드 목록 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {resorts.map((r) => (
          <div key={r.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex h-40">
            <div className="w-40 flex-shrink-0">
              {r.imageUrl ? (
                <img src={r.imageUrl} alt={r.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center text-3xl">🏨</div>
              )}
            </div>
            <div className="flex-1 p-4 flex flex-col min-w-0">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 truncate">{r.name}</h3>
                  {r.location && <p className="text-xs text-gray-400">{r.location}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => startEdit(r)} className="text-blue-600 hover:text-blue-800 text-xs font-medium">수정</button>
                  <button onClick={() => handleDelete(r.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">삭제</button>
                </div>
              </div>
              {r.description && <p className="text-xs text-gray-500 mt-1 line-clamp-1">{r.description}</p>}
              {r.attractions && <p className="text-xs text-sky-600 mt-1.5">📍 {r.attractions}</p>}
              {r.attractionImage && (
                <div className="flex gap-1 mt-auto pt-2">
                  {r.attractionImage.split(",").slice(0, 4).map((url, i) => url.trim() && (
                    <img key={i} src={url.trim()} alt="" className="w-10 h-10 object-cover rounded" />
                  ))}
                  {r.attractionImage.split(",").length > 4 && (
                    <span className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-400">
                      +{r.attractionImage.split(",").length - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
