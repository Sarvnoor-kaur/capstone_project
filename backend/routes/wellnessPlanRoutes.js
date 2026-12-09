import express from "express";
import {
  completeActivity,
  createActivity,
  deleteActivity,
  getWellnessPlan,
  rescheduleActivity,
  skipActivity,
  updateActivity,
} from "../controllers/wellnessPlanController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect, requireRole(["student"]));

router.get("/", getWellnessPlan);
router.post("/activities", createActivity);
router.patch("/activities/:activityId", updateActivity);
router.delete("/activities/:activityId", deleteActivity);
router.post("/activities/:activityId/complete", completeActivity);
router.post("/activities/:activityId/skip", skipActivity);
router.post("/activities/:activityId/reschedule", rescheduleActivity);

export default router;
