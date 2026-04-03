import { useState, useEffect, type FormEvent } from "react";
import { Button, Tag, TextField } from "@exem-ui/react";
import api from "../../api/client";
import type { Employee } from "../../api/types";

const empty = {
  email: "",
  name: "",
  department: "",
  employeeNumber: "",
  password: "",
  isAdmin: false,
};

export default function EmployeePage() {
  const [rows, setRows] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);

  const load = () => api.get("/admin/employees").then((r) => setRows(r.data));
  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (editId) {
      const { email: _e, employeeNumber: _n, ...patch } = form;
      await api.put(`/admin/employees/${editId}`, patch);
    } else {
      await api.post("/admin/employees", form);
    }
    setShowForm(false);
    setEditId(null);
    setForm(empty);
    load();
  };

  const startEdit = (emp: Employee) => {
    setEditId(emp.id);
    setForm({
      email: emp.email,
      name: emp.name,
      department: emp.department,
      employeeNumber: emp.employeeNumber,
      password: "",
      isAdmin: emp.isAdmin,
    });
    setShowForm(true);
  };

  const toggle = async (
    id: string,
    field: "isActive" | "isAdmin",
    current: boolean,
  ) => {
    await api.put(`/admin/employees/${id}`, { [field]: !current });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#222222]">임직원 관리</h1>
        <Button
          color="primary"
          variant="contained"
          size="small"
          onClick={() => {
            setShowForm(!showForm);
            setEditId(null);
            setForm(empty);
          }}
        >
          {showForm ? "취소" : "임직원 추가"}
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-[#e5e5e5]"
        >
          <div className="grid grid-cols-2 gap-4">
            {!editId && (
              <TextField
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                required
              >
                <TextField.Label required>이메일</TextField.Label>
                <TextField.Input type="email" placeholder="이메일" />
              </TextField>
            )}
            <TextField
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            >
              <TextField.Label required>이름</TextField.Label>
              <TextField.Input placeholder="이름" />
            </TextField>
            <TextField
              value={form.department}
              onChange={(e) =>
                setForm({ ...form, department: e.target.value })
              }
              required
            >
              <TextField.Label required>부서</TextField.Label>
              <TextField.Input placeholder="부서" />
            </TextField>
            {!editId && (
              <TextField
                value={form.employeeNumber}
                onChange={(e) =>
                  setForm({ ...form, employeeNumber: e.target.value })
                }
                required
              >
                <TextField.Label required>사번</TextField.Label>
                <TextField.Input placeholder="사번" />
              </TextField>
            )}
            <TextField
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              required={!editId}
            >
              <TextField.Label required={!editId}>비밀번호</TextField.Label>
              <TextField.Input
                type="password"
                placeholder={editId ? "변경 시 입력" : "비밀번호"}
              />
            </TextField>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.isAdmin}
                  onChange={(e) =>
                    setForm({ ...form, isAdmin: e.target.checked })
                  }
                  className="rounded border-gray-300"
                />
                관리자
              </label>
              <Button
                type="submit"
                color="primary"
                variant="contained"
                size="small"
              >
                {editId ? "수정" : "등록"}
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
                이름
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                이메일
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                부서
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                사번
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                상태
              </th>
              <th className="text-left px-4 py-3 font-semibold text-[#363636]">
                액션
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((emp) => (
              <tr key={emp.id} className="border-t border-gray-100">
                <td className="px-4 py-3">{emp.name}</td>
                <td className="px-4 py-3 text-[#888888]">{emp.email}</td>
                <td className="px-4 py-3">{emp.department}</td>
                <td className="px-4 py-3 text-[#888888]">
                  {emp.employeeNumber}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex gap-1.5">
                    <Tag
                      color={emp.isActive ? "green" : "mono"}
                      type="fill"
                    >
                      {emp.isActive ? "활성" : "비활성"}
                    </Tag>
                    {emp.isAdmin && (
                      <Tag color="blue" type="fill">
                        관리자
                      </Tag>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Button
                      color="primary"
                      variant="invisible"
                      size="small"
                      onClick={() => startEdit(emp)}
                    >
                      수정
                    </Button>
                    <Button
                      color="assistive"
                      variant="contained"
                      size="small"
                      onClick={() =>
                        toggle(emp.id, "isActive", emp.isActive)
                      }
                    >
                      {emp.isActive ? "비활성화" : "활성화"}
                    </Button>
                  </div>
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
    </div>
  );
}
