import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Shift from "@/models/Shift";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const items = await Shift.find().sort({ name: 1 }).lean();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isHrOrAdmin(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const body = await req.json();
  const item = await Shift.create(body);
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isHrOrAdmin(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (id) await Shift.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}
