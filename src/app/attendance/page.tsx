"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { CalendarCheck, LogIn, LogOut } from "lucide-react";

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

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [dateFilter, setDateFilter] = useState("");
  const [toast, setToast] = useState("");

  const loadAttendance = async () => {
    const url = dateFilter ? `/api/attendance?date=${dateFilter}` : "/api/attendance";
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records || []);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [dateFilter]);

  const markAction = async (action: "check-in" | "check-out") => {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setToast(action === "check-in" ? "Checked in!" : "Checked out!");
      setTimeout(() => setToast(""), 3000);
      loadAttendance();
    }
  };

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
            <p className="text-xs text-slate-500">Daily check-in/out logs and shift tracking</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
          <button
            onClick={() => markAction("check-in")}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
          >
            <LogIn className="w-4 h-4" />
            Check In
          </button>
          <button
            onClick={() => markAction("check-out")}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Check Out
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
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
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  No attendance records found.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-700">{r.employeeId}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">{r.employeeName}</td>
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
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
