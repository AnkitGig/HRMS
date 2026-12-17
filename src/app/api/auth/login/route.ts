import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import { AUTH_COOKIE, signToken, verifyPassword } from "@/lib/auth";
import { seedDatabase } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    // Auto-seed demo accounts if ADM0001 is not present yet
    const adminExists = await Employee.findOne({ employeeId: "ADM0001" });
    if (!adminExists) {
      await seedDatabase();
    }

    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email/Employee ID and password are required" },
        { status: 400 }
      );
    }

    const query = email.includes("@")
      ? { email: email.toLowerCase().trim() }
      : { employeeId: email.toUpperCase().trim() };

    const user = await Employee.findOne(query);
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const sessionPayload = {
      id: user._id.toString(),
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    };

    const token = await signToken(sessionPayload);
    const res = NextResponse.json({ user: sessionPayload });
    res.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
