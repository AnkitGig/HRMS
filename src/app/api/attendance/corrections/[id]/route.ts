import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import AttendanceCorrection from "@/models/AttendanceCorrection";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

function calcWorkHours(checkIn: string, checkOut: string): number {
  const [inH, inM] = checkIn.split(":").map(Number);
  const [outH, outM] = checkOut.split(":").map(Number);
  return Math.max(
    0,
    Math.round(((outH * 60 + outM - (inH * 60 + inM)) / 60) * 10) / 10
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session || !isHrOrAdmin(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    await connectDB();
    const { status, reviewRemarks } = await req.json();

    if (!["Approved", "Rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const correction = await AttendanceCorrection.findById(id);
    if (!correction) {
      return NextResponse.json(
        { error: "Correction request not found" },
        { status: 404 }
      );
    }

    correction.status = status;
    correction.reviewedBy = session.name;
    correction.reviewRemarks = reviewRemarks || "";
    await correction.save();

    const employee = await Employee.findById(correction.employee);

    if (status === "Approved") {
      const workHours = calcWorkHours(
        correction.requestedCheckIn,
        correction.requestedCheckOut
      );

      await Attendance.findOneAndUpdate(
        { employee: correction.employee, date: correction.date },
        {
          employee: correction.employee,
          employeeId: correction.employeeId,
          employeeName: correction.employeeName,
          department: correction.department,
          date: correction.date,
          checkIn: correction.requestedCheckIn,
          checkOut: correction.requestedCheckOut,
          workHours,
          status: "Present",
          shift: employee?.shift || "General Shift (09:30 - 18:30)",
          notes: `Corrected (${correction.reason})`,
        },
        { upsert: true, new: true }
      );
    }

    if (employee) {
      employee.activityLogs.unshift({
        action: `Attendance Correction ${status}`,
        description: `Attendance for ${correction.date} (${correction.requestedCheckIn} - ${correction.requestedCheckOut}) was ${status.toLowerCase()}`,
        performedBy: session.name,
        timestamp: new Date(),
      });
      await employee.save();
    }

    return NextResponse.json({ correction });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
