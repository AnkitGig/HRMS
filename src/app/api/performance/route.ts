import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PerformanceReview from "@/models/PerformanceReview";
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
    const status = searchParams.get("status");

    const filter: Record<string, unknown> = {};
    if (!isHrOrAdmin(session.role)) {
      filter.employee = session.id;
      filter.status = { $in: ["Submitted", "Acknowledged"] };
    } else {
      if (employeeId) filter.employeeId = employeeId;
      if (status && status !== "All") filter.status = status;
    }

    const reviews = await PerformanceReview.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ reviews });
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
    const body = await req.json();
    const {
      employeeId,
      reviewPeriod,
      goalsCompleted = 85,
      kpis,
      strengths = "",
      improvements = "",
      comments = "",
      status = "Submitted",
    } = body;

    if (!employeeId || !reviewPeriod) {
      return NextResponse.json(
        { error: "Employee and review period are required" },
        { status: 400 }
      );
    }

    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const q = Math.min(5, Math.max(1, Number(kpis?.quality || 4)));
    const p = Math.min(5, Math.max(1, Number(kpis?.productivity || 4)));
    const t = Math.min(5, Math.max(1, Number(kpis?.teamwork || 4)));
    const pu = Math.min(5, Math.max(1, Number(kpis?.punctuality || 4)));
    const computedRating = Math.round(((q + p + t + pu) / 4) * 10) / 10;

    const review = await PerformanceReview.create({
      employee: employee._id,
      employeeId: employee.employeeId,
      employeeName: employee.name,
      department: employee.department || "",
      designation: employee.designation || "",
      reviewPeriod: reviewPeriod.trim(),
      rating: computedRating,
      goalsCompleted: Math.min(100, Math.max(0, Number(goalsCompleted))),
      kpis: { quality: q, productivity: p, teamwork: t, punctuality: pu },
      strengths: strengths.trim(),
      improvements: improvements.trim(),
      comments: comments.trim(),
      status: ["Draft", "Submitted"].includes(status) ? status : "Submitted",
      reviewedBy: session.name,
    });

    employee.activityLogs.unshift({
      action: "Performance Review Added",
      description: `${reviewPeriod} review (${computedRating}/5) added`,
      performedBy: session.name,
      timestamp: new Date(),
    });
    await employee.save();

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
