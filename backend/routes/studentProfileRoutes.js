import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import StudentProfile from "../models/StudentProfile.js";
import MoodEntry from "../models/MoodEntry.js";
import Consent from "../models/Consent.js";
import { resolveMoodSharingEnabled } from "../services/moodSharingService.js";
import {
  getProfile,
  updateProfile,
  updatePreferences,
  getProfileCompletion,
  updateProfilePicture,
} from "../controllers/studentProfileController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import { verifyProfileOwnership } from "../middleware/ownership.js";

const router = express.Router();

router.get(
  "/counselor",
  protect,
  requireRole(["counselor"]),
  async (req, res) => {
    try {
      const students = await User.find({ role: "student" })
        .select("name email isActive")
        .sort({ name: 1 })
        .lean();
      const studentIds = students.map((student) => student._id);
      const profiles = await StudentProfile.find({ userId: { $in: studentIds } })
        .select("userId shareMoodWithCounselor")
        .lean();
      const profilesByUser = new Map(
        profiles.map((profile) => [String(profile.userId), profile])
      );
      const consents = await Consent.find({
        userId: { $in: studentIds },
        consentType: "counselor_sharing",
      })
        .select("userId isAccepted createdAt")
        .sort({ createdAt: -1 })
        .lean();
      const consentsByUser = new Map();
      for (const consent of consents) {
        const key = String(consent.userId);
        if (!consentsByUser.has(key)) {
          consentsByUser.set(key, consent);
        }
      }
      const sharingIds = students
        .filter((student) =>
          resolveMoodSharingEnabled(
            profilesByUser.get(String(student._id)),
            consentsByUser.get(String(student._id))
          )
        )
        .map((student) => student._id);
      const legacyConsentIds = students
        .filter(
          (student) =>
            consentsByUser.get(String(student._id))?.isAccepted === true
        )
        .map((student) => student._id);

      const moodSummaries = sharingIds.length
        ? await MoodEntry.aggregate([
            {
              $match: {
                user: { $in: sharingIds },
                $or: [
                  { shareWithCounselor: true },
                  {
                    user: { $in: legacyConsentIds },
                    shareWithCounselor: { $exists: false },
                  },
                ],
              },
            },
            { $sort: { date: -1 } },
            {
              $group: {
                _id: "$user",
                mood: { $first: "$mood" },
                date: { $first: "$date" },
              },
            },
          ])
        : [];
      const summariesByUser = new Map(
        moodSummaries.map((entry) => [String(entry._id), entry])
      );

      res.json(
        students.map((student) => {
          const canViewMood = resolveMoodSharingEnabled(
            profilesByUser.get(String(student._id)),
            consentsByUser.get(String(student._id))
          );
          return {
            ...student,
            canViewMood,
            latestSharedMood: canViewMood
              ? summariesByUser.get(String(student._id)) || null
              : null,
          };
        })
      );
    } catch (error) {
      console.error("Failed to fetch counselor student directory:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  }
);

router.get(
  "/counselor/:studentId/moods",
  protect,
  requireRole(["counselor"]),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.studentId)) {
        return res.status(400).json({ message: "Invalid student ID" });
      }

      const student = await User.findOne({
        _id: req.params.studentId,
        role: "student",
      })
        .select("name email isActive")
        .lean();
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const profile = await StudentProfile.findOne({
        userId: student._id,
      }).select("shareMoodWithCounselor");
      const consent = await Consent.findOne({
        userId: student._id,
        consentType: "counselor_sharing",
      })
        .select("isAccepted")
        .sort({ createdAt: -1 });
      if (!resolveMoodSharingEnabled(profile, consent)) {
        return res.json({ student, canViewMood: false, entries: [] });
      }

      const sharingFilter = consent?.isAccepted
        ? {
            $or: [
              { shareWithCounselor: true },
              { shareWithCounselor: { $exists: false } },
            ],
          }
        : { shareWithCounselor: true };
      const entries = await MoodEntry.find({
        user: student._id,
        ...sharingFilter,
      })
        .select("mood note date")
        .sort({ date: -1 })
        .limit(30)
        .lean();

      res.json({ student, canViewMood: true, entries });
    } catch (error) {
      console.error("Failed to fetch shared student mood history:", error);
      res.status(500).json({ message: "Failed to fetch student mood history" });
    }
  }
);

// All routes require authentication and student role
router.use(protect);
router.use(requireRole(["student"]));
router.use(verifyProfileOwnership);

// @route   GET /api/students/profile
router.get("/profile", getProfile);

// @route   PUT /api/students/profile
router.put("/profile", updateProfile);

// @route   PATCH /api/students/profile/preferences
router.patch("/profile/preferences", updatePreferences);

// @route   PATCH /api/students/profile/picture
router.patch("/profile/picture", updateProfilePicture);

// @route   GET /api/students/profile/completion
router.get("/profile/completion", getProfileCompletion);

export default router;
