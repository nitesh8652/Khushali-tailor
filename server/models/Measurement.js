import mongoose from "mongoose";

const measurementSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    chest: { type: Number, min: 0 },
    waist: { type: Number, min: 0 },
    hips: { type: Number, min: 0 },
    shoulders: { type: Number, min: 0 },
    sleeveLength: { type: Number, min: 0 },
    inseam: { type: Number, min: 0 },
    neck: { type: Number, min: 0 },
    notes: { type: String, default: "" }
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const Measurement = mongoose.model("Measurement", measurementSchema);
export default Measurement;
