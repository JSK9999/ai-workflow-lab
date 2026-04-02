import { useState, useEffect, type FormEvent } from "react";
import api from "../../api/client";
import type { Employee } from "../../api/types";
import * as s from "./styles";

const empty = { email: "", name: "", department: "", employeeNumber: "", password: "", isAdmin: false };

export default function EmployeePage() {
  const [rows, setRows] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);

  const load = () => api.get("/admin/employees").then((r) => setRows(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (editId) {
      const { email: _e, employeeNumber: _n, ...patch } = form;
      await api.put(`/admin/employees/${editId}`, patch);
    } else {
      await api.post("/admin/employees", form);
    }
    setShowForm(false); setEditId(null); setForm(empty);
    load();
  };

  const startEdit = (emp: Employee) => {
    setEditId(emp.id);
    setForm({ email: emp.email, name: emp.name, department: emp.department, employeeNumber: emp.employeeNumber, password: "", isAdmin: emp.isAdmin });
    setShowForm(true);
  };

  const toggle = async (id: string, field: "isActive" | "isAdmin", current: boolean) => {
    await api.put(`/admin/employees/${id}`, { [field]: !current });
    load();
  };

  return (
    <div>
      <h1 style={s.heading}>임직원 관리</h1>
      <div style={{ marginBottom: 16 }}>
        <button style={s.btnPrimary} onClick={() => { setShowForm(!showForm); setEditId(null); setForm(empty); }}>
          {showForm ? "취소" : "임직원 추가"}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleSubmit} style={{ ...s.card, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          {!editId && <input placeholder="이메일" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required style={s.input} />}
          <input placeholder="이름" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={s.input} />
          <input placeholder="부서" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required style={s.input} />
          {!editId && <input placeholder="사번" value={form.employeeNumber} onChange={(e) => setForm({ ...form, employeeNumber: e.target.value })} required style={s.input} />}
          <input placeholder="비밀번호" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editId} style={s.input} />
          <label style={{ fontSize: 14 }}>
            <input type="checkbox" checked={form.isAdmin} onChange={(e) => setForm({ ...form, isAdmin: e.target.checked })} /> 관리자
          </label>
          <button type="submit" style={s.btnPrimary}>{editId ? "수정" : "등록"}</button>
        </form>
      )}
      <div style={s.card}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>이름</th><th style={s.th}>이메일</th><th style={s.th}>부서</th>
              <th style={s.th}>사번</th><th style={s.th}>상태</th><th style={s.th}>액션</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((emp) => (
              <tr key={emp.id}>
                <td style={s.td}>{emp.name}</td><td style={s.td}>{emp.email}</td>
                <td style={s.td}>{emp.department}</td><td style={s.td}>{emp.employeeNumber}</td>
                <td style={s.td}>
                  {emp.isActive && <span style={s.badge("#52c41a")}>활성</span>}
                  {!emp.isActive && <span style={s.badge("#d9d9d9")}>비활성</span>}
                  {" "}{emp.isAdmin && <span style={s.badge("#1677ff")}>관리자</span>}
                </td>
                <td style={s.td}>
                  <button style={{ ...s.btnSecondary, marginRight: 4 }} onClick={() => startEdit(emp)}>수정</button>
                  <button style={s.btnSecondary} onClick={() => toggle(emp.id, "isActive", emp.isActive)}>
                    {emp.isActive ? "비활성화" : "활성화"}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td style={s.td} colSpan={6}>데이터가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
