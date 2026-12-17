"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Lock, Mail, ArrowRight, Database } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      router.push(data.user.role === "Employee" ? "/dashboard" : "/employees");
    } catch {
      setError("Network error while signing in");
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setError("");
    setInfo("Seeding MongoDB with sample HR & Employee records...");
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setInfo(data.message || "Seeded successfully! Use demo credentials below.");
      } else {
        setError(data.error || "Seed failed");
      }
    } catch {
      setError("Could not connect to MongoDB");
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password@123");
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FB]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#0B2A55] text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
            <Users className="w-6 h-6 text-blue-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-wide">HRMS</h1>
            <p className="text-xs text-slate-300">Human Resource Management System</p>
          </div>
        </div>

        <div className="space-y-6 max-w-md">
          <h2 className="text-4xl font-bold leading-tight">
            Streamline your workforce, payroll & leave operations.
          </h2>
          <p className="text-slate-300 text-base leading-relaxed">
            Unified portal for HR Administrators and Employees with MongoDB persistence,
            Cloudinary document & avatar storage, and automated SMTP email notifications.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-white/10 rounded-xl p-4 border border-white/10">
              <div className="text-2xl font-bold">HR Portal</div>
              <div className="text-xs text-slate-300 mt-1">
                Directory, Leaves, Attendance, Payroll & Policies
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-4 border border-white/10">
              <div className="text-2xl font-bold">Employee</div>
              <div className="text-xs text-slate-300 mt-1">
                Self-Service Check-in, Leave Apply & PDF Payslips
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          HRMS Enterprise • Next.js + MongoDB + Cloudinary + SMTP
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Sign in to HRMS</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your company email or Employee ID to continue
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-700">
              {info}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email or Employee ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com or EMP1001"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span>{loading ? "Signing in..." : "Sign In"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Demo Accounts
              </span>
              <button
                type="button"
                onClick={handleSeed}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Seed Demo Data</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("admin@company.com")}
                className="p-2.5 text-left rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
              >
                <div className="text-xs font-semibold text-slate-800">Admin / HR</div>
                <div className="text-[11px] text-slate-500 truncate">admin@company.com</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("test.user@company.com")}
                className="p-2.5 text-left rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
              >
                <div className="text-xs font-semibold text-slate-800">Employee</div>
                <div className="text-[11px] text-slate-500 truncate">test.user@company.com</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
