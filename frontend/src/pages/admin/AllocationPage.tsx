import { useState, useEffect, type FormEvent } from "react";
import api from "../../api/client";
import type { RoomAllocation, Resort } from "../../api/types";
import * as s from "./styles";

const statusColor: Record<string, string> = {
  AVAILABLE: "#52c41a", RESERVED: "#1677ff", CANCELLED: "#d9d9d9", COMPLETED: "#8c8c8c",
};

export default function AllocationPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState<RoomAllocation[]>([]);
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ resortId: "", checkInDate: "", checkOutDate: "", roomType: "", pricePerNight: "" });

  const load = () => api.get(`/allocations?month=${month}`).then((r) => setRows(r.data));

  useEffect(() => { load(); }, [month]);
  useEffect(() => { api.get("/resorts").then((r) => setResorts(r.data)); }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    await api.post("/admin/allocations", { ...form, pricePerNight: Number(form.pricePerNight) });
    setShowForm(false);
    setForm({ resortId: "", checkInDate: "", checkOutDate: "", roomType: "", pricePerNight: "" });
    load();
  };

  return (
    <div>
      <h1 style={s.heading}>객실 배정</h1>
      <div style={{ ...s.formRow, marginBottom: 20 }}>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={s.input} />
        <button style={s.btnPrimary} onClick={() => setShowForm(!showForm)}>
          {showForm ? "취소" : "배정 추가"}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleAdd} style={{ ...s.card, display: "flex", flexWrap: "wrap", gap: 12 }}>
          <select value={form.resortId} onChange={(e) => setForm({ ...form, resortId: e.target.value })} required style={s.select}>
            <option value="">리조트 선택</option>
            {resorts.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <input type="date" placeholder="체크인" value={form.checkInDate} onChange={(e) => setForm({ ...form, checkInDate: e.target.value })} required style={s.input} />
          <input type="date" placeholder="체크아웃" value={form.checkOutDate} onChange={(e) => setForm({ ...form, checkOutDate: e.target.value })} required style={s.input} />
          <input placeholder="객실 타입" value={form.roomType} onChange={(e) => setForm({ ...form, roomType: e.target.value })} required style={s.input} />
          <input type="number" placeholder="1박 가격" value={form.pricePerNight} onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })} required style={s.input} />
          <button type="submit" style={s.btnPrimary}>등록</button>
        </form>
      )}
      <div style={s.card}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>리조트</th><th style={s.th}>체크인</th><th style={s.th}>체크아웃</th>
              <th style={s.th}>객실타입</th><th style={s.th}>가격/박</th><th style={s.th}>상태</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={s.td}>{r.resort?.name ?? r.resortId}</td>
                <td style={s.td}>{r.checkInDate}</td><td style={s.td}>{r.checkOutDate}</td>
                <td style={s.td}>{r.roomType}</td>
                <td style={s.td}>{r.pricePerNight.toLocaleString()}원</td>
                <td style={s.td}><span style={s.badge(statusColor[r.status] ?? "#999")}>{r.status}</span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td style={s.td} colSpan={6}>데이터가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
