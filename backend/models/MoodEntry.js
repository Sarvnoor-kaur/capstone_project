import mongoose from "mongoose";

const moodEntrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mood: { type: Number, min: 1, max: 5, required: true },
    note: { type: String },
    shareWithCounselor: { type: Boolean, default: false },
    date: { type: Date, default: Date.now },
    dayKey: { type: String },
  },
  { timestamps: true }
);

moodEntrySchema.index(
  { user: 1, dayKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dayKey: { $type: "string" } },
  }
);

export default mongoose.model("MoodEntry", moodEntrySchema);