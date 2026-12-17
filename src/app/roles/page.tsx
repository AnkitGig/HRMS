"use client";

import React from "react";
import AppShell from "@/components/AppShell";
import { ShieldCheck, Check } from "lucide-react";

const ROLES = [
  {
    name: "Admin",
    description: "Full system access including HR accounts, settings, payroll, and employee lifecycle.",
    permissions: ["Manage Employees", "Approve Leaves", "Manage Payroll", "System Settings", "HR Accounts"],
  },
  {
    name: "HR",
    description: "Manage employees, attendance, leave approvals, holidays, departments, and payslips.",
    permissions: ["Manage Employees", "Approve Leaves", "Manage Payroll", "Holidays & Shifts"],
  },
  {
    name: "Employee",
    description: "Self-service access to profile, daily check-in/out, leave applications, and payslip PDFs.",
    permissions: ["View Own Profile", "Check In / Out", "Apply Leave", "Download Payslips"],
  },
];

export default function RolesPage() {
  return (
    <AppShell breadcrumbs={[{ label: "HR Management" }, { label: "Roles & Permissions" }]}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Roles & Permissions</h1>
          <p className="text-xs text-slate-500">Role-based access control matrix for HR & Employees</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {ROLES.map((r) => (
          <div key={r.name} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{r.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{r.description}</p>
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100">
              {r.permissions.map((p) => (
                <div key={p} className="flex items-center gap-2 text-xs text-slate-700">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{p}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
