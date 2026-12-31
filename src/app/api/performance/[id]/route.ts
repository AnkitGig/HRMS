import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PerformanceReview from "@/models/PerformanceReview";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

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
    const review = await PerformanceReview.findById(id);
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    const body = await req.json();

    if (!isHrOrAdmin(session.role)) {
      if (String(review.employee) !== session.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (body.status === "Acknowledged" && review.status === "Submitted") {
        review.status = "Acknowledged";
        await review.save();
        return NextResponse.json({ review });
      }
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (body.status && ["Draft", "Submitted", "Acknowledged"].includes(body.status)) {
      review.status = body.status;
    }
    if (body.comments !== undefined) review.comments = body.comments;
    await review.save();

    return NextResponse.json({ review });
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
    const deleted = await PerformanceReview.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
