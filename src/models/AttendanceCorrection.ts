import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAttendanceCorrection extends Document {
  employee: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string; // YYYY-MM-DD
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewedBy?: string;
  reviewRemarks?: string;
}

const AttendanceCorrectionSchema = new Schema<IAttendanceCorrection>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: "" },
    date: { type: String, required: true },
    requestedCheckIn: { type: String, required: true },
    requestedCheckOut: { type: String, required: true },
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

const AttendanceCorrection: Model<IAttendanceCorrection> =
  mongoose.models.AttendanceCorrection ||
  mongoose.model<IAttendanceCorrection>(
    "AttendanceCorrection",
    AttendanceCorrectionSchema
  );

export default AttendanceCorrection;
