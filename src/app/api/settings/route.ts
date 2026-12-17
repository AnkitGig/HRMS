import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Setting from "@/models/Setting";
import { getSessionUser, isHrOrAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key") || "company";
  const setting = await Setting.findOne({ key }).lean();
  return NextResponse.json({ data: setting?.data || {} });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isHrOrAdmin(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await connectDB();
  const { key, data } = await req.json();
  const setting = await Setting.findOneAndUpdate(
    { key },
    { key, data },
    { upsert: true, new: true }
  );
  return NextResponse.json({ data: setting.data });
}
