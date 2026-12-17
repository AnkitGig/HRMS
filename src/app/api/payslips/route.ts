import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Payslip from "@/models/Payslip";
import Employee from "@/models/Employee";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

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

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
    } else if (employeeId) {
      filter.employeeId = employeeId;
    }
    if (year) filter.year = Number(year);

    const payslips = await Payslip.find(filter).sort({ createdAt: -1 }).lean();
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
    const { employeeId, month, year, payrollPeriod } = await req.json();
    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const s = employee.salary;
    const grossSalary = s.monthlyGross;
    const deductions = s.pfEmployee + s.esi + s.professionalTax + s.tds;
    const netSalary = grossSalary - deductions;

    const payslip = await Payslip.create({
      employee: employee._id,
      employeeId: employee.employeeId,
      employeeName: employee.name,
      month,
      year: Number(year || new Date().getFullYear()),
      payrollPeriod,
      grossSalary,
      deductions,
      netSalary,
      earnings: {
        basic: s.basicSalary,
        hra: s.hra,
        conveyance: s.conveyance,
        specialAllowance: s.specialAllowance,
      },
      deductionDetails: {
        pf: s.pfEmployee,
        esi: s.esi,
        professionalTax: s.professionalTax,
        tds: s.tds,
      },
      status: "Paid",
    });

    return NextResponse.json({ payslip }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
