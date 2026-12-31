import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPerformanceReview extends Document {
  employee: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  reviewPeriod: string; // e.g. "Q4 2026"
  rating: number; // 1 - 5
  goalsCompleted: number; // 0 - 100
  kpis: {
    quality: number;
    productivity: number;
    teamwork: number;
    punctuality: number;
  };
  strengths: string;
  improvements: string;
  comments: string;
  status: "Draft" | "Submitted" | "Acknowledged";
  reviewedBy: string;
}

const PerformanceReviewSchema = new Schema<IPerformanceReview>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    department: { type: String, default: "" },
    designation: { type: String, default: "" },
    reviewPeriod: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    goalsCompleted: { type: Number, default: 80, min: 0, max: 100 },
    kpis: {
      quality: { type: Number, default: 4, min: 1, max: 5 },
      productivity: { type: Number, default: 4, min: 1, max: 5 },
      teamwork: { type: Number, default: 4, min: 1, max: 5 },
      punctuality: { type: Number, default: 4, min: 1, max: 5 },
    },
    strengths: { type: String, default: "" },
    improvements: { type: String, default: "" },
    comments: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Draft", "Submitted", "Acknowledged"],
      default: "Submitted",
    },
    reviewedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

const PerformanceReview: Model<IPerformanceReview> =
  mongoose.models.PerformanceReview ||
  mongoose.model<IPerformanceReview>(
    "PerformanceReview",
    PerformanceReviewSchema
  );

export default PerformanceReview;
