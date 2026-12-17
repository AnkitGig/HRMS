import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDesignation extends Document {
  title: string;
  department: string;
  level: string;
  description: string;
  status: "Active" | "Inactive";
}

const DesignationSchema = new Schema<IDesignation>(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true },
    level: { type: String, default: "Mid-Level" },
    description: { type: String, default: "" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

const Designation: Model<IDesignation> =
  mongoose.models.Designation ||
  mongoose.model<IDesignation>("Designation", DesignationSchema);

export default Designation;
