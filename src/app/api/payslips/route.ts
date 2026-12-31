import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Payslip from "@/models/Payslip";
import Employee from "@/models/Employee";
import Attendance from "@/models/Attendance";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseMonthYearToYm(monthStr: string, year: number): string | null {
  const short = monthStr.trim().split(/\s+/)[0];
  const idx = SHORT_MONTHS.findIndex(
    (m) => m.toLowerCase() === short.toLowerCase()
  );
  if (idx === -1 || !year) return null;
  return `${year}-${String(idx + 1).padStart(2, "0")}`;
}

function getPaidDays(records: { status: string }[]): number {
  let days = 0;
  for (const r of records) {
    if (
      r.status === "Present" ||
      r.status === "Late" ||
      r.status === "On Leave" ||
      r.status === "Holiday"
    ) {
      days += 1;
    } else if (r.status === "Half Day") {
      days += 0.5;
    }
  }
  return days;
}

function buildPayslipData(
  employee: {
    _id: mongoose.Types.ObjectId | string;
    employeeId: string;
    name: string;
    salary: {
      monthlyGross: number;
      basicSalary: number;
      hra: number;
      conveyance: number;
      specialAllowance: number;
      pfEmployee: number;
      esi: number;
      professionalTax: number;
      tds: number;
    };
  },
  month: string,
  year: number,
  payrollPeriod: string,
  status: "Paid" | "Pending",
  paidDays: number,
  totalDaysInMonth: number
) {
  const s = employee.salary;
  const ratio =
    paidDays <= 0 ? 0 : Math.min(1, paidDays / Math.max(1, totalDaysInMonth));

  const basic = Math.round((s.basicSalary || 0) * ratio);
  const hra = Math.round((s.hra || 0) * ratio);
  const conveyance = Math.round((s.conveyance || 0) * ratio);
  const specialAllowance = Math.round((s.specialAllowance || 0) * ratio);
  const grossSalary =
    ratio === 0 ? 0 : basic + hra + conveyance + specialAllowance;

  const pf = Math.round((s.pfEmployee || 0) * ratio);
  const esi = Math.round((s.esi || 0) * ratio);
  const professionalTax = Math.round((s.professionalTax || 0) * ratio);
  const tds = Math.round((s.tds || 0) * ratio);
  const deductions = ratio === 0 ? 0 : pf + esi + professionalTax + tds;
  const netSalary = Math.max(0, grossSalary - deductions);

  return {
    employee: employee._id,
    employeeId: employee.employeeId,
    employeeName: employee.name,
    month,
    year,
    payrollPeriod,
    grossSalary,
    deductions,
    netSalary,
    earnings: {
      basic,
      hra,
      conveyance,
      specialAllowance,
    },
    deductionDetails: {
      pf,
      esi,
      professionalTax,
      tds,
    },
    status,
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = searchParams.get("year");
    const month = searchParams.get("month");
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
    } else if (employeeId) {
      filter.employeeId = employeeId;
    }
    if (year) filter.year = Number(year);
    if (month && month !== "All") filter.month = month;
    if (status && status !== "All") filter.status = status;

    const payslips = await Payslip.find(filter)
      .sort({ year: -1, createdAt: -1 })
      .limit(300)
      .lean();
    return NextResponse.json({ payslips });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || !isHrOrAdmin(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await connectDB();
    const {
      employeeId,
      month,
      year,
      payrollPeriod,
      status = "Paid",
      runAll = false,
    } = await req.json();

    if (!month || !payrollPeriod) {
      return NextResponse.json(
        { error: "Month and payroll period are required" },
        { status: 400 }
      );
    }

    const parsedYear = Number(year || new Date().getFullYear());
    const ym = parseMonthYearToYm(month, parsedYear);
    if (!ym) {
      return NextResponse.json({ error: "Invalid month format" }, { status: 400 });
    }

    const currentYm = new Date().toISOString().slice(0, 7);
    if (ym > currentYm) {
      return NextResponse.json(
        { error: "Cannot run payroll for a future month" },
        { status: 400 }
      );
    }

    const [, monthNum] = ym.split("-").map(Number);
    const totalDaysInMonth = new Date(Date.UTC(parsedYear, monthNum, 0)).getUTCDate();
    const validStatus: "Paid" | "Pending" = status === "Pending" ? "Pending" : "Paid";

    if (runAll || !employeeId) {
      const [employees, existing, monthAttendance] = await Promise.all([
        Employee.find({ status: { $ne: "Inactive" }, role: { $ne: "Admin" } }).lean(),
        Payslip.find({ month, year: parsedYear }).select("employee").lean(),
        Attendance.find({ date: { $regex: `^${ym}-` } })
          .select("employee status")
          .lean(),
      ]);

      const attByEmp = new Map<string, { status: string }[]>();
      for (const a of monthAttendance) {
        const key = String(a.employee);
        const arr = attByEmp.get(key) || [];
        arr.push({ status: a.status });
        attByEmp.set(key, arr);
      }

      const existingSet = new Set(existing.map((p) => String(p.employee)));
      const docs = employees
        .filter((e) => !existingSet.has(String(e._id)))
        .map((e) => {
          const paidDays = getPaidDays(attByEmp.get(String(e._id)) || []);
          return buildPayslipData(
            e,
            month,
            parsedYear,
            payrollPeriod,
            validStatus,
            paidDays,
            totalDaysInMonth
          );
        });

      if (docs.length > 0) {
        await Payslip.insertMany(docs);
      }

      return NextResponse.json(
        {
          generatedCount: docs.length,
          skippedCount: employees.length - docs.length,
        },
        { status: 201 }
      );
    }

    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const [existing, empAttendance] = await Promise.all([
      Payslip.findOne({
        employee: employee._id,
        month,
        year: parsedYear,
      }),
      Attendance.find({
        employee: employee._id,
        date: { $regex: `^${ym}-` },
      })
        .select("status")
        .lean(),
    ]);

    if (existing) {
      return NextResponse.json(
        { error: `Payslip already exists for ${employee.name} (${month})` },
        { status: 409 }
      );
    }

    const paidDays = getPaidDays(empAttendance);
    const payslip = await Payslip.create(
      buildPayslipData(
        employee,
        month,
        parsedYear,
        payrollPeriod,
        validStatus,
        paidDays,
        totalDaysInMonth
      )
    );

    return NextResponse.json({ payslip }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
