import mongoose from "mongoose";

const occurrenceSchema = new mongoose.Schema(
  {
    scheduledDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "skipped"],
      default: "pending",
    },
    rescheduledTo: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    completedAt: Date,
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      enum: ["mood", "breathing", "journal", "assessment", "custom"],
    },
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    preferredTime: {
      type: String,
      default: "",
      match: /^$|^(?:[01]\d|2[0-3]):[0-5]\d$/,
    },
    assessmentType: {
      type: String,
      enum: ["PHQ-9", "GAD-7", "PSS-10", "CUSTOM"],
    },
    paused: {
      type: Boolean,
      default: false,
    },
    archivedAt: Date,
    occurrences: {
      type: [occurrenceSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const wellnessPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    activities: {
      type: [activitySchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model("WellnessPlan", wellnessPlanSchema);
