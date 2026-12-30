import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Employee from "@/models/Employee";
import Department from "@/models/Department";
import { getSessionUser, hashPassword, isHrOrAdmin } from "@/lib/auth";
import { sendMail, welcomeEmployeeTemplate } from "@/lib/mail";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const department = searchParams.get("department") || "";
    const status = searchParams.get("status") || "";
    const shift = searchParams.get("shift") || "";
    const role = searchParams.get("role") || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 10)));

    const filter: Record<string, unknown> = {};
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [
        { name: regex },
        { email: regex },
        { employeeId: regex },
        { phone: regex },
        { designation: regex },
      ];
    }
    if (department && department !== "All") filter.department = department;
    if (status && status !== "All") filter.status = status;
    if (shift && shift !== "All") filter.shift = shift;
    if (role && role !== "All") filter.role = role;

    const [employees, total, totalEmployees, activeEmployees, probationEmployees, departmentCount] =
      await Promise.all([
        Employee.find(filter)
          .select("-password")
          .sort({ employeeId: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Employee.countDocuments(filter),
        Employee.countDocuments({ role: { $ne: "Admin" } }),
        Employee.countDocuments({ role: { $ne: "Admin" }, status: "Active" }),
        Employee.countDocuments({ role: { $ne: "Admin" }, status: "Probation" }),
        Department.countDocuments({ status: "Active" }),
      ]);

    return NextResponse.json({
      employees,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      stats: {
        totalEmployees,
        activeEmployees,
        probationEmployees,
        departmentCount,
      },
    });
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

    // Support bulk CSV/JSON import
    if (Array.isArray(body.employees)) {
      const results = [];
      for (const item of body.employees) {
        if (!item.email || !item.name) continue;
        const exists = await Employee.findOne({
          $or: [{ email: item.email.toLowerCase() }, { employeeId: item.employeeId }],
        });
        if (exists) continue;
        const count = await Employee.countDocuments();
        const empId = item.employeeId || `EMP${1001 + count}`;
        const rawPass = item.password || "Password@123";
        const hashedPassword = await hashPassword(rawPass);
        const created = await Employee.create({
          ...item,
          employeeId: empId,
          email: item.email.toLowerCase(),
          password: hashedPassword,
          activityLogs: [
            {
              action: "Employee Imported",
              description: "Added via bulk import",
              performedBy: session.name,
              timestamp: new Date(),
            },
          ],
        });
        results.push(created);

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        await sendMail({
          to: created.email,
          subject: `Welcome to HRMS Portal (${created.employeeId})`,
          html: welcomeEmployeeTemplate({
            name: created.name,
            employeeId: created.employeeId,
            email: created.email,
            tempPassword: rawPass,
            loginUrl: `${appUrl}/login`,
          }),
        });
      }
      return NextResponse.json(
        { importedCount: results.length, message: `${results.length} employees imported` },
        { status: 201 }
      );
    }

    const {
      name,
      email,
      phone,
      department,
      designation,
      shift,
      employmentType,
      status,
      joiningDate,
      location,
      role,
      avatar,
      avatarPublicId,
      password,
      annualCtc,
    } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    const existing = await Employee.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json(
        { error: "An employee with this email already exists" },
        { status: 409 }
      );
    }

    const totalCount = await Employee.countDocuments();
    const employeeId =
      body.employeeId?.trim() || `EMP${1001 + totalCount}`;
    const rawPassword = password || "Password@123";
    const hashedPassword = await hashPassword(rawPassword);

    const ctc = Number(annualCtc || 1200000);
    const monthlyGross = Math.round(ctc / 12);
    const basicSalary = Math.round(monthlyGross * 0.5);
    const hra = Math.round(monthlyGross * 0.2);
    const conveyance = Math.round(monthlyGross * 0.05);
    const specialAllowance = monthlyGross - basicSalary - hra - conveyance;
    const pfEmployee = Math.round(basicSalary * 0.12);

    const employee = await Employee.create({
      employeeId,
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: role || "Employee",
      phone: phone || "",
      avatar: avatar || "",
      avatarPublicId: avatarPublicId || "",
      department: department || "Information Technology",
      designation: designation || "Software Engineer",
      shift: shift || "General Shift (09:30 - 18:30)",
      employmentType: employmentType || "Full Time",
      status: status || "Active",
      joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
      location: location || "Indore, Madhya Pradesh",
      salary: {
        annualCtc: ctc,
        monthlyGross,
        basicSalary,
        hra,
        conveyance,
        specialAllowance,
        pfEmployee,
        esi: 1500,
        professionalTax: 200,
        tds: Math.round(monthlyGross * 0.1),
        nextPayDate: "31 Dec 2026",
      },
      activityLogs: [
        {
          action: "Employee Created",
          description: `Account created with ID ${employeeId}`,
          performedBy: session.name,
          timestamp: new Date(),
        },
      ],
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const emailStatus = await sendMail({
      to: employee.email,
      subject: `Welcome to HRMS Portal (${employee.employeeId})`,
      html: welcomeEmployeeTemplate({
        name: employee.name,
        employeeId: employee.employeeId,
        email: employee.email,
        tempPassword: rawPassword,
        loginUrl: `${appUrl}/login`,
      }),
    });

    const safeEmployee = employee.toObject();
    delete (safeEmployee as { password?: string }).password;

    return NextResponse.json({ employee: safeEmployee, emailStatus }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
