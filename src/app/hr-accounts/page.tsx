"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { UserCheck, Eye } from "lucide-react";
import { getCached, isCacheFresh, setCached } from "@/lib/clientCache";
import { TableSkeleton } from "@/components/Skeletons";

interface HrUser {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  role: string;
  department: string;
  designation: string;
  status: string;
}

export default function HrAccountsPage() {
  const cacheKey = "hr:accounts";
  const [accounts, setAccounts] = useState<HrUser[]>(() =>
    getCached<HrUser[]>(cacheKey) ?? []
  );
  const [loading, setLoading] = useState(() => !getCached<HrUser[]>(cacheKey));

  useEffect(() => {
    if (isCacheFresh(cacheKey, 30_000)) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetch("/api/employees?role=Admin&limit=50").then((r) => r.json()),
      fetch("/api/employees?role=HR&limit=50").then((r) => r.json()),
    ]).then(([admins, hrs]) => {
      const list = [...(admins.employees || []), ...(hrs.employees || [])];
      setAccounts(list);
      setCached(cacheKey, list);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell breadcrumbs={[{ label: "HR Management" }, { label: "HR Accounts" }]}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">HR Accounts</h1>
          <p className="text-xs text-slate-500">System administrators and HR managers</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Designation</th>
              <th className="py-3 px-4 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {accounts.map((acc) => (
              <tr key={acc._id}>
                <td className="py-3 px-4 font-semibold">{acc.employeeId}</td>
                <td className="py-3 px-4 font-medium">{acc.name}</td>
                <td className="py-3 px-4 text-slate-600">{acc.email}</td>
                <td className="py-3 px-4">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                    {acc.role}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600">{acc.designation}</td>
                <td className="py-3 px-4 text-right">
                  <Link
                    href={`/employees/${acc.employeeId}`}
                    className="inline-flex p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
    </AppShell>
  );
}
