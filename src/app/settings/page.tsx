"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Settings } from "lucide-react";
import { getCached, isCacheFresh, setCached } from "@/lib/clientCache";

const DEFAULT_COMPANY = {
  companyName: "HRMS Enterprise Pvt. Ltd.",
  companyEmail: "hr@company.com",
  phone: "+91 731 400 1234",
  address: "Vijay Nagar, Indore, Madhya Pradesh",
  currency: "INR (₹)",
  timezone: "Asia/Kolkata",
};

export default function SettingsPage() {
  const cacheKey = "settings:company";
  const [company, setCompany] = useState(() => ({
    ...DEFAULT_COMPANY,
    ...(getCached<Partial<typeof DEFAULT_COMPANY>>(cacheKey) ?? {}),
  }));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isCacheFresh(cacheKey, 60_000)) return;
    fetch("/api/settings?key=company")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.data && Object.keys(d.data).length > 0) {
          setCompany((prev) => {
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
      body: JSON.stringify({ key: "company", data: company }),
    });
    if (res.ok) {
      setCached(cacheKey, company);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <AppShell breadcrumbs={[{ label: "Settings" }]}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Company Settings</h1>
          <p className="text-xs text-slate-500">Organization profile, currency, and timezone</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl space-y-4">
        {saved && (
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">
            Settings saved successfully!
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(company).map(([key, val]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-slate-600 mb-1 capitalize">
                {key.replace(/([A-Z])/g, " $1")}
              </label>
              <input
                value={val}
                onChange={(e) => setCompany({ ...company, [key]: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
        >
          Save Settings
        </button>
      </form>
    </AppShell>
  );
}
