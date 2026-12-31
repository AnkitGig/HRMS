"use client";

import React, { useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { CalendarCheck, LogIn, LogOut, Clock4, X } from "lucide-react";
import {
  getCached,
  getSharedMe,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";

interface AttendanceRecord {
  _id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  checkIn: string;
  checkOut: string;
  workHours: number;
  status: string;
}

interface CorrectionRequest {
  _id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewedBy?: string;
}

function getDateBounds() {
  const today = new Date();
  const maxDate = today.toISOString().slice(0, 10);
  const min = new Date(today);
  min.setUTCDate(min.getUTCDate() - 7);
  const minDate = min.toISOString().slice(0, 10);
  return { minDate, maxDate };
}

export default function AttendancePage() {
  const [user, setUser] = useState<CurrentUser | null>(() =>
    getCached<CurrentUser>("auth:me") ?? null
  );
  const [dateFilter, setDateFilter] = useState("");
  const [records, setRecords] = useState<AttendanceRecord[]>(() =>
    getCached<AttendanceRecord[]>("attendance:logs:") ?? []
  );
  const [corrections, setCorrections] = useState<CorrectionRequest[]>(() =>
    getCached<CorrectionRequest[]>("attendance:corrections") ?? []
  );
  const [activeTab, setActiveTab] = useState<"logs" | "corrections">("logs");
  const [loading, setLoading] = useState(
    () => !getCached<AttendanceRecord[]>("attendance:logs:")
  );
  const [toast, setToast] = useState("");

  const { minDate, maxDate } = getDateBounds();
  const [showModal, setShowModal] = useState(false);
  const [formDate, setFormDate] = useState(maxDate);
  const [formCheckIn, setFormCheckIn] = useState("09:30");
  const [formCheckOut, setFormCheckOut] = useState("18:30");
  const [formReason, setFormReason] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isHr = user?.role === "Admin" || user?.role === "HR";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadData = async (force = false) => {
    const logsKey = `attendance:logs:${dateFilter}`;
    const corrKey = "attendance:corrections";
    const cachedLogs = getCached<AttendanceRecord[]>(logsKey);
    if (cachedLogs) {
      setRecords(cachedLogs);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const meUser = await getSharedMe<CurrentUser>();
    if (meUser) setUser(meUser);

    if (!force && isCacheFresh(logsKey, 20_000) && isCacheFresh(corrKey, 20_000)) {
      setLoading(false);
      return;
    }

    const attUrl = dateFilter ? `/api/attendance?date=${dateFilter}` : "/api/attendance";
    const [attRes, corrRes] = await Promise.all([
      fetch(attUrl),
      fetch("/api/attendance/corrections"),
    ]);

    if (attRes.ok) {
      const data = await attRes.json();
      const nextLogs = data.records || [];
      setRecords(nextLogs);
      setCached(logsKey, nextLogs);
    }
    if (corrRes.ok) {
      const data = await corrRes.json();
      const nextCorr = data.corrections || [];
      setCorrections(nextCorr);
      setCached(corrKey, nextCorr);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [dateFilter]);

  const markAction = async (action: "check-in" | "check-out") => {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(action === "check-in" ? "Checked in!" : "Checked out!");
      invalidateCache("dashboard:");
      loadData(true);
    }
  };

  const openCorrectionModal = (row?: AttendanceRecord) => {
    setFormError("");
    setFormDate(row?.date || maxDate);
    setFormCheckIn(row?.checkIn || "09:30");
    setFormCheckOut(row?.checkOut || "18:30");
    setFormReason("");
    setShowModal(true);
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/attendance/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: formDate,
          requestedCheckIn: formCheckIn,
          requestedCheckOut: formCheckOut,
          reason: formReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to submit correction request");
        return;
      }
      setShowModal(false);
      setActiveTab("corrections");
      showToast("Attendance correction request submitted!");
      loadData(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewCorrection = async (id: string, status: "Approved" | "Rejected") => {
    const res = await fetch(`/api/attendance/corrections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Correction request ${status.toLowerCase()}!`);
      invalidateCache("dashboard:");
      loadData(true);
    }
  };

  const pendingCount = corrections.filter((c) => c.status === "Pending").length;

  return (
    <AppShell breadcrumbs={[{ label: "Attendance" }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Attendance</h1>
            <p className="text-xs text-slate-500">
              Daily check-in/out logs and 7-day attendance re-correction
            </p>
          </div>
        </div>
        <div className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="col-span-2 sm:w-auto w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
          {user && !isHr && (
            <>
              <button
                onClick={() => markAction("check-in")}
                className="w-full sm:w-auto justify-center px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                Check In
              </button>
              <button
                onClick={() => markAction("check-out")}
                className="w-full sm:w-auto justify-center px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Check Out
              </button>
              <button
                onClick={() => openCorrectionModal()}
                className="col-span-2 sm:w-auto w-full justify-center px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
              >
                <Clock4 className="w-4 h-4" />
                Request Correction
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setActiveTab("logs")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
            activeTab === "logs"
              ? "bg-[#0B2A55] text-white border-[#0B2A55]"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Attendance Logs
        </button>
        <button
          onClick={() => setActiveTab("corrections")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors flex items-center gap-2 ${
            activeTab === "corrections"
              ? "bg-[#0B2A55] text-white border-[#0B2A55]"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <span>Correction Requests</span>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-amber-500 text-white">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={isHr ? 8 : 6} />
      ) : activeTab === "logs" ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Check In</th>
                <th className="py-3 px-4">Check Out</th>
                <th className="py-3 px-4">Work Hours</th>
                <th className="py-3 px-4">Status</th>
                {user && !isHr && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={user && !isHr ? 9 : 8} className="py-10 text-center text-slate-400">
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const canCorrect =
                    user &&
                    !isHr &&
                    r.employeeId === user.employeeId &&
                    r.date >= minDate &&
                    r.date <= maxDate;
                  return (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {r.employeeId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {r.employeeName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{r.department}</td>
                      <td className="py-3 px-4 text-slate-600">{r.date}</td>
                      <td className="py-3 px-4 text-slate-700">{r.checkIn || "-"}</td>
                      <td className="py-3 px-4 text-slate-700">{r.checkOut || "-"}</td>
                      <td className="py-3 px-4 text-slate-700">{r.workHours} hrs</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          {r.status}
                        </span>
                      </td>
                      {user && !isHr && (
                        <td className="py-3 px-4 text-right">
                          {canCorrect && (
                            <button
                              onClick={() => openCorrectionModal(r)}
                              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                            >
                              Correct
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Requested Time</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                {isHr && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {corrections.length === 0 ? (
                <tr>
                  <td colSpan={isHr ? 6 : 5} className="py-10 text-center text-slate-400">
                    No attendance correction requests found.
                  </td>
                </tr>
              ) : (
                corrections.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{c.employeeName}</div>
                      <div className="text-xs text-slate-400">{c.employeeId}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{c.date}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {c.requestedCheckIn} - {c.requestedCheckOut}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">{c.reason}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          c.status === "Approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : c.status === "Rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    {isHr && (
                      <td className="py-3 px-4 text-right">
                        {c.status === "Pending" ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleReviewCorrection(c._id, "Approved")}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-medium"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReviewCorrection(c._id, "Rejected")}
                              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {c.reviewedBy ? `By ${c.reviewedBy}` : "-"}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Request Correction Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Attendance Re-correction
                </h2>
                <p className="text-xs text-slate-500">
                  Available for the last 7 days ({minDate} to {maxDate})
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

            <form onSubmit={handleSubmitCorrection} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Attendance Date
                </label>
                <input
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Check-In Time
                  </label>
                  <input
                    type="time"
                    value={formCheckIn}
                    onChange={(e) => setFormCheckIn(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Check-Out Time
                  </label>
                  <input
                    type="time"
                    value={formCheckOut}
                    onChange={(e) => setFormCheckOut(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Reason
                </label>
                <textarea
                  rows={3}
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  placeholder="e.g., Forgot to check out on time"
                  required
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
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
