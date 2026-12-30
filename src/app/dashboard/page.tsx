"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell, { CurrentUser } from "@/components/AppShell";
import {
  Users,
  CheckCircle2,
  Clock,
  CalendarDays,
  LogIn,
  LogOut,
  Send,
  ArrowRight,
} from "lucide-react";

interface LeaveRow {
  _id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: string;
}

interface HolidayRow {
  _id: string;
  name: string;
  date: string;
  type: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    probationEmployees: 0,
    departmentCount: 0,
  });
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [holidays, setHolidays] = useState<HolidayRow[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<{
    checkIn?: string;
    checkOut?: string;
    status?: string;
  } | null>(null);
  const [toast, setToast] = useState("");

  const loadDashboard = async () => {
    let hrUser = false;
    const meRes = await fetch("/api/auth/me");
    if (meRes.ok) {
      const meData = await meRes.json();
      setUser(meData.user);
      hrUser = meData.user?.role === "Admin" || meData.user?.role === "HR";
    }

    const [empRes, leaveRes, holRes, attRes] = await Promise.all([
      hrUser ? fetch("/api/employees?limit=1") : Promise.resolve(null),
      fetch("/api/leaves"),
      fetch("/api/holidays"),
      !hrUser
        ? fetch(`/api/attendance?date=${new Date().toISOString().slice(0, 10)}`)
        : Promise.resolve(null),
    ]);

    if (empRes && empRes.ok) {
      const ed = await empRes.json();
      if (ed.stats) setStats(ed.stats);
    }
    if (leaveRes.ok) {
      const ld = await leaveRes.json();
      setLeaves(ld.leaves || []);
    }
    if (holRes.ok) {
      const hd = await holRes.json();
      setHolidays(hd.items || []);
    }
    if (attRes && attRes.ok) {
      const ad = await attRes.json();
      if (ad.records?.length) setTodayAttendance(ad.records[0]);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleAttendanceAction = async (action: "check-in" | "check-out") => {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      const data = await res.json();
      setTodayAttendance(data.record);
      setToast(action === "check-in" ? "Checked in successfully!" : "Checked out successfully!");
      setTimeout(() => setToast(""), 3000);
    }
  };

  const handleLeaveAction = async (id: string, status: "Approved" | "Rejected") => {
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
        setToast(`Leave ${status.toLowerCase()} & SMTP email sent`);
      }
      setTimeout(() => setToast(""), 3000);
      loadDashboard();
    }
  };

  const isHr = user?.role === "Admin" || user?.role === "HR";

  return (
    <AppShell breadcrumbs={[{ label: "Dashboard" }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name || "User"}
          </h1>
          <p className="text-sm text-slate-500">
            {isHr
              ? "Here is your organization overview and pending HR actions."
              : "Track your daily attendance, leave balances, and payslips."}
          </p>
        </div>

        {user && !isHr && (
          <div className="flex items-center gap-2.5">
            {!todayAttendance?.checkIn ? (
              <button
                onClick={() => handleAttendanceAction("check-in")}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Check In</span>
              </button>
            ) : !todayAttendance?.checkOut ? (
              <button
                onClick={() => handleAttendanceAction("check-out")}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Check Out (In: {todayAttendance.checkIn})</span>
              </button>
            ) : (
              <span className="px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-medium">
                Checked In {todayAttendance.checkIn} • Out {todayAttendance.checkOut}
              </span>
            )}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {isHr ? (
          <>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Employees</div>
                <div className="text-2xl font-bold text-slate-900">{stats.totalEmployees}</div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Active Workforce</div>
                <div className="text-2xl font-bold text-slate-900">{stats.activeEmployees}</div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Today&apos;s Status</div>
                <div className="text-lg font-bold text-slate-900">
                  {todayAttendance?.checkOut
                    ? "Checked Out"
                    : todayAttendance?.checkIn
                    ? "Checked In"
                    : "Not Checked In"}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Approved Leaves</div>
                <div className="text-2xl font-bold text-slate-900">
                  {leaves.filter((l) => l.status === "Approved").length}
                </div>
              </div>
            </div>
          </>
        )}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Pending Leaves</div>
            <div className="text-2xl font-bold text-slate-900">
              {leaves.filter((l) => l.status === "Pending").length}
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Upcoming Holidays</div>
            <div className="text-2xl font-bold text-slate-900">{holidays.length}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Leave Requests */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800">
              {isHr ? "Recent Leave Requests" : "My Leave Requests"}
            </h2>
            <Link
              href="/leaves"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {leaves.slice(0, 5).map((l) => (
              <div
                key={l._id}
                className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">
                    {l.employeeName}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({l.employeeId})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {l.leaveType} • {l.fromDate} to {l.toDate} ({l.days}d) — {l.reason}
                  </div>
                </div>
                <div className="flex items-center gap-2">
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
                  {isHr && l.status === "Pending" && (
                    <>
                      <button
                        onClick={() => handleLeaveAction(l._id, "Approved")}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-md text-xs font-medium"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleLeaveAction(l._id, "Rejected")}
                        className="px-2.5 py-1 bg-red-600 text-white rounded-md text-xs font-medium"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Holidays */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800">Company Holidays</h2>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-2.5">
            {holidays.slice(0, 6).map((h) => (
              <div
                key={h._id}
                className="p-3 rounded-lg border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">{h.name}</div>
                  <div className="text-xs text-slate-500">{h.date}</div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 text-blue-700">
                  {h.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
