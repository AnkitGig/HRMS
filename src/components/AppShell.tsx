"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  clearAllCache,
  getCached,
  getSharedMe,
  isCacheFresh,
  setCached,
} from "@/lib/clientCache";
import {
  LayoutDashboard,
  Users,
  UserCog,
  CalendarCheck,
  Send,
  CalendarDays,
  Layers,
  Award,
  Clock,
  SlidersHorizontal,
  FileCheck2,
  Settings,
  KeyRound,
  Search,
  Bell,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Menu,
  LogOut,
  ShieldCheck,
  UserCheck,
  IndianRupee,
  TrendingUp,
} from "lucide-react";

export interface CurrentUser {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  role: "Admin" | "HR" | "Employee";
  avatar?: string;
  designation?: string;
  department?: string;
}

interface AppShellProps {
  children: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}

// Persist session user across client-side page transitions so the sidebar never flickers
let cachedUser: CurrentUser | null = null;
let cachedPendingLeaves = 0;

export default function AppShell({ children, breadcrumbs = [] }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(cachedUser);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [hrMenuOpen, setHrMenuOpen] = useState(
    pathname.startsWith("/hr-accounts") || pathname.startsWith("/roles")
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CurrentUser[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(cachedPendingLeaves);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getSharedMe<CurrentUser>().then((u) => {
      if (u) {
        cachedUser = u;
        setUser(u);
      } else {
        cachedUser = null;
        setUser(null);
      }
    });

    const pendingKey = "nav:pendingLeaves";
    const cachedCount = getCached<number>(pendingKey);
    if (cachedCount !== undefined) {
      cachedPendingLeaves = cachedCount;
      setPendingLeavesCount(cachedCount);
    }
    if (!isCacheFresh(pendingKey, 30_000)) {
      fetch("/api/leaves?status=Pending")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.leaves) {
            cachedPendingLeaves = data.leaves.length;
            setCached(pendingKey, data.leaves.length);
            setPendingLeavesCount(data.leaves.length);
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/employees?search=${encodeURIComponent(searchQuery)}&limit=5`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.employees) setSearchResults(data.employees);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleLogout = async () => {
    cachedUser = null;
    cachedPendingLeaves = 0;
    clearAllCache();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const isHr = user?.role === "Admin" || user?.role === "HR";

  const initials = (name?: string) =>
    (name || "SA")
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const navItemClass = (active: boolean) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      active
        ? "bg-[#E8F0FE] text-[#0B2A55] font-semibold shadow-sm"
        : "text-slate-200 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen flex bg-[#F4F7FB] text-slate-800">
      {/* Mobile Drawer Backdrop (HR/Admin) */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden"
        />
      )}

      {/* Sidebar: Desktop always; Mobile only as slide-over drawer for HR/Admin */}
      <aside
        className={`${
          mobileDrawerOpen ? "fixed inset-y-0 left-0 z-50 flex w-64" : "hidden"
        } md:static md:flex ${
          sidebarOpen ? "md:w-64" : "md:w-0 md:overflow-hidden"
        } bg-[#0B2A55] text-white flex-shrink-0 transition-all duration-200 flex-col`}
      >
        <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-9 h-9 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-wide leading-none">HRMS</div>
            <div className="text-[11px] text-slate-300 mt-1 leading-tight">
              Human Resource
              <br />
              Management System
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {!user ? (
            <div className="space-y-2 px-1 py-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-9 rounded-lg bg-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              <Link href="/dashboard" className={navItemClass(pathname === "/dashboard")}>
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>

          {isHr && (
            <div>
              <button
                onClick={() => setHrMenuOpen(!hrMenuOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-3">
                  <UserCog className="w-4 h-4" />
                  <span>HR Management</span>
                </span>
                {hrMenuOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              {hrMenuOpen && (
                <div className="ml-6 mt-1 space-y-1 border-l border-white/15 pl-3">
                  <Link
                    href="/hr-accounts"
                    className={navItemClass(pathname === "/hr-accounts")}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>HR Accounts</span>
                  </Link>
                  <Link href="/roles" className={navItemClass(pathname === "/roles")}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Roles & Permissions</span>
                  </Link>
                </div>
              )}
            </div>
          )}

          {isHr ? (
            <Link
              href="/employees"
              className={navItemClass(pathname.startsWith("/employees"))}
            >
              <Users className="w-4 h-4" />
              <span>Employees</span>
            </Link>
          ) : (
            user && (
              <Link
                href={`/employees/${user.employeeId}`}
                className={navItemClass(pathname.startsWith("/employees"))}
              >
                <Users className="w-4 h-4" />
                <span>My Profile</span>
              </Link>
            )
          )}

          <Link href="/attendance" className={navItemClass(pathname === "/attendance")}>
            <CalendarCheck className="w-4 h-4" />
            <span>Attendance</span>
          </Link>

          <Link href="/leaves" className={navItemClass(pathname === "/leaves")}>
            <Send className="w-4 h-4" />
            <span>Leave Requests</span>
          </Link>

          <Link href="/holidays" className={navItemClass(pathname === "/holidays")}>
            <CalendarDays className="w-4 h-4" />
            <span>Holidays</span>
          </Link>

          <Link
            href="/performance"
            className={navItemClass(pathname === "/performance")}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Performance</span>
          </Link>

          {isHr && (
            <>
              <Link
                href="/payroll"
                className={navItemClass(pathname === "/payroll")}
              >
                <IndianRupee className="w-4 h-4" />
                <span>Payroll</span>
              </Link>
              <Link
                href="/departments"
                className={navItemClass(pathname === "/departments")}
              >
                <Layers className="w-4 h-4" />
                <span>Departments</span>
              </Link>
              <Link
                href="/designations"
                className={navItemClass(pathname === "/designations")}
              >
                <Award className="w-4 h-4" />
                <span>Designations</span>
              </Link>
              <Link href="/shifts" className={navItemClass(pathname === "/shifts")}>
                <Clock className="w-4 h-4" />
                <span>Shifts</span>
              </Link>
              <Link
                href="/leave-types"
                className={navItemClass(pathname === "/leave-types")}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Leave Types</span>
              </Link>
              <Link
                href="/attendance-policy"
                className={navItemClass(pathname === "/attendance-policy")}
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Attendance Policy</span>
              </Link>
              <Link href="/settings" className={navItemClass(pathname === "/settings")}>
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </Link>
            </>
          )}

          <Link href="/password" className={navItemClass(pathname === "/password")}>
            <KeyRound className="w-4 h-4" />
            <span>Password</span>
          </Link>
            </>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden md:inline-flex p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              title="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            {isHr ? (
              <button
                onClick={() => setMobileDrawerOpen(true)}
                className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                title="Open Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            ) : (
              <Link href="/dashboard" className="md:hidden flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#0B2A55] text-white flex items-center justify-center">
                  <Users className="w-4 h-4 text-blue-300" />
                </div>
                <span className="font-bold text-[#0B2A55] text-base tracking-tight">
                  HRMS
                </span>
              </Link>
            )}
            <nav className="hidden sm:flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-600">
                {isHr ? "Admin" : "Employee"}
              </span>
              {breadcrumbs.map((bc, idx) => (
                <React.Fragment key={idx}>
                  <span className="text-slate-300">/</span>
                  {bc.href ? (
                    <Link href={bc.href} className="hover:text-blue-600">
                      {bc.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-800">{bc.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          {/* Search Bar */}
          {isHr && (
            <div className="relative flex-1 max-w-md hidden md:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email or employee ID..."
                className="w-full pl-10 pr-16 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                Ctrl + K
              </span>

              {showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                  {searchResults.map((emp) => (
                    <button
                      key={emp._id}
                      onMouseDown={() => {
                        setSearchQuery("");
                        router.push(`/employees/${emp.employeeId}`);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between border-b last:border-b-0 border-slate-100"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800">{emp.name}</div>
                        <div className="text-xs text-slate-500">
                          {emp.employeeId} • {emp.department}
                        </div>
                      </div>
                      <span className="text-xs text-blue-600 font-medium">View</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            <Link
              href="/leaves"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              title="Leave Requests"
            >
              <Bell className="w-5 h-5" />
              {pendingLeavesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingLeavesCount}
                </span>
              )}
            </Link>
            <Link
              href="/holidays"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              title="Holidays & Info"
            >
              <HelpCircle className="w-5 h-5" />
            </Link>

            <div className="relative pl-3 border-l border-slate-200">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2.5 text-left"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center">
                    {initials(user?.name)}
                  </div>
                )}
                <div className="hidden sm:block">
                  <div className="text-sm font-semibold text-slate-800 leading-tight">
                    {user?.name || "Loading..."}
                  </div>
                  <div className="text-xs text-slate-500">
                    {user?.employeeId || ""} • {user?.role || ""}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30">
                  {user && (
                    <Link
                      href={`/employees/${user.employeeId}`}
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      My Profile
                    </Link>
                  )}
                  <Link
                    href="/performance"
                    onClick={() => setShowUserMenu(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Performance
                  </Link>
                  <Link
                    href="/password"
                    onClick={() => setShowUserMenu(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Change Password
                  </Link>
                  <hr className="my-1 border-slate-100" />
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className={`flex-1 p-4 md:p-6 ${user && !isHr ? "pb-24 md:pb-6" : ""}`}>
          {children}
        </main>
      </div>

      {/* Mobile App Bottom Navigation (Employee) */}
      {user && !isHr && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
        >
          <div className="grid grid-cols-5 h-16 px-1">
            {[
              {
                href: "/dashboard",
                label: "Home",
                icon: LayoutDashboard,
                active: pathname === "/dashboard",
              },
              {
                href: "/attendance",
                label: "Attendance",
                icon: CalendarCheck,
                active: pathname === "/attendance",
              },
              {
                href: "/leaves",
                label: "Leaves",
                icon: Send,
                active: pathname === "/leaves",
              },
              {
                href: "/holidays",
                label: "Holidays",
                icon: CalendarDays,
                active: pathname === "/holidays",
              },
              {
                href: `/employees/${user.employeeId}`,
                label: "Profile",
                icon: Users,
                active: pathname.startsWith("/employees"),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                    item.active
                      ? "text-[#0B2A55] font-semibold"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {item.active && (
                    <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#0B2A55]" />
                  )}
                  <div
                    className={`p-1.5 rounded-xl transition-colors ${
                      item.active ? "bg-blue-50 text-[#0B2A55]" : ""
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="leading-none">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
