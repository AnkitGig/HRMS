"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { FileCheck2 } from "lucide-react";
import { getCached, isCacheFresh, setCached } from "@/lib/clientCache";

const DEFAULT_POLICY = {
  workHoursPerDay: 9,
  gracePeriodMinutes: 15,
  halfDayThresholdHours: 4.5,
  allowSelfCheckIn: true,
};

export default function AttendancePolicyPage() {
  const cacheKey = "settings:attendance_policy";
  const [policy, setPolicy] = useState(() => ({
    ...DEFAULT_POLICY,
    ...(getCached<Partial<typeof DEFAULT_POLICY>>(cacheKey) ?? {}),
  }));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isCacheFresh(cacheKey, 60_000)) return;
    fetch("/api/settings?key=attendance_policy")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.data && Object.keys(d.data).length > 0) {
          setPolicy((prev) => {
            const next = { ...prev, ...d.data };
            setCached(cacheKey, next);
            return next;
          });
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "attendance_policy", data: policy }),
    });
    if (res.ok) {
      setCached(cacheKey, policy);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <AppShell breadcrumbs={[{ label: "Attendance Policy" }]}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <FileCheck2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Attendance Policy</h1>
          <p className="text-xs text-slate-500">Define standard work hours, grace periods, and self check-in rules</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 max-w-xl space-y-4">
        {saved && (
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">
            Attendance policy saved!
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Work Hours Per Day</label>
          <input
            type="number"
            value={policy.workHoursPerDay}
            onChange={(e) => setPolicy({ ...policy, workHoursPerDay: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Grace Period (Minutes)</label>
          <input
            type="number"
            value={policy.gracePeriodMinutes}
            onChange={(e) => setPolicy({ ...policy, gracePeriodMinutes: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Half-Day Threshold (Hours)</label>
          <input
            type="number"
            step="0.5"
            value={policy.halfDayThresholdHours}
            onChange={(e) => setPolicy({ ...policy, halfDayThresholdHours: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={policy.allowSelfCheckIn}
            onChange={(e) => setPolicy({ ...policy, allowSelfCheckIn: e.target.checked })}
          />
          Allow employees to self check-in / check-out
        </label>
        <button
          type="submit"
          className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
        >
          Save Policy
        </button>
      </form>
    </AppShell>
  );
}
