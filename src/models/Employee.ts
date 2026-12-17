import mongoose, { Schema, Document, Model } from "mongoose";

export interface IEmployeeDocument {
  title: string;
  category: string;
  url: string;
  publicId?: string;
  uploadedAt: Date;
}

export interface IEmployeeAsset {
  assetName: string;
  assetCode: string;
  category: string;
  assignedDate: Date;
  status: "Assigned" | "Returned";
}

export interface IActivityLog {
  action: string;
  description: string;
  performedBy: string;
  timestamp: Date;
}

export interface IEmployee extends Document {
  employeeId: string;
  name: string;
  email: string;
  password: string;
  role: "Admin" | "HR" | "Employee";
  phone: string;
  avatar: string;
  avatarPublicId?: string;
  department: string;
  designation: string;
  shift: string;
  employmentType: "Full Time" | "Part Time" | "Contract" | "Intern";
  status: "Active" | "Probation" | "On Leave" | "Inactive";
  joiningDate: Date;
  location: string;
  personalInfo: {
    dob?: string;
    gender?: string;
    maritalStatus?: string;
    bloodGroup?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    panNumber?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  leaveBalance: {
    cl: { total: number; used: number };
    el: { total: number; used: number };
    sl: { total: number; used: number };
    pl: { total: number; used: number };
  };
  salary: {
    annualCtc: number;
    monthlyGross: number;
    basicSalary: number;
    hra: number;
    conveyance: number;
    specialAllowance: number;
    pfEmployee: number;
    esi: number;
    professionalTax: number;
    tds: number;
    nextPayDate: string;
  };
  documents: IEmployeeDocument[];
  assets: IEmployeeAsset[];
  activityLogs: IActivityLog[];
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["Admin", "HR", "Employee"], default: "Employee" },
    phone: { type: String, default: "" },
    avatar: { type: String, default: "" },
    avatarPublicId: { type: String, default: "" },
    department: { type: String, default: "Information Technology" },
    designation: { type: String, default: "Software Engineer" },
    shift: { type: String, default: "General Shift (09:30 - 18:30)" },
    employmentType: {
      type: String,
      enum: ["Full Time", "Part Time", "Contract", "Intern"],
      default: "Full Time",
    },
    status: {
      type: String,
      enum: ["Active", "Probation", "On Leave", "Inactive"],
      default: "Active",
    },
    joiningDate: { type: Date, default: Date.now },
    location: { type: String, default: "Indore, Madhya Pradesh" },
    personalInfo: {
      dob: { type: String, default: "" },
      gender: { type: String, default: "" },
      maritalStatus: { type: String, default: "" },
      bloodGroup: { type: String, default: "" },
      address: { type: String, default: "" },
      emergencyContactName: { type: String, default: "" },
      emergencyContactPhone: { type: String, default: "" },
      panNumber: { type: String, default: "" },
      bankName: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      ifscCode: { type: String, default: "" },
    },
    leaveBalance: {
      cl: { total: { type: Number, default: 12 }, used: { type: Number, default: 0 } },
      el: { total: { type: Number, default: 15 }, used: { type: Number, default: 0 } },
      sl: { total: { type: Number, default: 10 }, used: { type: Number, default: 0 } },
      pl: { total: { type: Number, default: 5 }, used: { type: Number, default: 0 } },
    },
    salary: {
      annualCtc: { type: Number, default: 1200000 },
      monthlyGross: { type: Number, default: 100000 },
      basicSalary: { type: Number, default: 50000 },
      hra: { type: Number, default: 20000 },
      conveyance: { type: Number, default: 5000 },
      specialAllowance: { type: Number, default: 25000 },
      pfEmployee: { type: Number, default: 6000 },
      esi: { type: Number, default: 1500 },
      professionalTax: { type: Number, default: 200 },
      tds: { type: Number, default: 12300 },
      nextPayDate: { type: String, default: "31 Dec 2026" },
    },
    documents: [
      {
        title: String,
        category: String,
        url: String,
        publicId: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    assets: [
      {
        assetName: String,
        assetCode: String,
        category: String,
        assignedDate: { type: Date, default: Date.now },
        status: { type: String, enum: ["Assigned", "Returned"], default: "Assigned" },
      },
    ],
    activityLogs: [
      {
        action: String,
        description: String,
        performedBy: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Employee: Model<IEmployee> =
  mongoose.models.Employee || mongoose.model<IEmployee>("Employee", EmployeeSchema);

export default Employee;
