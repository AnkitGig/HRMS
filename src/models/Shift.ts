import mongoose, { Schema, Document, Model } from "mongoose";

export interface IShift extends Document {
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  workingDays: string[];
  status: "Active" | "Inactive";
}

const ShiftSchema = new Schema<IShift>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    graceMinutes: { type: Number, default: 15 },
    workingDays: {
      type: [String],
      default: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

const Shift: Model<IShift> =
  mongoose.models.Shift || mongoose.model<IShift>("Shift", ShiftSchema);

export default Shift;
