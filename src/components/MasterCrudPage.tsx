"use client";

import React, { useEffect, useState, useCallback } from "react";
import AppShell from "@/components/AppShell";
import { Plus, Trash2 } from "lucide-react";
import { getCached, isCacheFresh, setCached } from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";

interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "number" | "select";
  options?: string[];
  required?: boolean;
}

interface MasterCrudPageProps {
  title: string;
  subtitle: string;
  endpoint: string;
  fields: FieldDef[];
  columns: { key: string; label: string }[];
}

export default function MasterCrudPage({
  title,
  subtitle,
  endpoint,
  fields,
  columns,
}: MasterCrudPageProps) {
  const cacheKey = `master:${endpoint}`;
  const [items, setItems] = useState<Record<string, unknown>[]>(() =>
    getCached<Record<string, unknown>[]>(cacheKey) ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCached<Record<string, unknown>[]>(cacheKey)
  );
  const [form, setForm] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    fields.forEach((f) => {
      init[f.key] = f.options?.[0] || "";
    });
    return init;
  });

  const load = useCallback(
    async (force = false) => {
      const cached = getCached<Record<string, unknown>[]>(cacheKey);
      if (cached) {
        setItems(cached);
        setLoading(false);
      }
      if (!force && isCacheFresh(cacheKey, 60_000)) {
        setLoading(false);
        return;
      }

      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        const next = data.items || [];
        setItems(next);
        setCached(cacheKey, next);
      }
      setLoading(false);
    },
    [endpoint, cacheKey]
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const reset: Record<string, string> = {};
      fields.forEach((f) => {
        reset[f.key] = f.options?.[0] || "";
      });
      setForm(reset);
      load(true);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${endpoint}?id=${id}`, { method: "DELETE" });
    load(true);
  };

  return (
    <AppShell breadcrumbs={[{ label: title }]}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <TableSkeleton rows={5} cols={columns.length + 1} />
          ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="py-3 px-4">
                    {c.label}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={String(item._id)} className="hover:bg-slate-50">
                  {columns.map((c) => (
                    <td key={c.key} className="py-3 px-4 text-slate-700">
                      {String(item[c.key] ?? "-")}
                    </td>
                  ))}
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDelete(String(item._id))}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 h-fit">
          <h3 className="font-bold text-slate-800 mb-4">Add New</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {f.label}
                </label>
                {f.type === "select" ? (
                  <select
                    value={form[f.key] || ""}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    {(f.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type || "text"}
                    required={f.required}
                    value={form[f.key] || ""}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                )}
              </div>
            ))}
            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Save
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
