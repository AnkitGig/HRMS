import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LeaveRequest from "@/models/LeaveRequest";
import Employee from "@/models/Employee";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";
import { sendMail, leaveStatusTemplate } from "@/lib/mail";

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

    const leave = await LeaveRequest.findById(id);
    if (!leave) {
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
    }

    const prevStatus = leave.status;
    leave.status = status;
    leave.reviewedBy = session.name;
    leave.reviewRemarks = reviewRemarks || "";
    await leave.save();

    let emailStatus: { messageId?: string; skipped?: boolean; error?: string } = {
      skipped: true,
    };
    const employee = await Employee.findById(leave.employee);
    if (employee) {
      if (status === "Approved" && prevStatus !== "Approved") {
        const key = leave.leaveCode.toLowerCase() as "cl" | "el" | "sl" | "pl";
        if (employee.leaveBalance[key]) {
          employee.leaveBalance[key].used += leave.days;
        }
      }
      employee.activityLogs.unshift({
        action: `Leave ${status}`,
        description: `${leave.leaveType} (${leave.fromDate} to ${leave.toDate}) was ${status.toLowerCase()}`,
        performedBy: session.name,
        timestamp: new Date(),
      });
      await employee.save();

      emailStatus = await sendMail({
        to: employee.email,
        subject: `Leave Request ${status}: ${leave.leaveType}`,
        html: leaveStatusTemplate({
          name: employee.name,
          leaveType: leave.leaveType,
          fromDate: leave.fromDate,
          toDate: leave.toDate,
          days: leave.days,
          status,
          remarks: reviewRemarks,
        }),
      });
    }

    return NextResponse.json({ leave, emailStatus });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
