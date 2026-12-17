import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPayslip extends Document {
  employee: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  month: string; // e.g. "Dec 2026"
  year: number;
  payrollPeriod: string; // e.g. "01 Dec - 31 Dec 2026"
  grossSalary: number;
  deductions: number;
  netSalary: number;
  earnings: {
    basic: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
  };
  deductionDetails: {
    pf: number;
    esi: number;
    professionalTax: number;
    tds: number;
  };
  status: "Paid" | "Pending";
  generatedAt: Date;
}

const PayslipSchema = new Schema<IPayslip>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    month: { type: String, required: true },
    year: { type: Number, required: true },
    payrollPeriod: { type: String, required: true },
    grossSalary: { type: Number, required: true },
    deductions: { type: Number, required: true },
    netSalary: { type: Number, required: true },
    earnings: {
      basic: Number,
      hra: Number,
      conveyance: Number,
      specialAllowance: Number,
    },
    deductionDetails: {
      pf: Number,
      esi: Number,
      professionalTax: Number,
      tds: Number,
    },
    status: { type: String, enum: ["Paid", "Pending"], default: "Paid" },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Payslip: Model<IPayslip> =
  mongoose.models.Payslip || mongoose.model<IPayslip>("Payslip", PayslipSchema);

export default Payslip;
