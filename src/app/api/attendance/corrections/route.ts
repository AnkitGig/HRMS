import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import AttendanceCorrection from "@/models/AttendanceCorrection";
import Employee from "@/models/Employee";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

function parseDateUtc(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const ms = Date.parse(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(ms) ? null : ms;
}

function toMinutes(timeStr: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
    }
    if (status && status !== "All") {
      filter.status = status;
    }

    const corrections = await AttendanceCorrection.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ corrections });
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
    const { date, requestedCheckIn, requestedCheckOut, reason } = body;

    if (!date || !requestedCheckIn || !requestedCheckOut || !reason?.trim()) {
      return NextResponse.json(
        { error: "Date, check-in, check-out, and reason are required" },
        { status: 400 }
      );
    }

    const targetMs = parseDateUtc(date);
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayMs = parseDateUtc(todayStr)!;

    if (targetMs === null) {
      return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
    }

    const diffDays = Math.floor((todayMs - targetMs) / 86400000);
    if (diffDays < 0) {
      return NextResponse.json(
        { error: "Cannot request attendance correction for a future date" },
        { status: 400 }
      );
    }
    if (diffDays > 7) {
      return NextResponse.json(
        { error: "Attendance correction can only be requested within the last 7 days" },
        { status: 400 }
      );
    }

    const inMins = toMinutes(requestedCheckIn);
    const outMins = toMinutes(requestedCheckOut);
    if (inMins === null || outMins === null || outMins <= inMins) {
      return NextResponse.json(
        { error: "Check-out time must be later than check-in time" },
        { status: 400 }
      );
    }

    const employee = await Employee.findOne({ employeeId: session.employeeId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const existingPending = await AttendanceCorrection.findOne({
      employee: employee._id,
      date,
      status: "Pending",
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "A pending correction request already exists for this date" },
        { status: 409 }
      );
    }

    const correction = await AttendanceCorrection.create({
      employee: employee._id,
      employeeId: employee.employeeId,
      employeeName: employee.name,
      department: employee.department,
      date,
      requestedCheckIn,
      requestedCheckOut,
      reason: reason.trim(),
      status: "Pending",
    });

    return NextResponse.json({ correction }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
