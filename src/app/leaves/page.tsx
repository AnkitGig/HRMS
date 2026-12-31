"use client";

import React, { useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { Send, Check, X } from "lucide-react";
import {
  getCached,
  getSharedMe,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";

interface LeaveRequestItem {
  _id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

export default function LeavesPage() {
  const [user, setUser] = useState<CurrentUser | null>(() =>
    getCached<CurrentUser>("auth:me") ?? null
  );
  const [statusFilter, setStatusFilter] = useState("All");
  const [leaves, setLeaves] = useState<LeaveRequestItem[]>(() =>
    getCached<LeaveRequestItem[]>("leaves:All") ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCached<LeaveRequestItem[]>("leaves:All")
  );
  const [form, setForm] = useState({
    leaveType: "Casual Leave (CL)",
    fromDate: new Date().toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    reason: "",
  });
  const [toast, setToast] = useState("");

  const loadLeaves = async (force = false) => {
    const cacheKey = `leaves:${statusFilter}`;
    const cached = getCached<LeaveRequestItem[]>(cacheKey);
    if (cached) {
      setLeaves(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const meUser = await getSharedMe<CurrentUser>();
    if (meUser) setUser(meUser);

    if (!force && isCacheFresh(cacheKey, 20_000)) {
      setLoading(false);
      return;
    }

    const res = await fetch(`/api/leaves?status=${statusFilter}`);
    if (res.ok) {
      const data = await res.json();
      const nextLeaves = data.leaves || [];
      setLeaves(nextLeaves);
      setCached(cacheKey, nextLeaves);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLeaves();
  }, [statusFilter]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/leaves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setToast("Leave request submitted & HR notified via SMTP");
      setTimeout(() => setToast(""), 3500);
      setForm({ ...form, reason: "" });
      invalidateCache("leaves:");
      invalidateCache("dashboard:");
      invalidateCache("nav:");
      loadLeaves(true);
    }
  };

  const updateStatus = async (id: string, status: "Approved" | "Rejected") => {
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.emailStatus?.error) {
        setToast(`Leave ${status.toLowerCase()}, but email failed: ${data.emailStatus.error}`);
      } else if (data.emailStatus?.skipped) {
        setToast(`Leave ${status.toLowerCase()} (SMTP not configured, email skipped)`);
      } else {
        setToast(`Leave ${status.toLowerCase()} & employee notified via SMTP`);
      }
      setTimeout(() => setToast(""), 3500);
      invalidateCache("leaves:");
      invalidateCache("dashboard:");
      invalidateCache("nav:");
      loadLeaves(true);
    }
  };

  const isHr = user?.role === "Admin" || user?.role === "HR";

  return (
    <AppShell breadcrumbs={[{ label: "Leave Requests" }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Leave Requests</h1>
            <p className="text-xs text-slate-500">Apply, track, and approve employee leave requests</p>
          </div>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="All">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} cols={isHr ? 7 : 6} />
          ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Leave Type</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4">Days</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                {isHr && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{l.employeeName}</div>
                    <div className="text-xs text-slate-400">{l.employeeId}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{l.leaveType}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {l.fromDate} → {l.toDate}
                  </td>
                  <td className="py-3 px-4 font-medium">{l.days}</td>
                  <td className="py-3 px-4 text-slate-600">{l.reason}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        l.status === "Approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : l.status === "Rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  {isHr && (
                    <td className="py-3 px-4 text-right">
                      {l.status === "Pending" && (
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => updateStatus(l._id, "Approved")}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                            title="Approve"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => updateStatus(l._id, "Rejected")}
                            className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                            title="Reject"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 h-fit">
          <h3 className="font-bold text-slate-800 mb-4">Quick Apply Leave</h3>
          <form onSubmit={handleApply} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Leave Type
              </label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
              >
                <option value="Casual Leave (CL)">Casual Leave (CL)</option>
                <option value="Earned Leave (EL)">Earned Leave (EL)</option>
                <option value="Sick Leave (SL)">Sick Leave (SL)</option>
                <option value="Personal Leave (PL)">Personal Leave (PL)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  From
                </label>
                <input
                  type="date"
                  required
                  value={form.fromDate}
                  onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  To
                </label>
                <input
                  type="date"
                  required
                  value={form.toDate}
                  onChange={(e) => setForm({ ...form, toDate: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Reason
              </label>
              <textarea
                required
                rows={3}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                placeholder="Reason for leave..."
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
            >
              Submit Leave Request
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
