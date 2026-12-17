import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeaveRequest extends Document {
  employee: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: string;
  leaveCode: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewedBy?: string;
  reviewRemarks?: string;
}

const LeaveRequestSchema = new Schema<ILeaveRequest>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: "" },
    leaveType: { type: String, required: true },
    leaveCode: { type: String, default: "CL" },
    fromDate: { type: String, required: true },
    toDate: { type: String, required: true },
    days: { type: Number, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    reviewedBy: { type: String, default: "" },
    reviewRemarks: { type: String, default: "" },
  },
  { timestamps: true }
);

const LeaveRequest: Model<ILeaveRequest> =
  mongoose.models.LeaveRequest ||
  mongoose.model<ILeaveRequest>("LeaveRequest", LeaveRequestSchema);

export default LeaveRequest;
