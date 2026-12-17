import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAttendance extends Document {
  employee: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string; // YYYY-MM-DD
  checkIn: string;
  checkOut: string;
  workHours: number;
  status: "Present" | "Absent" | "Half Day" | "On Leave" | "Holiday" | "Late";
  shift: string;
  notes: string;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: "" },
    date: { type: String, required: true },
    checkIn: { type: String, default: "" },
    checkOut: { type: String, default: "" },
    workHours: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Present", "Absent", "Half Day", "On Leave", "Holiday", "Late"],
      default: "Present",
    },
    shift: { type: String, default: "General Shift (09:30 - 18:30)" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

AttendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

const Attendance: Model<IAttendance> =
  mongoose.models.Attendance || mongoose.model<IAttendance>("Attendance", AttendanceSchema);

export default Attendance;
