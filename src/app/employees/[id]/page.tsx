"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { downloadEmployeeProfilePdf, downloadPayslipPdf } from "@/lib/pdf";
import { getCached, isCacheFresh, setCached } from "@/lib/clientCache";
import { ProfileSkeleton } from "@/components/Skeletons";
import {
  ArrowLeft,
  Pencil,
  Download,
  ChevronDown,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Building2,
  LayoutGrid,
  CalendarCheck,
  Send,
  IndianRupee,
  FileText,
  User,
  Laptop,
  History,
  Eye,
  Upload,
  Plus,
  RotateCcw,
} from "lucide-react";

interface EmployeeDetail {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  department: string;
  designation: string;
  shift: string;
  employmentType: string;
  status: string;
  joiningDate: string;
  location: string;
  role: string;
  personalInfo: Record<string, string>;
  leaveBalance: {
    cl: { total: number; used: number };
    el: { total: number; used: number };
    sl: { total: number; used: number };
    pl: { total: number; used: number };
  };
  salary: {
    annualCtc: number;
    monthlyGross: number;
    basicSalary: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
    pfEmployee: number;
    esi: number;
    professionalTax: number;
    tds: number;
    nextPayDate: string;
  };
  documents: {
    _id: string;
    title: string;
    category: string;
    url: string;
    uploadedAt: string;
  }[];
  assets: {
    _id: string;
    assetName: string;
    assetCode: string;
    category: string;
    assignedDate: string;
    status: string;
  }[];
  activityLogs: {
    _id: string;
    action: string;
    description: string;
    performedBy: string;
    timestamp: string;
  }[];
}

interface LeaveItem {
  _id: string;
  leaveType: string;
  leaveCode: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

interface PayslipItem {
  _id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  year: number;
  payrollPeriod: string;
  grossSalary: number;
  deductions: number;
  netSalary: number;
  earnings: {
    basic: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
  };
  deductionDetails: {
    pf: number;
    esi: number;
    professionalTax: number;
    tds: number;
  };
  status: string;
  generatedAt: string;
}

interface AttendanceItem {
  _id: string;
  date: string;
  checkIn: string;
  checkOut: string;
  workHours: number;
  status: string;
}

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const empCacheKey = params?.id ? `employee:detail:${params.id}` : "";
  const cachedDetail = empCacheKey
    ? getCached<{
        employee: EmployeeDetail;
        leaves: LeaveItem[];
        payslips: PayslipItem[];
        attendance: AttendanceItem[];
      }>(empCacheKey)
    : undefined;

  const [employee, setEmployee] = useState<EmployeeDetail | null>(
    cachedDetail?.employee ?? null
  );
  const [leaves, setLeaves] = useState<LeaveItem[]>(cachedDetail?.leaves ?? []);
  const [payslips, setPayslips] = useState<PayslipItem[]>(
    cachedDetail?.payslips ?? []
  );
  const [attendance, setAttendance] = useState<AttendanceItem[]>(
    cachedDetail?.attendance ?? []
  );
  const [activeTab, setActiveTab] = useState<
    "Overview" | "Attendance" | "Leaves" | "Salary" | "Documents" | "Personal Info" | "Assets" | "Activity Logs"
  >("Leaves");
  const [salarySubTab, setSalarySubTab] = useState<
    "Salary Details" | "Payslips" | "Salary History" | "CTC Details"
  >("Payslips");
  const [leaveFilter, setLeaveFilter] = useState("All");
  const [attendanceMonth, setAttendanceMonth] = useState("");
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState("All");
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipItem | null>(null);
  const [toast, setToast] = useState("");

  // Apply Leave Form
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "Casual Leave (CL)",
    fromDate: "2026-12-10",
    toDate: "2026-12-10",
    reason: "",
  });

  // Document Upload Form
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState("Identity Proof");
  const [uploading, setUploading] = useState(false);

  // Personal Info Form
  const [personalForm, setPersonalForm] = useState<Record<string, string>>(
    () => (cachedDetail?.employee?.personalInfo as Record<string, string>) || {}
  );

  const loadData = useCallback(
    async (force = false) => {
      if (!params?.id) return;
      const key = `employee:detail:${params.id}`;
      const cached = getCached<{
        employee: EmployeeDetail;
        leaves: LeaveItem[];
        payslips: PayslipItem[];
        attendance: AttendanceItem[];
      }>(key);
      if (cached) {
        setEmployee(cached.employee);
        setLeaves(cached.leaves);
        setPayslips(cached.payslips);
        setAttendance(cached.attendance);
        setPersonalForm(cached.employee.personalInfo || {});
        if (cached.payslips?.length) {
          setSelectedPayslip(cached.payslips[0]);
        }
      }

      if (!force && isCacheFresh(key, 20_000)) return;

      const res = await fetch(`/api/employees/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setEmployee(data.employee);
        setLeaves(data.leaves || []);
        setPayslips(data.payslips || []);
        setAttendance(data.attendance || []);
        setPersonalForm(data.employee.personalInfo || {});
        if (data.payslips?.length) {
          setSelectedPayslip(data.payslips[0]);
        }
        setCached(key, {
          employee: data.employee,
          leaves: data.leaves || [],
          payslips: data.payslips || [],
          attendance: data.attendance || [],
        });
      }
    },
    [params?.id]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const calcDays = (from: string, to: string) => {
    if (!from || !to) return 1;
    const diff = Math.abs(new Date(to).getTime() - new Date(from).getTime());
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    const res = await fetch("/api/leaves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: employee.employeeId,
        ...leaveForm,
      }),
    });
    if (res.ok) {
      showToastMsg("Leave applied & HR notified via SMTP");
      setLeaveForm({ ...leaveForm, reason: "" });
      loadData();
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !employee) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "hrmss/avatars");
    fd.append("resourceType", "image");
    const up = await fetch("/api/upload", { method: "POST", body: fd });
    if (up.ok) {
      const { url, publicId } = await up.json();
      await fetch(`/api/employees/${employee._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: url, avatarPublicId: publicId }),
      });
      showToastMsg("Profile photo updated on Cloudinary");
      loadData();
    }
    setUploading(false);
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !employee) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "hrmss/documents");
    const up = await fetch("/api/upload", { method: "POST", body: fd });
    if (up.ok) {
      const { url, publicId } = await up.json();
      await fetch(`/api/employees/${employee._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addDocument: {
            title: docTitle || file.name,
            category: docCategory,
            url,
            publicId,
          },
        }),
      });
      setDocTitle("");
      showToastMsg("Document uploaded to Cloudinary");
      loadData();
    }
    setUploading(false);
  };

  const handleSavePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    const res = await fetch(`/api/employees/${employee._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personalInfo: personalForm }),
    });
    if (res.ok) {
      showToastMsg("Personal information saved");
      loadData();
    }
  };

  if (!employee) {
    return (
      <AppShell breadcrumbs={[{ label: "Employees", href: "/employees" }, { label: "Loading..." }]}>
        <ProfileSkeleton />
      </AppShell>
    );
  }

  const totalDeductions =
    employee.salary.pfEmployee +
    employee.salary.esi +
    employee.salary.professionalTax +
    employee.salary.tds;
  const netSalary = employee.salary.monthlyGross - totalDeductions;

  const filteredLeaves =
    leaveFilter === "All"
      ? leaves
      : leaves.filter((l) => l.leaveType === leaveFilter);

  const initials = employee.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const tabs: { key: typeof activeTab; icon: React.ReactNode }[] = [
    { key: "Overview", icon: <LayoutGrid className="w-4 h-4" /> },
    { key: "Attendance", icon: <CalendarCheck className="w-4 h-4" /> },
    { key: "Leaves", icon: <Send className="w-4 h-4" /> },
    { key: "Salary", icon: <IndianRupee className="w-4 h-4" /> },
    { key: "Documents", icon: <FileText className="w-4 h-4" /> },
    { key: "Personal Info", icon: <User className="w-4 h-4" /> },
    { key: "Assets", icon: <Laptop className="w-4 h-4" /> },
    { key: "Activity Logs", icon: <History className="w-4 h-4" /> },
  ];

  return (
    <AppShell
      breadcrumbs={[
        { label: "Employees", href: "/employees" },
        { label: "Employee Details" },
      ]}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0B2A55] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/employees")}
            className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Employee Details</h1>
            <p className="text-xs text-slate-500">
              Complete information, employment details, attendance, leaves and salary of the employee.
            </p>
          </div>
        </div>
      </div>

      {/* Employee Profile Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
            <label className="relative group cursor-pointer flex-shrink-0">
              {employee.avatar ? (
                <img
                  src={employee.avatar}
                  alt={employee.name}
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-blue-100 text-blue-700 text-2xl font-bold flex items-center justify-center">
                  {initials}
                </div>
              )}
              <span className="absolute inset-0 bg-black/40 text-white text-[10px] font-medium rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                {uploading ? "..." : "Change"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold text-slate-900">{employee.name}</h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    {employee.status}
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab("Personal Info")}
                  className="flex-shrink-0 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="text-sm text-slate-500 mt-0.5">
                {employee.designation} <span className="mx-1.5 text-slate-300">|</span>{" "}
                <span className="font-semibold text-slate-700">{employee.employeeId}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {employee.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {employee.phone || "-"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {employee.location || "-"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-6 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-8">
            <div className="flex items-start gap-2">
              <div className="hidden sm:block p-2 rounded-lg bg-slate-50 text-slate-500">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs text-slate-400">Join Date</div>
                <div className="text-xs sm:text-sm font-semibold text-slate-800">
                  {new Date(employee.joiningDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="hidden sm:block p-2 rounded-lg bg-slate-50 text-slate-500">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs text-slate-400 truncate">Employment</div>
                <div className="text-xs sm:text-sm font-semibold text-slate-800">
                  {employee.employmentType}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="hidden sm:block p-2 rounded-lg bg-slate-50 text-slate-500">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs text-slate-400">Department</div>
                <div className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                  {employee.department}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden border-t border-slate-100 mt-5 pt-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === t.key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.icon}
              <span>{t.key}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB: LEAVES (Image 2) */}
      {activeTab === "Leaves" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 8 cols */}
          <div className="lg:col-span-8 space-y-5">
            {/* Leave Balance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1 h-5 bg-blue-600 rounded-full" />
                  <h3 className="text-base font-bold text-slate-800">
                    Leave Balance (Current Year: 2026)
                  </h3>
                </div>
                <span className="px-3 py-1 border border-slate-200 rounded-lg text-xs font-medium text-slate-600">
                  2026
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    label: "Casual Leave (CL)",
                    data: employee.leaveBalance.cl,
                    bg: "bg-emerald-50/70 border-emerald-100",
                    badge: "bg-emerald-100 text-emerald-700",
                  },
                  {
                    label: "Earned Leave (EL)",
                    data: employee.leaveBalance.el,
                    bg: "bg-sky-50/70 border-sky-100",
                    badge: "bg-sky-100 text-sky-700",
                  },
                  {
                    label: "Sick Leave (SL)",
                    data: employee.leaveBalance.sl,
                    bg: "bg-violet-50/70 border-violet-100",
                    badge: "bg-violet-100 text-violet-700",
                  },
                  {
                    label: "Personal Leave (PL)",
                    data: employee.leaveBalance.pl,
                    bg: "bg-amber-50/70 border-amber-100",
                    badge: "bg-amber-100 text-amber-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-xl border p-4 ${item.bg}`}
                  >
                    <div className="text-2xl font-bold text-slate-900">
                      {item.data.total}
                    </div>
                    <div className="text-xs font-medium text-slate-600 mt-0.5">
                      {item.label}
                    </div>
                    <span
                      className={`inline-block mt-2.5 px-2.5 py-0.5 rounded-md text-xs font-semibold ${item.badge}`}
                    >
                      Balance: {Math.max(0, item.data.total - item.data.used)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Leave History */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1 h-5 bg-blue-600 rounded-full" />
                  <h3 className="text-base font-bold text-slate-800">Leave History</h3>
                </div>
                <select
                  value={leaveFilter}
                  onChange={(e) => setLeaveFilter(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium bg-white"
                >
                  <option value="All">All Leave Types</option>
                  <option value="Casual Leave (CL)">Casual Leave (CL)</option>
                  <option value="Earned Leave (EL)">Earned Leave (EL)</option>
                  <option value="Sick Leave (SL)">Sick Leave (SL)</option>
                  <option value="Personal Leave (PL)">Personal Leave (PL)</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Leave Type</th>
                      <th className="py-2.5 px-3">From Date</th>
                      <th className="py-2.5 px-3">To Date</th>
                      <th className="py-2.5 px-3">Duration</th>
                      <th className="py-2.5 px-3">Reason</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No leave history found.
                        </td>
                      </tr>
                    ) : (
                      filteredLeaves.map((l, idx) => (
                        <tr key={l._id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                          <td className="py-3 px-3">
                            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700">
                              {l.leaveType}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-600">{l.fromDate}</td>
                          <td className="py-3 px-3 text-slate-600">{l.toDate}</td>
                          <td className="py-3 px-3 text-slate-700 font-medium">
                            {l.days} Day{l.days > 1 ? "s" : ""}
                          </td>
                          <td className="py-3 px-3 text-slate-600">{l.reason}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                l.status === "Approved"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : l.status === "Rejected"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {l.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right 4 cols */}
          <div className="lg:col-span-4 space-y-5">
            {/* Apply Leave Form */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-1 h-5 bg-blue-600 rounded-full" />
                <h3 className="text-base font-bold text-slate-800">Apply Leave</h3>
              </div>

              <form onSubmit={handleApplyLeave} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Leave Type *
                  </label>
                  <select
                    value={leaveForm.leaveType}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, leaveType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="Casual Leave (CL)">Casual Leave (CL)</option>
                    <option value="Earned Leave (EL)">Earned Leave (EL)</option>
                    <option value="Sick Leave (SL)">Sick Leave (SL)</option>
                    <option value="Personal Leave (PL)">Personal Leave (PL)</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      From Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={leaveForm.fromDate}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, fromDate: e.target.value })
                      }
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      To Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={leaveForm.toDate}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, toDate: e.target.value })
                      }
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      No. of Days
                    </label>
                    <div className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700">
                      {calcDays(leaveForm.fromDate, leaveForm.toDate)} Day
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Reason / Remarks *
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={250}
                    value={leaveForm.reason}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, reason: e.target.value })
                    }
                    placeholder="Enter reason for leave..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setLeaveForm({ ...leaveForm, reason: "" })}
                    className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Apply Leave
                  </button>
                </div>
              </form>
            </div>

            {/* Upcoming Leaves */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-1 h-5 bg-blue-600 rounded-full" />
                <h3 className="text-base font-bold text-slate-800">Upcoming Leaves</h3>
              </div>
              <div className="space-y-2.5">
                {leaves.slice(0, 2).map((l) => (
                  <div
                    key={l._id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-800">
                        {l.leaveType}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {l.fromDate} - {l.toDate} ({l.days} Day{l.days > 1 ? "s" : ""})
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-600">
                      {l.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SALARY (Image 3) */}
      {activeTab === "Salary" && (
        <div className="space-y-4 sm:space-y-5">
          {/* 5 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {[
              {
                label: "Current CTC (Annual)",
                val: `₹ ${employee.salary.annualCtc.toLocaleString("en-IN")}`,
              },
              {
                label: "Monthly Gross",
                val: `₹ ${employee.salary.monthlyGross.toLocaleString("en-IN")}`,
              },
              {
                label: "Total Deductions",
                val: `₹ ${totalDeductions.toLocaleString("en-IN")}`,
              },
              {
                label: "Net Salary (In-hand)",
                val: `₹ ${netSalary.toLocaleString("en-IN")}`,
              },
              {
                label: "Next Pay Date",
                val: employee.salary.nextPayDate,
                dot: true,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-xs relative"
              >
                {card.dot && (
                  <span className="absolute top-3.5 right-3.5 w-1.5 h-1.5 rounded-full bg-red-500" />
                )}
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                  {card.label}
                </div>
                <div className="text-base sm:text-xl font-bold text-slate-900 mt-1">
                  {card.val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Payslips Table */}
            <div className="order-2 lg:order-1 lg:col-span-8 bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-4 border-b border-slate-200 mb-4 overflow-x-auto whitespace-nowrap">
                {(["Salary Details", "Payslips", "Salary History", "CTC Details"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      onClick={() => setSalarySubTab(st)}
                      className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors flex-shrink-0 ${
                        salarySubTab === st
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-slate-500"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              {/* Mobile Compact Payslips List */}
              <div className="md:hidden divide-y divide-slate-100">
                {payslips.map((p) => (
                  <div
                    key={p._id}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800">
                        {p.month}{" "}
                        <span className="font-normal text-slate-400 ml-1">
                          {p.payrollPeriod}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-bold text-slate-900">
                        ₹ {p.netSalary.toLocaleString("en-IN")}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700">
                        {p.status}
                      </span>
                      <button
                        onClick={() => setSelectedPayslip(p)}
                        className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                        title="View Breakdown"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => downloadPayslipPdf(p)}
                        className="p-1 rounded-md text-blue-600 hover:bg-blue-50"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Full Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Month</th>
                      <th className="py-2.5 px-3">Payroll Period</th>
                      <th className="py-2.5 px-3">Gross Salary</th>
                      <th className="py-2.5 px-3">Deductions</th>
                      <th className="py-2.5 px-3">Net Salary</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payslips.map((p, idx) => (
                      <tr key={p._id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3 font-medium text-slate-800">{p.month}</td>
                        <td className="py-3 px-3 text-slate-600">{p.payrollPeriod}</td>
                        <td className="py-3 px-3">
                          ₹ {p.grossSalary.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3">
                          ₹ {p.deductions.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          ₹ {p.netSalary.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedPayslip(p)}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                              title="View Breakdown"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => downloadPayslipPdf(p)}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Salary Breakdown + Latest Payslip */}
            <div className="order-1 lg:order-2 lg:col-span-4 space-y-4 sm:space-y-5">
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-1 h-5 bg-blue-600 rounded-full" />
                  <h3 className="text-base font-bold text-slate-800">
                    Salary Breakdown ({selectedPayslip?.month || "Dec 2026"})
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-emerald-100 overflow-hidden">
                    <div className="bg-emerald-50 px-3 py-2 font-bold text-emerald-800 flex justify-between">
                      <span>Earnings</span>
                      <span>
                        ₹{" "}
                        {(
                          selectedPayslip?.grossSalary || employee.salary.monthlyGross
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="p-3 space-y-2 text-slate-600">
                      <div className="flex justify-between">
                        <span>Basic Salary</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.basicSalary.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>HRA</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.hra.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Conveyance</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.conveyance.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Special Allow.</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.specialAllowance.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-red-100 overflow-hidden">
                    <div className="bg-red-50 px-3 py-2 font-bold text-red-800 flex justify-between">
                      <span>Deductions</span>
                      <span>₹ {totalDeductions.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="p-3 space-y-2 text-slate-600">
                      <div className="flex justify-between">
                        <span>PF (Employee)</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.pfEmployee.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>ESI</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.esi.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Prof. Tax</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.professionalTax.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>TDS</span>
                        <span className="font-semibold text-slate-800">
                          ₹ {employee.salary.tds.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {selectedPayslip && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-1 h-5 bg-blue-600 rounded-full" />
                    <h3 className="text-base font-bold text-slate-800">Latest Payslip</h3>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-800">
                        Payslip - {selectedPayslip.month}
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedPayslip.payrollPeriod}
                      </div>
                    </div>
                    <button
                      onClick={() => downloadPayslipPdf(selectedPayslip)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-800">Employment Summary</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-slate-400">Department</div>
                <div className="font-medium">{employee.department}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Designation</div>
                <div className="font-medium">{employee.designation}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Shift</div>
                <div className="font-medium">{employee.shift}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Role</div>
                <div className="font-medium">{employee.role}</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-800">Recent Activity</h3>
            <div className="space-y-2">
              {(employee.activityLogs || []).slice(0, 4).map((log) => (
                <div key={log._id} className="text-xs border-b border-slate-100 pb-2">
                  <div className="font-semibold text-slate-800">{log.action}</div>
                  <div className="text-slate-500">{log.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ATTENDANCE */}
      {activeTab === "Attendance" && (() => {
        const filteredAttendance = attendance.filter((a) => {
          const matchesMonth = attendanceMonth
            ? a.date.startsWith(attendanceMonth)
            : true;
          const matchesStatus =
            attendanceStatusFilter === "All"
              ? true
              : a.status === attendanceStatusFilter;
          return matchesMonth && matchesStatus;
        });

        const presentCount = filteredAttendance.filter(
          (a) => a.status === "Present" || a.status === "Late"
        ).length;
        const absentCount = filteredAttendance.filter(
          (a) => a.status === "Absent"
        ).length;
        const onLeaveCount = filteredAttendance.filter(
          (a) => a.status === "On Leave"
        ).length;
        const totalHours =
          Math.round(
            filteredAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0) * 10
          ) / 10;

        const attStatusColor = (status: string) => {
          switch (status) {
            case "Absent":
              return "bg-red-50 text-red-700";
            case "On Leave":
              return "bg-amber-50 text-amber-700";
            case "Holiday":
              return "bg-indigo-50 text-indigo-700";
            case "Half Day":
            case "Late":
              return "bg-orange-50 text-orange-700";
            default:
              return "bg-emerald-50 text-emerald-700";
          }
        };

        return (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-slate-800">Attendance Logs</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {attendanceMonth
                    ? `Showing logs for ${attendanceMonth}`
                    : "Showing all months"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="month"
                  value={attendanceMonth}
                  onChange={(e) => setAttendanceMonth(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700"
                />
                <select
                  value={attendanceStatusFilter}
                  onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700"
                >
                  <option value="All">All Status</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Holiday">Holiday</option>
                  <option value="Late">Late</option>
                </select>
                {(attendanceMonth || attendanceStatusFilter !== "All") && (
                  <button
                    onClick={() => {
                      setAttendanceMonth("");
                      setAttendanceStatusFilter("All");
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mb-4 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                Records: <strong>{filteredAttendance.length}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
                Present: <strong>{presentCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-medium">
                Absent: <strong>{absentCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-medium">
                On Leave: <strong>{onLeaveCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-medium">
                Total Hours: <strong>{totalHours} hrs</strong>
              </span>
            </div>

            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Check In</th>
                  <th className="py-2.5 px-3">Check Out</th>
                  <th className="py-2.5 px-3">Hours</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No attendance records found for the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-50">
                      <td className="py-3 px-3">{a.date}</td>
                      <td className="py-3 px-3">{a.checkIn || "-"}</td>
                      <td className="py-3 px-3">{a.checkOut || "-"}</td>
                      <td className="py-3 px-3">{a.workHours} hrs</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${attStatusColor(
                            a.status
                          )}`}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* TAB: DOCUMENTS (Cloudinary) */}
      {activeTab === "Documents" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Document Title
                </label>
                <input
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. PAN Card / Offer Letter"
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="Identity Proof">Identity Proof</option>
                  <option value="Offer & Contract">Offer & Contract</option>
                  <option value="Education">Education</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold cursor-pointer inline-flex items-center gap-2">
                <Upload className="w-4 h-4" />
                <span>{uploading ? "Uploading..." : "Upload to Cloudinary"}</span>
                <input type="file" onChange={handleDocumentUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(employee.documents || []).map((doc) => (
              <div
                key={doc._id}
                className="p-4 rounded-xl border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">{doc.title}</div>
                  <div className="text-xs text-slate-500">{doc.category}</div>
                </div>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PERSONAL INFO */}
      {activeTab === "Personal Info" && (
        <form
          onSubmit={handleSavePersonalInfo}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
        >
          <h3 className="font-bold text-slate-800">Personal & Bank Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ["dob", "Date of Birth"],
              ["gender", "Gender"],
              ["bloodGroup", "Blood Group"],
              ["address", "Address"],
              ["emergencyContactName", "Emergency Contact"],
              ["emergencyContactPhone", "Emergency Phone"],
              ["panNumber", "PAN Number"],
              ["bankName", "Bank Name"],
              ["accountNumber", "Account Number"],
              ["ifscCode", "IFSC Code"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {label}
                </label>
                <input
                  value={personalForm[key] || ""}
                  onChange={(e) =>
                    setPersonalForm({ ...personalForm, [key]: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
          >
            Save Personal Info
          </button>
        </form>
      )}

      {/* TAB: ASSETS */}
      {activeTab === "Assets" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Assigned Assets</h3>
            <button
              onClick={async () => {
                const assetName = prompt("Asset Name (e.g. MacBook Air M3):");
                const assetCode = prompt("Asset Code (e.g. AST-2026):");
                if (!assetName || !assetCode) return;
                await fetch(`/api/employees/${employee._id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    addAsset: {
                      assetName,
                      assetCode,
                      category: "Hardware",
                      status: "Assigned",
                    },
                  }),
                });
                loadData();
              }}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Asset
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(employee.assets || []).map((asset) => (
              <div
                key={asset._id}
                className="p-4 rounded-xl border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">
                    {asset.assetName}
                  </div>
                  <div className="text-xs text-slate-500">
                    {asset.assetCode} • {asset.category}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                  {asset.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY LOGS */}
      {activeTab === "Activity Logs" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-bold text-slate-800">Activity Logs</h3>
          {(employee.activityLogs || []).map((log) => (
            <div
              key={log._id}
              className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-semibold text-slate-800">{log.action}</div>
                <div className="text-slate-500">{log.description}</div>
              </div>
              <div className="text-right text-slate-400">
                <div>{log.performedBy}</div>
                <div>{new Date(log.timestamp).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
