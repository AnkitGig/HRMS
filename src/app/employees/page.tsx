"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  getCached,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";
import {
  Users,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Upload,
  Plus,
  RotateCcw,
  Pencil,
  Eye,
  Trash2,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface EmployeeItem {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  department: string;
  designation: string;
  shift: string;
  status: "Active" | "Probation" | "On Leave" | "Inactive";
  joiningDate: string;
  employmentType: string;
  location: string;
  role: "Admin" | "HR" | "Employee";
}

interface EmployeesCache {
  employees: EmployeeItem[];
  stats: {
    totalEmployees: number;
    activeEmployees: number;
    probationEmployees: number;
    departmentCount: number;
  };
  totalPages: number;
  totalRecords: number;
}

const DEFAULT_EMP_STATS = {
  totalEmployees: 0,
  activeEmployees: 0,
  probationEmployees: 0,
  departmentCount: 0,
};

export default function EmployeesPage() {
  const initialCache = getCached<EmployeesCache>(
    "employees:list:search=&department=All&status=All&shift=All&page=1&limit=10"
  );
  const [employees, setEmployees] = useState<EmployeeItem[]>(
    initialCache?.employees ?? []
  );
  const [stats, setStats] = useState(initialCache?.stats ?? DEFAULT_EMP_STATS);
  const [departments, setDepartments] = useState<string[]>(() =>
    getCached<string[]>("employees:departments") ?? []
  );
  const [shifts, setShifts] = useState<string[]>(() =>
    getCached<string[]>("employees:shifts") ?? []
  );

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [shiftFilter, setShiftFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(initialCache?.totalPages ?? 1);
  const [totalRecords, setTotalRecords] = useState(initialCache?.totalRecords ?? 0);
  const [loading, setLoading] = useState(!initialCache);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "Information Technology",
    designation: "Software Engineer",
    shift: "General Shift (09:30 - 18:30)",
    employmentType: "Full Time",
    status: "Active",
    joiningDate: new Date().toISOString().slice(0, 10),
    location: "Indore, Madhya Pradesh",
    role: "Employee",
    annualCtc: "1200000",
    avatar: "",
    avatarPublicId: "",
  });

  const fetchEmployees = useCallback(
    async (force = false) => {
      const params = new URLSearchParams({
        search,
        department: departmentFilter,
        status: statusFilter,
        shift: shiftFilter,
        page: String(page),
        limit: String(limit),
      });
      const qs = params.toString();
      const cacheKey = `employees:list:${qs}`;
      const cached = getCached<EmployeesCache>(cacheKey);
      if (cached) {
        setEmployees(cached.employees);
        setStats(cached.stats);
        setTotalPages(cached.totalPages);
        setTotalRecords(cached.totalRecords);
        setLoading(false);
      } else {
        setLoading(true);
      }

      if (!force && isCacheFresh(cacheKey, 20_000)) return;

      const res = await fetch(`/api/employees?${qs}`);
      if (res.ok) {
        const data = await res.json();
        const next: EmployeesCache = {
          employees: data.employees || [],
          stats: data.stats || DEFAULT_EMP_STATS,
          totalPages: data.pagination?.totalPages || 1,
          totalRecords: data.pagination?.total || 0,
        };
        setEmployees(next.employees);
        setStats(next.stats);
        setTotalPages(next.totalPages);
        setTotalRecords(next.totalRecords);
        setCached(cacheKey, next);
      }
      setLoading(false);
    },
    [search, departmentFilter, statusFilter, shiftFilter, page, limit]
  );

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    if (!isCacheFresh("employees:departments", 60_000)) {
      fetch("/api/departments")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.items) {
            const list = d.items.map((x: { name: string }) => x.name);
            setDepartments(list);
            setCached("employees:departments", list);
          }
        });
    }
    if (!isCacheFresh("employees:shifts", 60_000)) {
      fetch("/api/shifts")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.items) {
            const list = d.items.map((x: { name: string }) => x.name);
            setShifts(list);
            setCached("employees:shifts", list);
          }
        });
    }
  }, []);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "hrmss/avatars");
    fd.append("resourceType", "image");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({
        ...prev,
        avatar: data.url,
        avatarPublicId: data.publicId,
      }));
    }
    setUploadingAvatar(false);
  };

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      department: departments[0] || "Information Technology",
      designation: "Software Engineer",
      shift: shifts[0] || "General Shift (09:30 - 18:30)",
      employmentType: "Full Time",
      status: "Active",
      joiningDate: new Date().toISOString().slice(0, 10),
      location: "Indore, Madhya Pradesh",
      role: "Employee",
      annualCtc: "1200000",
      avatar: "",
      avatarPublicId: "",
    });
    setShowAddModal(true);
  };

  const openEditModal = (emp: EmployeeItem) => {
    setEditingEmployee(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      shift: emp.shift,
      employmentType: emp.employmentType || "Full Time",
      status: emp.status,
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : "",
      location: emp.location || "",
      role: emp.role,
      annualCtc: "1200000",
      avatar: emp.avatar || "",
      avatarPublicId: "",
    });
    setShowAddModal(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    if (editingEmployee) {
      const res = await fetch(`/api/employees/${editingEmployee._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        showToastMsg("Employee updated successfully");
        setShowAddModal(false);
        invalidateCache("employees:");
        invalidateCache("dashboard:");
        fetchEmployees(true);
      }
    } else {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.emailStatus?.error) {
          showToastMsg(`Employee created, but email failed: ${data.emailStatus.error}`);
        } else if (data.emailStatus?.skipped) {
          showToastMsg("Employee created (SMTP not configured, email skipped)");
        } else {
          showToastMsg("Employee created & welcome email sent via SMTP");
        }
        setShowAddModal(false);
        invalidateCache("employees:");
        invalidateCache("dashboard:");
        fetchEmployees(true);
      } else {
        const err = await res.json();
        showToastMsg(err.error || "Failed to create employee");
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete employee ${name}?`)) return;
    const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToastMsg("Employee deleted");
      invalidateCache("employees:");
      invalidateCache("dashboard:");
      fetchEmployees(true);
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(",").map((h) => h.trim());
    const employeesPayload = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] || "";
      });
      return obj;
    });
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employees: employeesPayload }),
    });
    if (res.ok) {
      const d = await res.json();
      showToastMsg(d.message || "Employees imported");
      setShowImportModal(false);
      fetchEmployees();
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dot-emerald";
      case "Probation":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "On Leave":
        return "bg-sky-50 text-sky-700 border-sky-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const formatDate = (d: string) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const initials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <AppShell
      breadcrumbs={[
        { label: "HR Management", href: "/employees" },
        { label: "Employee Management" },
      ]}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Page Header */}
      <div className="flex items-center gap-3.5 mb-6">
        <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Employee Management</h1>
          <p className="text-sm text-slate-500">
            Manage employee records, assignments, and employment lifecycle.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Employees</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.totalEmployees}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Active Employees</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.activeEmployees}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">On Probation</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.probationEmployees}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Departments</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {stats.departmentCount}
            </div>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-base font-semibold text-slate-800">Employee Filters</h2>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowImportModal(true)}
              className="px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Import Employees</span>
            </button>
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search employees (name, ID, email, phone)..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Department
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Probation">Probation</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Shift
            </label>
            <select
              value={shiftFilter}
              onChange={(e) => {
                setShiftFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="All">All Shifts</option>
              {shifts.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              onClick={() => {
                setSearch("");
                setDepartmentFilter("All");
                setStatusFilter("All");
                setShiftFilter("All");
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 pt-4 border-b border-slate-200 flex items-center justify-between">
          <div className="border-b-2 border-blue-600 pb-3 text-sm font-semibold text-blue-600">
            Employee Directory
          </div>
          <div className="flex items-center gap-2 pb-2 text-xs text-slate-500">
            <span>Records per page:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-200 rounded-md px-2 py-1 text-slate-700 bg-white"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Email / Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joining Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-0">
                    <TableSkeleton rows={6} cols={9} />
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No employees found matching your filters.
                  </td>
                </tr>
              ) : (
                employees.map((emp, index) => (
                  <tr key={emp._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-slate-500">
                      {(page - 1) * limit + index + 1}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      <Link
                        href={`/employees/${emp.employeeId}`}
                        className="hover:text-blue-600"
                      >
                        {emp.employeeId}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/employees/${emp.employeeId}`}
                        className="flex items-center gap-3 group"
                      >
                        {emp.avatar ? (
                          <img
                            src={emp.avatar}
                            alt={emp.name}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">
                            {initials(emp.name)}
                          </div>
                        )}
                        <span className="font-semibold text-slate-800 group-hover:text-blue-600">
                          {emp.name}
                        </span>
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {emp.department}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        {emp.designation}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-slate-700 flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-slate-400" />
                        {emp.email}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {emp.phone || "-"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusBadge(
                          emp.status
                        )}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {emp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(emp.joiningDate)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(emp)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <Link
                          href={`/employees/${emp.employeeId}`}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(emp._id, emp.name)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing {totalRecords === 0 ? 0 : (page - 1) * limit + 1} to{" "}
            {Math.min(page * limit, totalRecords)} of {totalRecords} entries
          </div>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-md border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-7 h-7 rounded-md text-xs font-semibold ${
                  p === page
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingEmployee ? "Edit Employee" : "Add New Employee"}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                {form.avatar ? (
                  <img
                    src={form.avatar}
                    alt="Avatar"
                    className="w-16 h-16 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                    {form.name ? initials(form.name) : "IMG"}
                  </div>
                )}
                <div>
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingAvatar ? "Uploading..." : "Upload Photo (Cloudinary)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-400 mt-1">
                    PNG, JPG up to 5MB. Automatically stored in Cloudinary.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingEmployee)}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Phone
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Department
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Designation
                  </label>
                  <input
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Probation">Probation</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="Employee">Employee</option>
                    <option value="HR">HR</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Location
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                {!editingEmployee && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Annual CTC (INR)
                    </label>
                    <input
                      type="number"
                      value={form.annualCtc}
                      onChange={(e) => setForm({ ...form, annualCtc: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60"
                >
                  {submitting
                    ? "Saving..."
                    : editingEmployee
                    ? "Update Employee"
                    : "Create & Send Welcome Email"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import CSV Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900">Import Employees (CSV)</h3>
              <button
                onClick={() => setShowImportModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Upload a CSV with headers:{" "}
              <code className="bg-slate-100 px-1 py-0.5 rounded">
                name,email,phone,department,designation,status
              </code>
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvImport}
              className="w-full text-sm border border-slate-200 rounded-lg p-2"
            />
          </div>
        </div>
      )}
    </AppShell>
  );
}
