import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHoliday extends Document {
  name: string;
  date: string;
  type: "Public" | "Optional" | "Company";
  description: string;
}

const HolidaySchema = new Schema<IHoliday>(
  {
    name: { type: String, required: true },
    date: { type: String, required: true },
    type: { type: String, enum: ["Public", "Optional", "Company"], default: "Public" },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

const Holiday: Model<IHoliday> =
  mongoose.models.Holiday || mongoose.model<IHoliday>("Holiday", HolidaySchema);

export default Holiday;
