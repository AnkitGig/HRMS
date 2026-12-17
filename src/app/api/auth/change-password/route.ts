import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { sendMail } from "@/lib/mail";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Valid current and new password (min 6 chars) are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await Employee.findById(session.id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const valid = await verifyPassword(currentPassword, user.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    user.password = await hashPassword(newPassword);
    user.activityLogs.unshift({
      action: "Password Changed",
      description: "Account password was updated",
      performedBy: user.name,
      timestamp: new Date(),
    });
    await user.save();

    await sendMail({
      to: user.email,
      subject: "HRMS Password Changed",
      html: `<p>Hi <strong>${user.name}</strong>,</p><p>Your HRMS account password was successfully updated. If you did not make this change, please contact HR immediately.</p>`,
    });

    return NextResponse.json({ message: "Password updated successfully" });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
