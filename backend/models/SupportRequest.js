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
    // Set when a counselor accepts a call request and its Google Meet is created.
    meetLink: String,
    calendarEventId: String,
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    acceptedAt: Date,
  },
  { timestamps: true }
);

// Modes where the student books a 30-minute session slot.
export const SCHEDULED_MODES = ["in_person", "call"];

// One counselor session per slot, whether it is in person or a call.
supportRequestSchema.index(
  { appointmentSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      appointmentSlot: { $type: "string" },
    },
  }
);

export default mongoose.model("SupportRequest", supportRequestSchema);