import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Attendance from "@/models/Attendance";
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
    const date = searchParams.get("date");
    const employeeId = searchParams.get("employeeId");

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
    } else if (employeeId) {
      filter.employeeId = employeeId;
    }
    if (date) filter.date = date;

    const records = await Attendance.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ records });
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
    const today = body.date || new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);

    const targetEmployeeId =
      isHrOrAdmin(session.role) && body.employeeId
        ? body.employeeId
        : session.employeeId;

    const employee = await Employee.findOne({ employeeId: targetEmployeeId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const existing = await Attendance.findOne({
      employee: employee._id,
      date: today,
    });

    if (body.action === "check-in") {
      if (existing) {
        return NextResponse.json({ record: existing });
      }
      const record = await Attendance.create({
        employee: employee._id,
        employeeId: employee.employeeId,
        employeeName: employee.name,
        department: employee.department,
        date: today,
        checkIn: nowTime,
        status: "Present",
        shift: employee.shift,
      });
      return NextResponse.json({ record }, { status: 201 });
    }

    if (body.action === "check-out") {
      if (!existing) {
        return NextResponse.json(
          { error: "No check-in record found for today" },
          { status: 400 }
        );
      }
      existing.checkOut = nowTime;
      const [inH, inM] = existing.checkIn.split(":").map(Number);
      const [outH, outM] = nowTime.split(":").map(Number);
      const hours = Math.max(
        0,
        Math.round(((outH * 60 + outM - (inH * 60 + inM)) / 60) * 10) / 10
      );
      existing.workHours = hours;
      await existing.save();
      return NextResponse.json({ record: existing });
    }

    // HR manual mark/upsert
    if (!isHrOrAdmin(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const record = await Attendance.findOneAndUpdate(
      { employee: employee._id, date: today },
      {
        employee: employee._id,
        employeeId: employee.employeeId,
        employeeName: employee.name,
        department: employee.department,
        date: today,
        checkIn: body.checkIn || "09:30",
        checkOut: body.checkOut || "18:30",
        workHours: Number(body.workHours || 9),
        status: body.status || "Present",
        shift: employee.shift,
        notes: body.notes || "",
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
