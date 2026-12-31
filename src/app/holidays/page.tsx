"use client";

import React, { useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import {
  getCached,
  getSharedMe,
  invalidateCache,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";

interface HolidayItem {
  _id: string;
  name: string;
  date: string;
  type: string;
  description: string;
}

export default function HolidaysPage() {
  const [user, setUser] = useState<CurrentUser | null>(() =>
    getCached<CurrentUser>("auth:me") ?? null
  );
  const [holidays, setHolidays] = useState<HolidayItem[]>(() =>
    getCached<HolidayItem[]>("holidays:list") ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCached<HolidayItem[]>("holidays:list")
  );
  const [form, setForm] = useState({ name: "", date: "", type: "Public", description: "" });

  const load = async (force = false) => {
    const meUser = await getSharedMe<CurrentUser>();
    if (meUser) setUser(meUser);

    const cacheKey = "holidays:list";
    if (!force && isCacheFresh(cacheKey, 60_000)) {
      setLoading(false);
      return;
    }

    const res = await fetch("/api/holidays");
    if (res.ok) {
      const d = await res.json();
      const items = d.items || [];
      setHolidays(items);
      setCached(cacheKey, items);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ name: "", date: "", type: "Public", description: "" });
      invalidateCache("dashboard:");
      load(true);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/holidays?id=${id}`, { method: "DELETE" });
    invalidateCache("dashboard:");
    load(true);
  };

  const isHr = user?.role === "Admin" || user?.role === "HR";

  return (
    <AppShell breadcrumbs={[{ label: "Holidays" }]}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <CalendarDays className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Holidays</h1>
          <p className="text-xs text-slate-500">Annual company & public holiday calendar</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`${isHr ? "lg:col-span-8" : "lg:col-span-12"} bg-white rounded-xl border border-slate-200 overflow-hidden`}>
          {loading ? (
            <TableSkeleton rows={6} cols={isHr ? 5 : 4} />
          ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Holiday Name</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Description</th>
                {isHr && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {holidays.map((h) => (
                <tr key={h._id}>
                  <td className="py-3 px-4 font-semibold text-slate-800">{h.name}</td>
                  <td className="py-3 px-4 text-slate-600">{h.date}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                      {h.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{h.description}</td>
                  {isHr && (
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDelete(h._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>

        {isHr && (
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 h-fit">
            <h3 className="font-bold text-slate-800 mb-4">Add Holiday</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <input
                required
                placeholder="Holiday Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
              >
                <option value="Public">Public</option>
                <option value="Optional">Optional</option>
                <option value="Company">Company</option>
              </select>
              <input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Holiday
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
