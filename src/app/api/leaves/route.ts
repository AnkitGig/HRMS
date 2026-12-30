import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LeaveRequest from "@/models/LeaveRequest";
import Employee from "@/models/Employee";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";
import { sendMail, leaveStatusTemplate } from "@/lib/mail";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const status = searchParams.get("status");
    const leaveType = searchParams.get("leaveType");

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
    } else if (employeeId) {
      filter.employeeId = employeeId;
    }
    if (status && status !== "All") filter.status = status;
    if (leaveType && leaveType !== "All") filter.leaveType = leaveType;

    const leaves = await LeaveRequest.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ leaves });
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
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();
    const targetEmpId =
      isHrOrAdmin(session.role) && body.employeeId
        ? body.employeeId
        : session.employeeId;

    const employee = await Employee.findOne({ employeeId: targetEmpId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const { leaveType, fromDate, toDate, reason } = body;
    if (!leaveType || !fromDate || !toDate || !reason) {
      return NextResponse.json(
        { error: "All leave fields are required" },
        { status: 400 }
      );
    }

    const start = new Date(fromDate);
    const end = new Date(toDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const days = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);

    const codeMatch = leaveType.match(/\(([^)]+)\)/);
    const leaveCode = codeMatch ? codeMatch[1].toUpperCase() : "CL";

    const leave = await LeaveRequest.create({
      employee: employee._id,
      employeeId: employee.employeeId,
      employeeName: employee.name,
      department: employee.department,
      leaveType,
      leaveCode,
      fromDate,
      toDate,
      days,
      reason,
      status: "Pending",
    });

    employee.activityLogs.unshift({
      action: "Leave Applied",
      description: `Applied for ${leaveType} (${days} day${days > 1 ? "s" : ""})`,
      performedBy: session.name,
      timestamp: new Date(),
    });
    await employee.save();

    // Notify HR via SMTP (all Admin/HR accounts + official HR email)
    const hrUsers = await Employee.find({ role: { $in: ["Admin", "HR"] } }).select("email");
    const hrEmailSet = new Set<string>(
      hrUsers.map((h) => h.email?.toLowerCase().trim()).filter(Boolean) as string[]
    );
    const extraHrEmails = (process.env.HR_NOTIFICATION_EMAIL || "")
      .split(",")
      .map((e) => e.toLowerCase().trim())
      .filter(Boolean);
    for (const email of extraHrEmails) {
      hrEmailSet.add(email);
    }

    const html = leaveStatusTemplate({
      name: employee.name,
      leaveType,
      fromDate,
      toDate,
      days,
      status: "Pending Approval",
      remarks: reason,
    });

    await Promise.all(
      Array.from(hrEmailSet).map((to) =>
        sendMail({
          to,
          subject: `New Leave Request from ${employee.name} (${employee.employeeId})`,
          html,
        })
      )
    );

    return NextResponse.json({ leave }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
