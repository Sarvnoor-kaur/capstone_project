import mongoose from "mongoose";

const supportRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    topic: { type: String, required: true },
    preferredMode: {
      type: String,
      enum: ["email", "call", "in_person"],
      default: "email",
    },
    appointmentSlot: {
      type: String,
    },
    appointmentTimezoneOffset: {
      type: Number,
      min: -840,
      max: 840,
    },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "in_progress", "closed"],
      default: "open",
    },
    counselorNote: String,
  },
  { timestamps: true }
);

supportRequestSchema.index(
  { appointmentSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      preferredMode: "in_person",
      appointmentSlot: { $type: "string" },
    },
  }
);

export default mongoose.model("SupportRequest", supportRequestSchema);