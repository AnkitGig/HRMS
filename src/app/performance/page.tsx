"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell, { CurrentUser } from "@/components/AppShell";
import {
  getCached,
  getSharedMe,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";
import {
  TrendingUp,
  Star,
  Plus,
  CheckCircle2,
  Target,
  Trash2,
  X,
  Search,
} from "lucide-react";

interface ReviewItem {
  _id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  reviewPeriod: string;
  rating: number;
  goalsCompleted: number;
  kpis: {
    quality: number;
    productivity: number;
    teamwork: number;
    punctuality: number;
  };
  strengths: string;
  improvements: string;
  comments: string;
  status: "Draft" | "Submitted" | "Acknowledged";
  reviewedBy: string;
}

interface EmployeeOption {
  employeeId: string;
  name: string;
  department: string;
}

export default function PerformancePage() {
  const [user, setUser] = useState<CurrentUser | null>(
    () => getCached<CurrentUser>("auth:me") ?? null
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(
    () => getCached<ReviewItem[]>("performance:All") ?? []
  );
  const [employees, setEmployees] = useState<EmployeeOption[]>(
    () => getCached<EmployeeOption[]>("performance:employees") ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCached<ReviewItem[]>("performance:All")
  );
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    employeeId: "",
    reviewPeriod: "Q4 2026",
    goalsCompleted: 85,
    quality: 4,
    productivity: 4,
    teamwork: 4,
    punctuality: 4,
    strengths: "",
    improvements: "",
    comments: "",
    status: "Submitted" as "Draft" | "Submitted",
  });

  const isHr = user?.role === "Admin" || user?.role === "HR";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadPerformance = async (force = false) => {
    const cacheKey = `performance:${statusFilter}`;
    const cached = getCached<ReviewItem[]>(cacheKey);
    if (cached) {
      setReviews(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const meUser = await getSharedMe<CurrentUser>();
    let hrUser = false;
    if (meUser) {
      setUser(meUser);
      hrUser = meUser.role === "Admin" || meUser.role === "HR";
    }

    if (!force && isCacheFresh(cacheKey, 20_000)) {
      setLoading(false);
      return;
    }

    const [revRes, empRes] = await Promise.all([
      fetch(`/api/performance?status=${statusFilter}`),
      hrUser && !isCacheFresh("performance:employees", 60_000)
        ? fetch("/api/employees?limit=200")
        : Promise.resolve(null),
    ]);

    if (revRes.ok) {
      const data = await revRes.json();
      const list = data.reviews || [];
      setReviews(list);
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
      setCached("performance:employees", list);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPerformance();
  }, [statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: form.employeeId,
          reviewPeriod: form.reviewPeriod,
          goalsCompleted: form.goalsCompleted,
          kpis: {
            quality: form.quality,
            productivity: form.productivity,
            teamwork: form.teamwork,
            punctuality: form.punctuality,
          },
          strengths: form.strengths,
          improvements: form.improvements,
          comments: form.comments,
          status: form.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to save review");
        return;
      }
      setShowModal(false);
      invalidateCache("performance:");
      showToast("Performance review saved!");
      loadPerformance(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcknowledge = async (id: string) => {
    const res = await fetch(`/api/performance/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Acknowledged" }),
    });
    if (res.ok) {
      invalidateCache("performance:");
      showToast("Performance review acknowledged!");
      setSelectedReview(null);
      loadPerformance(true);
    }
  };

  const handlePublish = async (id: string) => {
    const res = await fetch(`/api/performance/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Submitted" }),
    });
    if (res.ok) {
      invalidateCache("performance:");
      showToast("Review published to employee!");
      loadPerformance(true);
    }
  };

  const handleDelete = async (row: ReviewItem) => {
    if (!confirm(`Delete performance review for ${row.employeeName}?`)) return;
    const res = await fetch(`/api/performance/${row._id}`, { method: "DELETE" });
    if (res.ok) {
      invalidateCache("performance:");
      showToast("Review deleted");
      loadPerformance(true);
    }
  };

  const filtered = reviews.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.employeeName.toLowerCase().includes(q) ||
      r.employeeId.toLowerCase().includes(q) ||
      r.reviewPeriod.toLowerCase().includes(q)
    );
  });

  const avgRating =
    filtered.length > 0
      ? (
          filtered.reduce((s, r) => s + (r.rating || 0), 0) / filtered.length
        ).toFixed(1)
      : "0.0";
  const avgGoals =
    filtered.length > 0
      ? Math.round(
          filtered.reduce((s, r) => s + (r.goalsCompleted || 0), 0) /
            filtered.length
        )
      : 0;
  const topPerformers = filtered.filter((r) => r.rating >= 4.5).length;
  const pendingAck = filtered.filter((r) => r.status === "Submitted").length;

  return (
    <AppShell breadcrumbs={[{ label: "Performance" }]}>
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Employee Performance
            </h1>
            <p className="text-xs text-slate-500">
              {isHr
                ? "Evaluate KPIs, track goals, and publish appraisal reviews"
                : "View your performance ratings, KPI scores, and manager feedback"}
            </p>
          </div>
        </div>

        {isHr && (
          <button
            onClick={() => {
              setFormError("");
              setForm((prev) => ({
                ...prev,
                employeeId: employees[0]?.employeeId || "",
              }));
              setShowModal(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Review</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Reviews</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {filtered.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Average Rating</div>
          <div className="flex items-center gap-1.5 text-2xl font-bold text-amber-600 mt-1">
            <span>{avgRating}</span>
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-normal text-slate-400">/ 5</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Avg. Goals Completed</div>
          <div className="flex items-center gap-1.5 text-2xl font-bold text-emerald-700 mt-1">
            <Target className="w-5 h-5" />
            <span>{avgGoals}%</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">
            {isHr ? "Top Performers (4.5+)" : "Pending Acknowledgement"}
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">
            {isHr ? topPerformers : pendingAck}
          </div>
        </div>
      </div>

      {/* Filters */}
      {isHr && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, ID, or period..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          >
            <option value="All">All Status</option>
            <option value="Submitted">Submitted</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Goals</th>
                <th className="py-3 px-4">Reviewed By</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No performance reviews found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <Link
                        href={`/employees/${r.employeeId}`}
                        className="font-semibold text-slate-800 hover:text-blue-600"
                      >
                        {r.employeeName}
                      </Link>
                      <div className="text-xs text-slate-400">
                        {r.employeeId} • {r.department}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {r.reviewPeriod}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                        {r.rating.toFixed(1)}
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${r.goalsCompleted}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600">
                          {r.goalsCompleted}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {r.reviewedBy || "-"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          r.status === "Acknowledged"
                            ? "bg-emerald-50 text-emerald-700"
                            : r.status === "Submitted"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setSelectedReview(r)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                          View
                        </button>
                        {!isHr && r.status === "Submitted" && (
                          <button
                            onClick={() => handleAcknowledge(r._id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-medium"
                          >
                            Acknowledge
                          </button>
                        )}
                        {isHr && r.status === "Draft" && (
                          <button
                            onClick={() => handlePublish(r._id)}
                            className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md text-xs font-medium"
                          >
                            Publish
                          </button>
                        )}
                        {isHr && (
                          <button
                            onClick={() => handleDelete(r)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded-md"
                            title="Delete Review"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Review Modal (HR/Admin) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Add Performance Review
                </h2>
                <p className="text-xs text-slate-500">
                  Overall rating is auto-calculated from the 4 KPI scores
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Employee
                  </label>
                  <select
                    value={form.employeeId}
                    onChange={(e) =>
                      setForm({ ...form, employeeId: e.target.value })
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="">Select employee</option>
                    {employees.map((emp) => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.name} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Review Period
                  </label>
                  <input
                    type="text"
                    value={form.reviewPeriod}
                    onChange={(e) =>
                      setForm({ ...form, reviewPeriod: e.target.value })
                    }
                    placeholder="e.g. Q4 2026"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                {(
                  [
                    ["quality", "Quality"],
                    ["productivity", "Productivity"],
                    ["teamwork", "Teamwork"],
                    ["punctuality", "Punctuality"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {label} (1-5)
                    </label>
                    <select
                      value={form[key]}
                      onChange={(e) =>
                        setForm({ ...form, [key]: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} ★
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Goals Completed (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.goalsCompleted}
                    onChange={(e) =>
                      setForm({ ...form, goalsCompleted: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "Draft" | "Submitted",
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="Submitted">Submitted (Visible)</option>
                    <option value="Draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Key Strengths
                </label>
                <textarea
                  rows={2}
                  value={form.strengths}
                  onChange={(e) =>
                    setForm({ ...form, strengths: e.target.value })
                  }
                  placeholder="e.g. Consistent delivery and strong collaboration"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Areas of Improvement
                </label>
                <textarea
                  rows={2}
                  value={form.improvements}
                  onChange={(e) =>
                    setForm({ ...form, improvements: e.target.value })
                  }
                  placeholder="e.g. Documentation & sprint estimation"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold"
                >
                  {submitting ? "Saving..." : "Save Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Review Detail Modal */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedReview.employeeName} ({selectedReview.reviewPeriod})
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedReview.employeeId} • {selectedReview.designation}
                </p>
              </div>
              <button
                onClick={() => setSelectedReview(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Overall Rating</div>
                <div className="flex items-center gap-1 text-xl font-bold text-slate-900">
                  {selectedReview.rating.toFixed(1)}
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Goals Completed</div>
                <div className="text-xl font-bold text-emerald-700">
                  {selectedReview.goalsCompleted}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                Quality: <strong>{selectedReview.kpis?.quality || 4}/5</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                Productivity:{" "}
                <strong>{selectedReview.kpis?.productivity || 4}/5</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                Teamwork: <strong>{selectedReview.kpis?.teamwork || 4}/5</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                Punctuality:{" "}
                <strong>{selectedReview.kpis?.punctuality || 4}/5</strong>
              </div>
            </div>

            {selectedReview.strengths && (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">
                  Key Strengths
                </div>
                <p className="text-xs text-slate-600 bg-emerald-50/60 p-3 rounded-lg border border-emerald-100">
                  {selectedReview.strengths}
                </p>
              </div>
            )}

            {selectedReview.improvements && (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">
                  Areas of Improvement
                </div>
                <p className="text-xs text-slate-600 bg-amber-50/60 p-3 rounded-lg border border-amber-100">
                  {selectedReview.improvements}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              {!isHr && selectedReview.status === "Submitted" && (
                <button
                  onClick={() => handleAcknowledge(selectedReview._id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Acknowledge
                </button>
              )}
              <button
                onClick={() => setSelectedReview(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
