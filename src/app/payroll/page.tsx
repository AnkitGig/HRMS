"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { downloadPayslipPdf } from "@/lib/pdf";
import {
  getCached,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";
import {
  IndianRupee,
  Play,
  Download,
  CheckCircle2,
  Clock,
  Trash2,
  Search,
  X,
} from "lucide-react";

interface PayslipRow {
  _id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  year: number;
  payrollPeriod: string;
  grossSalary: number;
  deductions: number;
  netSalary: number;
  earnings: {
    basic: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
  };
  deductionDetails: {
    pf: number;
    esi: number;
    professionalTax: number;
    tds: number;
  };
  status: "Paid" | "Pending";
}

interface EmployeeOption {
  employeeId: string;
  name: string;
  department: string;
}

function formatMonthInput(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const shortMonth = d.toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return {
    month: `${shortMonth} ${y}`,
    year: y,
    payrollPeriod: `01 ${shortMonth} - ${String(lastDay).padStart(2, "0")} ${shortMonth} ${y}`,
  };
}

export default function PayrollPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [payslips, setPayslips] = useState<PayslipRow[]>(
    () => getCached<PayslipRow[]>("payroll:All") ?? []
  );
  const [employees, setEmployees] = useState<EmployeeOption[]>(
    () => getCached<EmployeeOption[]>("payroll:employees") ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCached<PayslipRow[]>("payroll:All")
  );
  const [toast, setToast] = useState("");

  const [showRunModal, setShowRunModal] = useState(false);
  const currentYm = new Date().toISOString().slice(0, 7);
  const [ymInput, setYmInput] = useState(currentYm);
  const [targetEmployeeId, setTargetEmployeeId] = useState("ALL");
  const [runStatus, setRunStatus] = useState<"Paid" | "Pending">("Paid");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadPayroll = async (force = false) => {
    const cacheKey = `payroll:${statusFilter}`;
    const cached = getCached<PayslipRow[]>(cacheKey);
    if (cached) {
      setPayslips(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    if (!force && isCacheFresh(cacheKey, 20_000)) {
      setLoading(false);
      return;
    }

    const [payRes, empRes] = await Promise.all([
      fetch(`/api/payslips?status=${statusFilter}`),
      isCacheFresh("payroll:employees", 60_000)
        ? Promise.resolve(null)
        : fetch("/api/employees?limit=200"),
    ]);

    if (payRes.ok) {
      const data = await payRes.json();
      const list = data.payslips || [];
      setPayslips(list);
      setCached(cacheKey, list);
    }
    if (empRes && empRes.ok) {
      const ed = await empRes.json();
      const list = (ed.employees || []).map((e: EmployeeOption) => ({
        employeeId: e.employeeId,
        name: e.name,
        department: e.department,
      }));
      setEmployees(list);
      setCached("payroll:employees", list);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPayroll();
  }, [statusFilter]);

  const handleRunPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunError("");
    setRunning(true);
    try {
      const { month, year, payrollPeriod } = formatMonthInput(ymInput);
      const isAll = targetEmployeeId === "ALL";
      const res = await fetch("/api/payslips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runAll: isAll,
          employeeId: isAll ? undefined : targetEmployeeId,
          month,
          year,
          payrollPeriod,
          status: runStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRunError(data.error || "Failed to generate payroll");
        return;
      }
      setShowRunModal(false);
      invalidateCache("payroll:");
      invalidateCache("employee:detail:");
      if (isAll) {
        showToast(
          `Generated ${data.generatedCount} payslip(s) for ${month} (${data.skippedCount} already existed)`
        );
      } else {
        showToast(`Payslip generated for ${month}`);
      }
      loadPayroll(true);
    } finally {
      setRunning(false);
    }
  };

  const toggleStatus = async (row: PayslipRow) => {
    const nextStatus = row.status === "Paid" ? "Pending" : "Paid";
    const res = await fetch(`/api/payslips/${row._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      invalidateCache("payroll:");
      invalidateCache("employee:detail:");
      showToast(`Marked ${row.employeeName} (${row.month}) as ${nextStatus}`);
      loadPayroll(true);
    }
  };

  const handleDelete = async (row: PayslipRow) => {
    if (!confirm(`Delete payslip for ${row.employeeName} (${row.month})?`)) return;
    const res = await fetch(`/api/payslips/${row._id}`, { method: "DELETE" });
    if (res.ok) {
      invalidateCache("payroll:");
      invalidateCache("employee:detail:");
      showToast("Payslip deleted");
      loadPayroll(true);
    }
  };

  const filtered = payslips.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.employeeName.toLowerCase().includes(q) ||
      p.employeeId.toLowerCase().includes(q) ||
      p.month.toLowerCase().includes(q)
    );
  });

  const totalNet = filtered.reduce((s, p) => s + (p.netSalary || 0), 0);
  const totalGross = filtered.reduce((s, p) => s + (p.grossSalary || 0), 0);
  const paidCount = filtered.filter((p) => p.status === "Paid").length;
  const pendingCount = filtered.filter((p) => p.status === "Pending").length;

  return (
    <AppShell breadcrumbs={[{ label: "Payroll" }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Payroll & Payslips</h1>
            <p className="text-xs text-slate-500">
              Generate monthly payslips, manage payouts, and download PDF statements
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setRunError("");
            setShowRunModal(true);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow-xs"
        >
          <Play className="w-4 h-4" />
          <span>Run Payroll</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Payslips</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{filtered.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Gross Payout</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            ₹ {totalGross.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Net Payout</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            ₹ {totalNet.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Status Split</div>
          <div className="flex items-center gap-3 mt-1.5 text-sm font-semibold">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> {paidCount} Paid
            </span>
            <span className="inline-flex items-center gap-1 text-amber-600">
              <Clock className="w-4 h-4" /> {pendingCount} Pending
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee, ID, or month..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="All">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        {loading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Gross</th>
                <th className="py-3 px-4">Deductions</th>
                <th className="py-3 px-4">Net Salary</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No payslips found. Click &quot;Run Payroll&quot; to generate payslips.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <Link
                        href={`/employees/${p.employeeId}`}
                        className="font-semibold text-slate-800 hover:text-blue-600"
                      >
                        {p.employeeName}
                      </Link>
                      <div className="text-xs text-slate-400">{p.employeeId}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{p.month}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{p.payrollPeriod}</td>
                    <td className="py-3 px-4 text-slate-700">
                      ₹ {p.grossSalary.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-red-600">
                      ₹ {p.deductions.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      ₹ {p.netSalary.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleStatus(p)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                          p.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                        title="Click to toggle Paid / Pending"
                      >
                        {p.status}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => downloadPayslipPdf(p)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          title="Delete Payslip"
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
        )}
      </div>

      {/* Run Payroll Modal */}
      {showRunModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Run Monthly Payroll</h2>
                <p className="text-xs text-slate-500">
                  Calculated from monthly attendance &amp; CTC (0 attendance = ₹ 0)
                </p>
              </div>
              <button
                onClick={() => setShowRunModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {runError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {runError}
              </div>
            )}

            <form onSubmit={handleRunPayroll} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payroll Month
                </label>
                <input
                  type="month"
                  max={currentYm}
                  value={ymInput}
                  onChange={(e) => setYmInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Employee
                </label>
                <select
                  value={targetEmployeeId}
                  onChange={(e) => setTargetEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="ALL">All Active Employees</option>
                  {employees.map((emp) => (
                    <option key={emp.employeeId} value={emp.employeeId}>
                      {emp.name} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Initial Payout Status
                </label>
                <select
                  value={runStatus}
                  onChange={(e) =>
                    setRunStatus(e.target.value as "Paid" | "Pending")
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRunModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={running}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold"
                >
                  {running ? "Generating..." : "Generate Payslips"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
