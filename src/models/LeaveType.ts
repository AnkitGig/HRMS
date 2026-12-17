import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeaveType extends Document {
  name: string;
  code: "CL" | "EL" | "SL" | "PL" | string;
  daysPerYear: number;
  carryForward: boolean;
  paid: boolean;
  color: string;
  status: "Active" | "Inactive";
}

const LeaveTypeSchema = new Schema<ILeaveType>(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true, uppercase: true },
    daysPerYear: { type: Number, required: true, default: 12 },
    carryForward: { type: Boolean, default: false },
    paid: { type: Boolean, default: true },
    color: { type: String, default: "blue" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

const LeaveType: Model<ILeaveType> =
  mongoose.models.LeaveType || mongoose.model<ILeaveType>("LeaveType", LeaveTypeSchema);

export default LeaveType;
