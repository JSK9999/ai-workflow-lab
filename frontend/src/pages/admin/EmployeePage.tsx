import { useState, useEffect, type FormEvent } from "react";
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

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">임직원 관리</h1>
        <button
          className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition hover:bg-blue-700"
          onClick={() => {
            setShowForm(!showForm);
            setEditId(null);
            setForm(empty);
          }}
        >
          {showForm ? "취소" : "임직원 추가"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200"
        >
          <div className="grid grid-cols-2 gap-4">
            {!editId && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  이메일
                </label>
                <input
                  type="email"
                  placeholder="이메일"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                이름
              </label>
              <input
                placeholder="이름"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                부서
              </label>
              <input
                placeholder="부서"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                required
                className={inputClass}
              />
            </div>
            {!editId && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  사번
                </label>
                <input
                  placeholder="사번"
                  value={form.employeeNumber}
                  onChange={(e) =>
                    setForm({ ...form, employeeNumber: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호
              </label>
              <input
                type="password"
                placeholder={editId ? "변경 시 입력" : "비밀번호"}
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                required={!editId}
                className={inputClass}
              />
            </div>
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
              <button
                type="submit"
                className="bg-blue-600 text-white rounded-lg px-6 py-2 text-sm font-medium transition hover:bg-blue-700"
              >
                {editId ? "수정" : "등록"}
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
                이름
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                이메일
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                부서
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                사번
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                상태
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">
                액션
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((emp) => (
              <tr key={emp.id} className="border-t border-gray-100">
                <td className="px-4 py-3">{emp.name}</td>
                <td className="px-4 py-3 text-gray-500">{emp.email}</td>
                <td className="px-4 py-3">{emp.department}</td>
                <td className="px-4 py-3 text-gray-500">
                  {emp.employeeNumber}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex gap-1.5">
                    {emp.isActive ? (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        활성
                      </span>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                        비활성
                      </span>
                    )}
                    {emp.isAdmin && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        관리자
                      </span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium transition"
                      onClick={() => startEdit(emp)}
                    >
                      수정
                    </button>
                    <button
                      className="text-gray-500 hover:text-gray-700 text-sm font-medium transition"
                      onClick={() =>
                        toggle(emp.id, "isActive", emp.isActive)
                      }
                    >
                      {emp.isActive ? "비활성화" : "활성화"}
                    </button>
                  </div>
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
    </div>
  );
}
