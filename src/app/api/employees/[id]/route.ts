import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import LeaveRequest from "@/models/LeaveRequest";
import Payslip from "@/models/Payslip";
import Attendance from "@/models/Attendance";
import Holiday from "@/models/Holiday";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";
import mongoose from "mongoose";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await connectDB();

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { employeeId: id.toUpperCase() };

    const employee = await Employee.findOne(query).select("-password").lean();
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    // Employees can view their own details; HR/Admin can view anyone
    if (
      !isHrOrAdmin(session.role) &&
      employee._id.toString() !== session.id
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [leaves, payslips, attendance, holidays] = await Promise.all([
      LeaveRequest.find({ employee: employee._id }).sort({ createdAt: -1 }).lean(),
      Payslip.find({ employee: employee._id }).sort({ year: -1, createdAt: -1 }).lean(),
      Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(31).lean(),
      Holiday.find().sort({ date: 1 }).lean(),
    ]);

    return NextResponse.json({
      employee,
      leaves,
      payslips,
      attendance,
      holidays,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await connectDB();
    const body = await req.json();

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { employeeId: id.toUpperCase() };

    const employee = await Employee.findOne(query);
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const isSelf = employee._id.toString() === session.id;
    if (!isHrOrAdmin(session.role) && !isSelf) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Handle document addition
    if (body.addDocument) {
      employee.documents.unshift({
        ...body.addDocument,
        uploadedAt: new Date(),
      });
      employee.activityLogs.unshift({
        action: "Document Uploaded",
        description: `Uploaded ${body.addDocument.title}`,
        performedBy: session.name,
        timestamp: new Date(),
      });
    }

    // Handle asset addition (HR/Admin only)
    if (body.addAsset && isHrOrAdmin(session.role)) {
      employee.assets.unshift({
        ...body.addAsset,
        assignedDate: new Date(),
      });
      employee.activityLogs.unshift({
        action: "Asset Assigned",
        description: `Assigned ${body.addAsset.assetName} (${body.addAsset.assetCode})`,
        performedBy: session.name,
        timestamp: new Date(),
      });
    }

    // Allowed fields for self-update vs HR/Admin
    const selfFields = ["phone", "location", "avatar", "avatarPublicId", "personalInfo"];
    const hrFields = [
      "name",
      "department",
      "designation",
      "shift",
      "employmentType",
      "status",
      "joiningDate",
      "role",
      "salary",
      "leaveBalance",
    ];

    for (const key of selfFields) {
      if (body[key] !== undefined) {
        (employee as unknown as Record<string, unknown>)[key] = body[key];
      }
    }

    if (isHrOrAdmin(session.role)) {
      for (const key of hrFields) {
        if (body[key] !== undefined) {
          (employee as unknown as Record<string, unknown>)[key] = body[key];
        }
      }
    }

    if (!body.addDocument && !body.addAsset) {
      employee.activityLogs.unshift({
        action: "Profile Updated",
        description: "Employee details updated",
        performedBy: session.name,
        timestamp: new Date(),
      });
    }

    await employee.save();
    const safe = employee.toObject();
    delete (safe as { password?: string }).password;
    return NextResponse.json({ employee: safe });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session || !isHrOrAdmin(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    await connectDB();
    await Employee.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
