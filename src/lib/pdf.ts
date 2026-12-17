import jsPDF from "jspdf";

export function downloadPayslipPdf(payslip: {
  employeeName: string;
  employeeId: string;
  month: string;
  payrollPeriod: string;
  grossSalary: number;
  deductions: number;
  netSalary: number;
  earnings?: {
    basic?: number;
    hra?: number;
    conveyance?: number;
    specialAllowance?: number;
  };
  deductionDetails?: {
    pf?: number;
    esi?: number;
    professionalTax?: number;
    tds?: number;
  };
}) {
  const doc = new jsPDF();
  doc.setFillColor(11, 42, 85);
  doc.rect(0, 0, 210, 32, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("HRMS Enterprise Pvt. Ltd.", 14, 15);
  doc.setFontSize(11);
  doc.text(`Payslip for ${payslip.month} (${payslip.payrollPeriod})`, 14, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text(`Employee Name: ${payslip.employeeName}`, 14, 46);
  doc.text(`Employee ID: ${payslip.employeeId}`, 14, 54);

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 62, 196, 62);

  doc.setFontSize(13);
  doc.text("Earnings", 14, 74);
  doc.text("Deductions", 112, 74);

  doc.setFontSize(11);
  const e = payslip.earnings || {};
  const d = payslip.deductionDetails || {};

  doc.text(`Basic Salary: INR ${(e.basic || 0).toLocaleString("en-IN")}`, 14, 84);
  doc.text(`HRA: INR ${(e.hra || 0).toLocaleString("en-IN")}`, 14, 92);
  doc.text(`Conveyance: INR ${(e.conveyance || 0).toLocaleString("en-IN")}`, 14, 100);
  doc.text(`Special Allowance: INR ${(e.specialAllowance || 0).toLocaleString("en-IN")}`, 14, 108);

  doc.text(`PF (Employee): INR ${(d.pf || 0).toLocaleString("en-IN")}`, 112, 84);
  doc.text(`ESI: INR ${(d.esi || 0).toLocaleString("en-IN")}`, 112, 92);
  doc.text(`Professional Tax: INR ${(d.professionalTax || 0).toLocaleString("en-IN")}`, 112, 100);
  doc.text(`TDS: INR ${(d.tds || 0).toLocaleString("en-IN")}`, 112, 108);

  doc.line(14, 118, 196, 118);

  doc.setFontSize(12);
  doc.text(`Gross Salary: INR ${payslip.grossSalary.toLocaleString("en-IN")}`, 14, 128);
  doc.text(`Total Deductions: INR ${payslip.deductions.toLocaleString("en-IN")}`, 14, 136);
  doc.setFontSize(14);
  doc.text(`Net Salary (In-hand): INR ${payslip.netSalary.toLocaleString("en-IN")}`, 14, 148);

  doc.save(`Payslip-${payslip.employeeId}-${payslip.month.replace(/\s+/g, "-")}.pdf`);
}

export function downloadEmployeeProfilePdf(emp: {
  employeeId: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  employmentType: string;
  status: string;
  location?: string;
  joiningDate?: string;
}) {
  const doc = new jsPDF();
  doc.setFillColor(11, 42, 85);
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("Employee Profile Summary", 14, 16);
  doc.setFontSize(11);
  doc.text(`${emp.name} (${emp.employeeId})`, 14, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  const rows = [
    ["Employee ID", emp.employeeId],
    ["Full Name", emp.name],
    ["Email", emp.email],
    ["Phone", emp.phone || "-"],
    ["Department", emp.department],
    ["Designation", emp.designation],
    ["Employment Type", emp.employmentType],
    ["Status", emp.status],
    ["Location", emp.location || "-"],
    ["Joining Date", emp.joiningDate ? new Date(emp.joiningDate).toDateString() : "-"],
  ];

  let y = 46;
  for (const [label, value] of rows) {
    doc.text(`${label}:`, 14, y);
    doc.text(String(value), 70, y);
    y += 10;
  }

  doc.save(`Profile-${emp.employeeId}.pdf`);
}
