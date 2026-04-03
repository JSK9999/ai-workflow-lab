import { useState, useRef, type DragEvent } from "react";
import api from "../api/client";

interface Props {
  images: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  max?: number;
}

export default function ImageUploader({ images, onChange, label = "이미지", max = 5 }: Props) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | File[]) => {
    const arr = Array.from(files).slice(0, max - images.length);
    if (arr.length === 0) return;
    setUploading(true);
    try {
      const form = new FormData();
      arr.forEach((f) => form.append("images", f));
      const res = await api.post("/admin/upload", form);
      const newUrls: string[] = res.data.urls.map((u: string) => u);
      onChange([...images, ...newUrls]);
    } catch {
      alert("업로드 실패");
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length > 0) upload(e.dataTransfer.files);
  };

  const remove = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label} ({images.length}/{max})</label>

      {/* 드래그 영역 */}
      {images.length < max && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
            dragging ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
          }`}
        >
          {uploading ? (
            <p className="text-sm text-gray-500">업로드 중...</p>
          ) : (
            <>
              <p className="text-2xl mb-1">📷</p>
              <p className="text-sm text-gray-500">클릭 또는 드래그하여 이미지 추가</p>
              <p className="text-xs text-gray-400 mt-1">JPG, PNG, GIF, WebP (최대 10MB)</p>
            </>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => e.target.files && upload(e.target.files)} />
        </div>
      )}

      {/* 미리보기 */}
      {images.length > 0 && (
        <div className="flex gap-2 mt-3 flex-wrap">
          {images.map((url, i) => (
            <div key={i} className="relative group">
              <img src={url} alt={`img-${i}`} className="w-24 h-20 object-cover rounded-lg border" />
              <button onClick={() => remove(i)}
                className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                x
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
