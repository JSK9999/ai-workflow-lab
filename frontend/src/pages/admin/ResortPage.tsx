import { useState, useEffect, type FormEvent } from "react";
import { Button, TextField, toast } from "@exem-ui/react";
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
    try {
      await api.delete(`/admin/resorts/${id}`);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "삭제 실패");
    }
  };

  const f = (key: string, val: string) => setForm({ ...form, [key]: val });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#222222]">리조트 관리</h1>
        <Button
          color="primary"
          variant="contained"
          size="small"
          onClick={() => { showForm ? resetForm() : setShowForm(true); }}
        >
          {showForm ? "취소" : "리조트 추가"}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-[#e5e5e5]">
          <h3 className="font-bold text-[#363636] mb-4">{editId ? "리조트 수정" : "리조트 추가"}</h3>
          {error && <p className="text-[#fb2c36] text-sm mb-3">{error}</p>}
          <div className="grid grid-cols-2 gap-4">
            <TextField
              value={form.name}
              onChange={(e) => f("name", e.target.value)}
              required
            >
              <TextField.Label required>리조트명</TextField.Label>
              <TextField.Input />
            </TextField>
            <TextField
              value={form.location}
              onChange={(e) => f("location", e.target.value)}
            >
              <TextField.Label>위치</TextField.Label>
              <TextField.Input placeholder="예: 강원 속초시" />
            </TextField>
            <div className="col-span-2">
              <TextField
                value={form.description}
                onChange={(e) => f("description", e.target.value)}
              >
                <TextField.Label>설명</TextField.Label>
                <TextField.Input />
              </TextField>
            </div>
            <TextField
              value={form.locationUrl}
              onChange={(e) => f("locationUrl", e.target.value)}
            >
              <TextField.Label>지도 URL</TextField.Label>
              <TextField.Input placeholder="https://maps.google.com/..." />
            </TextField>
            <TextField
              value={form.attractions}
              onChange={(e) => f("attractions", e.target.value)}
            >
              <TextField.Label>주변 명소</TextField.Label>
              <TextField.Input placeholder="예: 속초 해수욕장, 설악산" />
            </TextField>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <ImageUploader images={resortImages} onChange={setResortImages} label="리조트 대표 이미지" max={1} />
            <ImageUploader images={attractionImages} onChange={setAttractionImages} label="명소 이미지" max={5} />
          </div>

          <Button
            type="submit"
            color="primary"
            variant="contained"
            size="small"
            className="mt-4"
          >
            {editId ? "수정" : "등록"}
          </Button>
        </form>
      )}

      {/* 리조트 카드 목록 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {resorts.map((r) => (
          <div key={r.id} className="bg-white rounded-xl shadow-sm border border-[#e5e5e5] overflow-hidden flex h-40">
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
                  <h3 className="font-bold text-[#222222] truncate">{r.name}</h3>
                  {r.location && <p className="text-xs text-[#888888]">{r.location}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    color="primary"
                    variant="invisible"
                    size="xsmall"
                    onClick={() => startEdit(r)}
                  >
                    수정
                  </Button>
                  <Button
                    color="critical"
                    variant="invisible"
                    size="xsmall"
                    onClick={() => handleDelete(r.id)}
                  >
                    삭제
                  </Button>
                </div>
              </div>
              {r.description && <p className="text-xs text-[#888888] mt-1 line-clamp-1">{r.description}</p>}
              {r.attractions && <p className="text-xs text-sky-600 mt-1.5">📍 {r.attractions}</p>}
              {r.attractionImage && (
                <div className="flex gap-1 mt-auto pt-2">
                  {r.attractionImage.split(",").slice(0, 4).map((url, i) => url.trim() && (
                    <img key={i} src={url.trim()} alt="" className="w-10 h-10 object-cover rounded" />
                  ))}
                  {r.attractionImage.split(",").length > 4 && (
                    <span className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-xs text-[#888888]">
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
