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
import { DashboardSkeleton } from "@/components/Skeletons";
import {
  Users,
  CheckCircle2,
  Clock,
  CalendarDays,
  LogIn,
  LogOut,
  Send,
  ArrowRight,
  ArrowLeftRight,
  Check,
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

interface DashboardCache {
  stats: {
    totalEmployees: number;
    activeEmployees: number;
    probationEmployees: number;
    departmentCount: number;
  };
  leaves: LeaveRow[];
  holidays: HolidayRow[];
  todayAttendance: {
    checkIn?: string;
    checkOut?: string;
    status?: string;
  } | null;
}

const DEFAULT_STATS = {
  totalEmployees: 0,
  activeEmployees: 0,
  probationEmployees: 0,
  departmentCount: 0,
};

export default function DashboardPage() {
  const cachedDash = getCached<DashboardCache>("dashboard:data");
  const [user, setUser] = useState<CurrentUser | null>(() =>
    getCached<CurrentUser>("auth:me") ?? null
  );
  const [stats, setStats] = useState(cachedDash?.stats ?? DEFAULT_STATS);
  const [leaves, setLeaves] = useState<LeaveRow[]>(cachedDash?.leaves ?? []);
  const [holidays, setHolidays] = useState<HolidayRow[]>(cachedDash?.holidays ?? []);
  const [todayAttendance, setTodayAttendance] = useState<
    DashboardCache["todayAttendance"]
  >(cachedDash?.todayAttendance ?? null);
  const [loading, setLoading] = useState(!cachedDash);
  const [toast, setToast] = useState("");

  const loadDashboard = async (force = false) => {
    const meUser = await getSharedMe<CurrentUser>();
    let hrUser = false;
    if (meUser) {
      setUser(meUser);
      hrUser = meUser.role === "Admin" || meUser.role === "HR";
    }

    if (!force && isCacheFresh("dashboard:data", 20_000)) {
      setLoading(false);
      return;
    }

    const [empRes, leaveRes, holRes, attRes] = await Promise.all([
      hrUser ? fetch("/api/employees?limit=1") : Promise.resolve(null),
      fetch("/api/leaves"),
      fetch("/api/holidays"),
      !hrUser
        ? fetch(`/api/attendance?date=${new Date().toISOString().slice(0, 10)}`)
        : Promise.resolve(null),
    ]);

    let nextStats = stats;
    let nextLeaves = leaves;
    let nextHolidays = holidays;
    let nextAtt = todayAttendance;

    if (empRes && empRes.ok) {
      const ed = await empRes.json();
      if (ed.stats) {
        nextStats = ed.stats;
        setStats(ed.stats);
      }
    }
    if (leaveRes.ok) {
      const ld = await leaveRes.json();
      nextLeaves = ld.leaves || [];
      setLeaves(nextLeaves);
    }
    if (holRes.ok) {
      const hd = await holRes.json();
      nextHolidays = hd.items || [];
      setHolidays(nextHolidays);
    }
    if (attRes && attRes.ok) {
      const ad = await attRes.json();
      if (ad.records?.length) {
        nextAtt = ad.records[0];
        setTodayAttendance(nextAtt);
      }
    }

    setCached<DashboardCache>("dashboard:data", {
      stats: nextStats,
      leaves: nextLeaves,
      holidays: nextHolidays,
      todayAttendance: nextAtt,
    });
    setLoading(false);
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
      invalidateCache("dashboard:");
      invalidateCache("attendance:");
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
      invalidateCache("nav:");
      invalidateCache("leaves:");
      loadDashboard(true);
    }
  };

  const isHr = user?.role === "Admin" || user?.role === "HR";
  const approvedLeaves = leaves.filter((l) => l.status === "Approved");
  const approvedDays = approvedLeaves.reduce((sum, l) => sum + (l.days || 0), 0);
  const pendingLeaves = leaves.filter((l) => l.status === "Pending");
  const todayIso = new Date().toISOString().slice(0, 10);
  const nextHoliday = holidays.find((h) => h.date >= todayIso) || holidays[0];
  const nextHolidayLabel = nextHoliday
    ? `${new Date(nextHoliday.date + "T00:00:00").toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      })} • ${nextHoliday.name}`
    : "No upcoming holidays";

  return (
    <AppShell breadcrumbs={[{ label: "Dashboard" }]}>
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name || "User"}{!isHr ? " 👋" : ""}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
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
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-xs"
              >
                <LogIn className="w-4 h-4" />
                <span>Check In</span>
              </button>
            ) : !todayAttendance?.checkOut ? (
              <button
                onClick={() => handleAttendanceAction("check-out")}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-xs"
              >
                <LogOut className="w-4 h-4" />
                <span>Check Out (In: {todayAttendance.checkIn})</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs sm:text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Checked In {todayAttendance.checkIn} • Out {todayAttendance.checkOut}
              </span>
            )}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      {isHr ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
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
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Pending Leaves</div>
              <div className="text-2xl font-bold text-slate-900">{pendingLeaves.length}</div>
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
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Today's Status Card */}
          <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-3">
            <div className="flex items-center lg:items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 border border-blue-100">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Today&apos;s Status</div>
                <div className="text-lg font-bold text-slate-900 leading-tight mt-0.5">
                  {todayAttendance?.checkOut
                    ? "Checked Out"
                    : todayAttendance?.checkIn
                    ? "Checked In"
                    : "Not Checked In"}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      todayAttendance?.checkOut
                        ? "bg-slate-400"
                        : todayAttendance?.checkIn
                        ? "bg-emerald-500"
                        : "bg-amber-400"
                    }`}
                  />
                  <span className="truncate">
                    {todayAttendance?.checkOut
                      ? `Checked Out at ${todayAttendance.checkOut}`
                      : todayAttendance?.checkIn
                      ? `Checked In at ${todayAttendance.checkIn}`
                      : "Tap Check In to start"}
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/attendance"
              className="flex-shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-xs font-medium text-slate-700 lg:w-full"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
              <span>Punch Details</span>
            </Link>
          </div>

          {/* Approved Leaves Card */}
          <div className="col-span-1 bg-gradient-to-br from-emerald-50/90 via-white to-white rounded-2xl border border-emerald-100 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100/80 text-emerald-600 flex items-center justify-center border border-emerald-200/70">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="w-7 h-7 rounded-full border-2 border-emerald-200 border-t-emerald-500" />
            </div>
            <div>
              <div className="text-xs text-slate-600">Approved Leaves</div>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {approvedLeaves.length}
              </div>
              <div className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-emerald-100/70 text-emerald-700 text-[11px] font-medium">
                <Check className="w-3 h-3" />
                <span>
                  {approvedDays} Day{approvedDays === 1 ? "" : "s"} Approved
                </span>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: approvedLeaves.length > 0 ? "55%" : "0%" }}
              />
            </div>
          </div>

          {/* Pending Leaves Card */}
          <div className="col-span-1 bg-gradient-to-br from-amber-50/90 via-white to-white rounded-2xl border border-amber-100 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-full bg-amber-100/80 text-amber-600 flex items-center justify-center border border-amber-200/70">
                <Send className="w-4 h-4" />
              </div>
              <div className="w-7 h-7 rounded-full border-2 border-amber-200" />
            </div>
            <div>
              <div className="text-xs text-slate-600">Pending Leaves</div>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {pendingLeaves.length}
              </div>
              <div className="inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full bg-amber-100/70 text-amber-800 text-[11px] font-medium">
                Awaiting Approval
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: pendingLeaves.length > 0 ? "45%" : "0%" }}
              />
            </div>
          </div>

          {/* Upcoming Holidays Card */}
          <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-3">
            <div className="flex items-center lg:items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0 border border-indigo-100">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Upcoming Holidays</div>
                <div className="text-lg font-bold text-slate-900 leading-tight mt-0.5">
                  {holidays.length} Holidays
                </div>
                <div className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-medium truncate max-w-full">
                  Next: {nextHolidayLabel}
                </div>
              </div>
            </div>
            <Link
              href="/holidays"
              className="flex-shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-xs font-medium text-slate-700 lg:w-full"
            >
              <CalendarDays className="w-3.5 h-3.5 text-slate-500" />
              <span>Calendar Preview</span>
            </Link>
          </div>
        </div>
      )}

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
        </>
      )}
    </AppShell>
  );
}
