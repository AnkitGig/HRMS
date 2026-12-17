import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import Employee from "@/models/Employee";
import Department from "@/models/Department";
import Designation from "@/models/Designation";
import Shift from "@/models/Shift";
import LeaveType from "@/models/LeaveType";
import LeaveRequest from "@/models/LeaveRequest";
import Attendance from "@/models/Attendance";
import Holiday from "@/models/Holiday";
import Payslip from "@/models/Payslip";
import Setting from "@/models/Setting";

export async function seedDatabase() {
  await connectDB();

  const existingAdmin = await Employee.findOne({ employeeId: "ADM0001" });
  if (existingAdmin) {
    return { seeded: false, message: "Demo accounts already exist! You can sign in now." };
  }

  const defaultPass = await hashPassword("Password@123");

  // 1. Departments (safe upsert)
  const departments = [
    { name: "Human Resources", code: "HR", head: "Sumit Patel", description: "People operations, talent, and culture" },
    { name: "Information Technology", code: "IT", head: "Vikram Singh", description: "Software engineering & infrastructure" },
    { name: "Finance & Accounts", code: "FIN", head: "Ananya Sharma", description: "Payroll, billing & compliance" },
    { name: "Sales & Marketing", code: "SLS", head: "Rahul Verma", description: "Revenue growth and brand marketing" },
    { name: "Operations", code: "OPS", head: "Priya Desai", description: "Business operations & delivery" },
    { name: "Product", code: "PRD", head: "Arjun Mehta", description: "Product strategy & roadmap" },
    { name: "Customer Support", code: "SUP", head: "Kavita Rao", description: "Client success & support" },
    { name: "Admin & Facilities", code: "ADM", head: "Ishita Banerjee", description: "Office administration & facilities" },
  ];
  for (const d of departments) {
    await Department.updateOne({ name: d.name }, { $setOnInsert: d }, { upsert: true });
  }

  // 2. Designations
  const designations = [
    { title: "HR Manager", department: "Human Resources", level: "Manager" },
    { title: "HR Executive", department: "Human Resources", level: "Executive" },
    { title: "Software Engineer", department: "Information Technology", level: "Mid-Level" },
    { title: "System Administrator", department: "Information Technology", level: "Senior" },
    { title: "Accounts Executive", department: "Finance & Accounts", level: "Executive" },
    { title: "Sales Manager", department: "Sales & Marketing", level: "Manager" },
    { title: "Operations Executive", department: "Operations", level: "Executive" },
    { title: "Product Owner", department: "Product", level: "Lead" },
    { title: "Support Lead", department: "Customer Support", level: "Lead" },
    { title: "Admin Executive", department: "Admin & Facilities", level: "Executive" },
  ];
  for (const des of designations) {
    await Designation.updateOne(
      { title: des.title, department: des.department },
      { $setOnInsert: des },
      { upsert: true }
    );
  }

  // 3. Shifts
  const shifts = [
    { name: "General Shift (09:30 - 18:30)", startTime: "09:30", endTime: "18:30", graceMinutes: 15 },
    { name: "Morning Shift (08:00 - 17:00)", startTime: "08:00", endTime: "17:00", graceMinutes: 10 },
    { name: "Evening Shift (14:00 - 23:00)", startTime: "14:00", endTime: "23:00", graceMinutes: 15 },
  ];
  for (const s of shifts) {
    await Shift.updateOne({ name: s.name }, { $setOnInsert: s }, { upsert: true });
  }

  // 4. Leave Types
  const leaveTypes = [
    { name: "Casual Leave (CL)", code: "CL", daysPerYear: 12, carryForward: false, paid: true, color: "emerald" },
    { name: "Earned Leave (EL)", code: "EL", daysPerYear: 15, carryForward: true, paid: true, color: "sky" },
    { name: "Sick Leave (SL)", code: "SL", daysPerYear: 10, carryForward: false, paid: true, color: "violet" },
    { name: "Personal Leave (PL)", code: "PL", daysPerYear: 5, carryForward: false, paid: true, color: "amber" },
  ];
  for (const lt of leaveTypes) {
    await LeaveType.updateOne({ name: lt.name }, { $setOnInsert: lt }, { upsert: true });
  }

  // 5. Holidays
  const holidays = [
    { name: "New Year's Day", date: "2026-01-01", type: "Public", description: "New Year Celebration" },
    { name: "Republic Day", date: "2026-01-26", type: "Public", description: "National Holiday" },
    { name: "Independence Day", date: "2026-08-15", type: "Public", description: "National Holiday" },
    { name: "Gandhi Jayanti", date: "2026-10-02", type: "Public", description: "National Holiday" },
    { name: "Diwali", date: "2026-11-08", type: "Public", description: "Festival of Lights" },
    { name: "Christmas Day", date: "2026-12-25", type: "Public", description: "Christmas Holiday" },
  ];
  for (const h of holidays) {
    await Holiday.updateOne({ name: h.name, date: h.date }, { $setOnInsert: h }, { upsert: true });
  }

  // 6. Employees + Admin
  const employeesData = [
    {
      employeeId: "ADM0001",
      name: "System Administrator",
      email: "admin@company.com",
      password: defaultPass,
      role: "Admin",
      phone: "+91 98765 00001",
      department: "Human Resources",
      designation: "System Administrator",
      status: "Active",
      joiningDate: new Date("2023-01-01"),
      location: "Indore, Madhya Pradesh",
    },
    {
      employeeId: "EMP1001",
      name: "Sumit Patel",
      email: "sumit.patel@company.com",
      password: defaultPass,
      role: "HR",
      phone: "+91 98765 43210",
      department: "Human Resources",
      designation: "HR Manager",
      status: "Active",
      joiningDate: new Date("2024-01-15"),
      location: "Indore, Madhya Pradesh",
      leaveBalance: {
        cl: { total: 12, used: 7 },
        el: { total: 15, used: 5 },
        sl: { total: 10, used: 2 },
        pl: { total: 5, used: 0 },
      },
      assets: [
        { assetName: "MacBook Pro 14 M3", assetCode: "AST-1042", category: "Laptop", assignedDate: new Date("2024-01-16"), status: "Assigned" },
        { assetName: "Dell UltraSharp 27\"", assetCode: "AST-1089", category: "Monitor", assignedDate: new Date("2024-01-16"), status: "Assigned" },
      ],
      activityLogs: [
        { action: "Profile Updated", description: "Updated bank and emergency contact details", performedBy: "System Administrator", timestamp: new Date("2026-12-01") },
        { action: "Payslip Generated", description: "December 2026 payslip generated", performedBy: "Payroll System", timestamp: new Date("2026-12-15") },
      ],
    },
    {
      employeeId: "EMP1002",
      name: "Test User",
      email: "test.user@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43211",
      department: "Information Technology",
      designation: "Software Engineer",
      status: "Probation",
      joiningDate: new Date("2026-11-08"),
      location: "Bengaluru, Karnataka",
    },
    {
      employeeId: "EMP1003",
      name: "Ananya Sharma",
      email: "ananya.sharma@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43212",
      department: "Finance & Accounts",
      designation: "Accounts Executive",
      status: "Active",
      joiningDate: new Date("2023-03-01"),
      location: "Mumbai, Maharashtra",
    },
    {
      employeeId: "EMP1004",
      name: "Rahul Verma",
      email: "rahul.verma@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43213",
      department: "Sales & Marketing",
      designation: "Sales Manager",
      status: "Active",
      joiningDate: new Date("2024-02-12"),
      location: "Delhi NCR",
    },
    {
      employeeId: "EMP1005",
      name: "Priya Desai",
      email: "priya.desai@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43214",
      department: "Operations",
      designation: "Operations Executive",
      status: "On Leave",
      joiningDate: new Date("2023-07-20"),
      location: "Pune, Maharashtra",
    },
    {
      employeeId: "EMP1006",
      name: "Neha Kapoor",
      email: "neha.kapoor@company.com",
      password: defaultPass,
      role: "HR",
      phone: "+91 98765 43215",
      department: "Human Resources",
      designation: "HR Executive",
      status: "Active",
      joiningDate: new Date("2024-05-05"),
      location: "Indore, Madhya Pradesh",
    },
    {
      employeeId: "EMP1007",
      name: "Vikram Singh",
      email: "vikram.singh@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43216",
      department: "Information Technology",
      designation: "System Administrator",
      status: "Active",
      joiningDate: new Date("2023-04-10"),
      location: "Hyderabad, Telangana",
    },
    {
      employeeId: "EMP1008",
      name: "Arjun Mehta",
      email: "arjun.mehta@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43217",
      department: "Product",
      designation: "Product Owner",
      status: "Probation",
      joiningDate: new Date("2026-11-18"),
      location: "Bengaluru, Karnataka",
    },
    {
      employeeId: "EMP1009",
      name: "Kavita Rao",
      email: "kavita.rao@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43218",
      department: "Customer Support",
      designation: "Support Lead",
      status: "Active",
      joiningDate: new Date("2023-08-25"),
      location: "Chennai, Tamil Nadu",
    },
    {
      employeeId: "EMP1010",
      name: "Ishita Banerjee",
      email: "ishita.banerjee@company.com",
      password: defaultPass,
      role: "Employee",
      phone: "+91 98765 43219",
      department: "Admin & Facilities",
      designation: "Admin Executive",
      status: "Active",
      joiningDate: new Date("2024-07-03"),
      location: "Kolkata, West Bengal",
    },
  ];

  const createdEmployees = [];
  for (const emp of employeesData) {
    let existing = await Employee.findOne({
      $or: [{ employeeId: emp.employeeId }, { email: emp.email }],
    });
    if (!existing) {
      existing = await Employee.create(emp as Parameters<typeof Employee.create>[0]);
    }
    createdEmployees.push(existing);
  }

  const sumit = createdEmployees.find((e) => e.employeeId === "EMP1001");
  const testUser = createdEmployees.find((e) => e.employeeId === "EMP1002");
  const priya = createdEmployees.find((e) => e.employeeId === "EMP1005");

  // 7. Leave Requests (only if none exist for EMP1001)
  if (sumit && testUser && priya) {
    const existingLeaveCount = await LeaveRequest.countDocuments({ employee: sumit._id });
    if (existingLeaveCount === 0) {
      await LeaveRequest.insertMany([
        {
          employee: sumit._id,
          employeeId: sumit.employeeId,
          employeeName: sumit.name,
          department: sumit.department,
          leaveType: "Casual Leave (CL)",
          leaveCode: "CL",
          fromDate: "2026-12-03",
          toDate: "2026-12-03",
          days: 1,
          reason: "Personal Work",
          status: "Approved",
          reviewedBy: "System Administrator",
        },
        {
          employee: sumit._id,
          employeeId: sumit.employeeId,
          employeeName: sumit.name,
          department: sumit.department,
          leaveType: "Sick Leave (SL)",
          leaveCode: "SL",
          fromDate: "2026-11-20",
          toDate: "2026-11-21",
          days: 2,
          reason: "Fever & Rest",
          status: "Approved",
          reviewedBy: "System Administrator",
        },
        {
          employee: sumit._id,
          employeeId: sumit.employeeId,
          employeeName: sumit.name,
          department: sumit.department,
          leaveType: "Earned Leave (EL)",
          leaveCode: "EL",
          fromDate: "2026-10-10",
          toDate: "2026-10-14",
          days: 5,
          reason: "Family Trip",
          status: "Approved",
          reviewedBy: "System Administrator",
        },
        {
          employee: sumit._id,
          employeeId: sumit.employeeId,
          employeeName: sumit.name,
          department: sumit.department,
          leaveType: "Casual Leave (CL)",
          leaveCode: "CL",
          fromDate: "2026-09-25",
          toDate: "2026-09-25",
          days: 1,
          reason: "Bank Work",
          status: "Rejected",
          reviewedBy: "System Administrator",
        },
        {
          employee: testUser._id,
          employeeId: testUser.employeeId,
          employeeName: testUser.name,
          department: testUser.department,
          leaveType: "Casual Leave (CL)",
          leaveCode: "CL",
          fromDate: "2026-12-22",
          toDate: "2026-12-23",
          days: 2,
          reason: "Outstation Travel",
          status: "Pending",
        },
        {
          employee: priya._id,
          employeeId: priya.employeeId,
          employeeName: priya.name,
          department: priya.department,
          leaveType: "Earned Leave (EL)",
          leaveCode: "EL",
          fromDate: "2026-12-16",
          toDate: "2026-12-18",
          days: 3,
          reason: "Family Function",
          status: "Approved",
          reviewedBy: "Sumit Patel",
        },
      ]);
    }
  }

  // 8. Payslips
  const months = [
    { month: "Dec 2026", period: "01 Dec - 31 Dec 2026" },
    { month: "Nov 2026", period: "01 Nov - 30 Nov 2026" },
    { month: "Oct 2026", period: "01 Oct - 31 Oct 2026" },
    { month: "Sep 2026", period: "01 Sep - 30 Sep 2026" },
    { month: "Aug 2026", period: "01 Aug - 31 Aug 2026" },
  ];

  for (const emp of [sumit, testUser].filter(Boolean)) {
    if (!emp) continue;
    const count = await Payslip.countDocuments({ employee: emp._id });
    if (count === 0) {
      await Payslip.insertMany(
        months.map((m) => ({
          employee: emp._id,
          employeeId: emp.employeeId,
          employeeName: emp.name,
          month: m.month,
          year: 2026,
          payrollPeriod: m.period,
          grossSalary: 100000,
          deductions: 20000,
          netSalary: 80000,
          earnings: {
            basic: 50000,
            hra: 20000,
            conveyance: 5000,
            specialAllowance: 25000,
          },
          deductionDetails: {
            pf: 6000,
            esi: 1500,
            professionalTax: 200,
            tds: 12300,
          },
          status: "Paid",
        }))
      );
    }
  }

  // 9. Attendance sample for today
  const today = new Date().toISOString().slice(0, 10);
  for (const [idx, emp] of createdEmployees.slice(1, 7).entries()) {
    await Attendance.updateOne(
      { employee: emp._id, date: today },
      {
        $setOnInsert: {
          employee: emp._id,
          employeeId: emp.employeeId,
          employeeName: emp.name,
          department: emp.department,
          date: today,
          checkIn: idx === 4 ? "" : "09:28",
          checkOut: idx === 4 ? "" : "18:32",
          workHours: idx === 4 ? 0 : 9,
          status: idx === 4 ? "On Leave" : "Present",
          shift: emp.shift,
        },
      },
      { upsert: true }
    );
  }

  // 10. Settings
  await Setting.updateOne(
    { key: "company" },
    {
      $setOnInsert: {
        key: "company",
        data: {
          companyName: "HRMS Enterprise Pvt. Ltd.",
          companyEmail: "hr@company.com",
          phone: "+91 731 400 1234",
          address: "Vijay Nagar, Indore, Madhya Pradesh",
          currency: "INR (₹)",
          timezone: "Asia/Kolkata",
        },
      },
    },
    { upsert: true }
  );

  await Setting.updateOne(
    { key: "attendance_policy" },
    {
      $setOnInsert: {
        key: "attendance_policy",
        data: {
          workHoursPerDay: 9,
          gracePeriodMinutes: 15,
          halfDayThresholdHours: 4.5,
          allowSelfCheckIn: true,
          weekendDays: ["Saturday", "Sunday"],
        },
      },
    },
    { upsert: true }
  );

  return { seeded: true, message: "Database seeded successfully" };
}
