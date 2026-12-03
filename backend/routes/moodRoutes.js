import express from "express";
import MoodEntry from "../models/MoodEntry.js";
import StudentProfile from "../models/StudentProfile.js";
import { isMoodSharingEnabled } from "../services/moodSharingService.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/stats", protect, requireRole(["student"]), async (req, res) => {
  try {
    const entries = await MoodEntry.find({ user: req.user._id })
      .select("mood date")
      .sort({ date: -1 })
      .lean();
    const now = new Date();
    const today = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );
    const weekStart = today - 6 * 24 * 60 * 60 * 1000;
    const todayKey = new Date(today).toISOString().slice(0, 10);
    const dayKeys = new Set(
      entries
        .filter((entry) => entry.date)
        .map((entry) => new Date(entry.date).toISOString().slice(0, 10))
    );

    let streakStart = today;
    if (!dayKeys.has(todayKey)) {
      streakStart -= 24 * 60 * 60 * 1000;
    }

    let currentStreak = 0;
    while (
      dayKeys.has(new Date(streakStart).toISOString().slice(0, 10))
    ) {
      currentStreak += 1;
      streakStart -= 24 * 60 * 60 * 1000;
    }

    const weekEntries = entries.filter(
      (entry) => new Date(entry.date).getTime() >= weekStart
    );
    const averageMood = weekEntries.length
      ? weekEntries.reduce((sum, entry) => sum + entry.mood, 0) /
        weekEntries.length
      : null;
    const todayEntry = entries.find(
      (entry) =>
        entry.date &&
        new Date(entry.date).toISOString().slice(0, 10) === todayKey
    );

    res.json({
      totalEntries: entries.length,
      weeklyAverage:
        averageMood === null ? null : Number(averageMood.toFixed(1)),
      currentStreak,
      todayMood: todayEntry?.mood ?? null,
    });
  } catch (err) {
    console.error("Failed to fetch mood statistics:", err);
    res.status(500).json({ message: "Failed to fetch mood statistics" });
  }
});

router.post("/", protect, requireRole(["student"]), async (req, res) => {
  try {
    const { mood, note, date, shareWithCounselor = false } = req.body;
    if (typeof shareWithCounselor !== "boolean") {
      return res.status(400).json({
        message: "shareWithCounselor must be a boolean",
      });
    }
    if (shareWithCounselor) {
      const profile = await StudentProfile.findOne({
        userId: req.user._id,
      }).select("shareMoodWithCounselor");
      if (!(await isMoodSharingEnabled(req.user._id, profile))) {
        return res.status(403).json({
          message: "Enable counselor sharing in your profile first",
        });
      }
    }
    const entry = await MoodEntry.create({
      user: req.user._id,
      mood,
      note,
      shareWithCounselor,
      date: date || Date.now()
    });
    res.status(201).json(entry);
  } catch (err) {
    res.status(400).json({ message: "Could not save mood entry" });
  }
});


router.get("/", protect, requireRole(["student"]), async (req, res) => {
  try {
    const entries = await MoodEntry.find({ user: req.user._id })
      .sort({ date: -1 })
      .limit(14); 
    res.json(entries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;