import AssessmentAttempt from "../models/AssessmentAttempt.js";
import AssessmentDefinition from "../models/AssessmentDefinition.js";
import WellnessPlan from "../models/WellnessPlan.js";

const ACTIVITY_TYPES = new Set([
  "mood",
  "breathing",
  "journal",
  "assessment",
  "custom",
]);
const ASSESSMENT_TYPES = new Set(["PHQ-9", "GAD-7", "PSS-10", "CUSTOM"]);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const isDateKey = (value) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getWeekStart = (date = new Date()) => {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  return start;
};

const getDateForWeekday = (weekStart, weekday) => {
  const date = new Date(weekStart);
  date.setUTCDate(date.getUTCDate() + weekday);
  return date.toISOString().slice(0, 10);
};

const validateWeekStart = (value) => {
  if (value === undefined) return getWeekStart();
  if (!isDateKey(value) || new Date(`${value}T00:00:00.000Z`).getUTCDay() !== 0) {
    const error = new Error("weekStart must be a Sunday in YYYY-MM-DD format");
    error.status = 400;
    throw error;
  }
  return new Date(`${value}T00:00:00.000Z`);
};

const findActivity = (plan, activityId) =>
  plan.activities.id(activityId);

export const summarizeWeek = (activities) => {
  const visibleActivities = activities.filter((item) => item.status !== "skipped");
  const completed = visibleActivities.filter(
    (item) => item.status === "completed"
  ).length;
  return {
    completed,
    pending: visibleActivities.length - completed,
    skipped: activities.length - visibleActivities.length,
    total: visibleActivities.length,
    completionRate: visibleActivities.length
      ? Math.round((completed / visibleActivities.length) * 100)
      : 0,
  };
};

const getPendingAssessments = async (userId) => {
  const assessments = await AssessmentDefinition.find({ isActive: true })
    .select("_id name assessmentType description")
    .sort({ assessmentType: 1 })
    .lean();
  const completedIds = await AssessmentAttempt.distinct("assessmentId", {
    userId,
    status: "completed",
  });
  const completed = new Set(completedIds.map((id) => id.toString()));
  return assessments.filter((assessment) => !completed.has(assessment._id.toString()));
};

export const getWellnessPlan = async (req, res) => {
  try {
    const weekStart = validateWeekStart(req.query.weekStart);
    const weekStartKey = weekStart.toISOString().slice(0, 10);
    const weekEnd = new Date(weekStart.getTime() + 6 * DAY_MS)
      .toISOString()
      .slice(0, 10);
    const currentWeekStart = getWeekStart().toISOString().slice(0, 10);
    const isCurrentOrFutureWeek = weekStartKey >= currentWeekStart;
    const [plan, pendingAssessments] = await Promise.all([
      WellnessPlan.findOne({ userId: req.user._id }),
      getPendingAssessments(req.user._id),
    ]);

    const activities = [];
    if (plan) {
      for (const activity of plan.activities) {
        if (activity.archivedAt || activity.paused || !isCurrentOrFutureWeek) continue;
        const scheduledDate = getDateForWeekday(weekStart, activity.dayOfWeek);
        const occurrence = activity.occurrences.find(
          (item) => item.scheduledDate === scheduledDate
        );

        activities.push({
          id: activity._id,
          title: activity.title,
          type: activity.type,
          dayOfWeek: activity.dayOfWeek,
          preferredTime: activity.preferredTime,
          assessmentType: activity.assessmentType || null,
          paused: activity.paused,
          scheduledDate,
          date: occurrence?.rescheduledTo || scheduledDate,
          status: occurrence?.status || "pending",
          rescheduled: Boolean(occurrence?.rescheduledTo),
          completedAt: occurrence?.completedAt || null,
        });
      }

      for (const activity of plan.activities) {
        for (const occurrence of activity.occurrences) {
          if (
            ((occurrence.scheduledDate >= weekStartKey &&
              occurrence.scheduledDate <= weekEnd) ||
              (occurrence.rescheduledTo &&
                occurrence.rescheduledTo >= weekStartKey &&
                occurrence.rescheduledTo <= weekEnd)) &&
            !activities.some(
              (item) =>
                item.id.toString() === activity._id.toString() &&
                item.scheduledDate === occurrence.scheduledDate
            )
          ) {
            activities.push({
              id: activity._id,
              title: activity.title,
              type: activity.type,
              dayOfWeek: activity.dayOfWeek,
              preferredTime: activity.preferredTime,
              assessmentType: activity.assessmentType || null,
              paused: activity.paused,
              scheduledDate: occurrence.scheduledDate,
              date: occurrence.rescheduledTo || occurrence.scheduledDate,
              status: occurrence.status || "pending",
              rescheduled: Boolean(occurrence.rescheduledTo),
              completedAt: occurrence.completedAt || null,
            });
          }
        }
      }
    }

    activities.sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.preferredTime || "").localeCompare(b.preferredTime || "")
    );
    return res.json({
      plan: plan
        ? {
            id: plan._id,
            activities: plan.activities
              .filter((activity) => !activity.archivedAt)
              .map((activity) => ({
                id: activity._id,
                title: activity.title,
                type: activity.type,
                dayOfWeek: activity.dayOfWeek,
                preferredTime: activity.preferredTime,
                assessmentType: activity.assessmentType || null,
                paused: activity.paused,
              })),
          }
        : { id: null, activities: [] },
      week: {
        start: weekStartKey,
        end: weekEnd,
        activities,
        summary: summarizeWeek(activities),
      },
      pendingAssessments,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Failed to load wellness plan:", error);
    return res.status(500).json({ message: "Failed to load wellness plan" });
  }
};

const validateActivityInput = (body, { partial = false } = {}) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "An activity object is required";
  }
  const allowedFields = new Set([
    "title",
    "type",
    "dayOfWeek",
    "preferredTime",
    "assessmentType",
    "paused",
  ]);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return "Activity contains an unsupported field";
  }
  const updates = {};
  const fields = ["title", "type", "dayOfWeek", "preferredTime", "assessmentType", "paused"];
  for (const field of fields) {
    if (body[field] !== undefined) updates[field] = body[field];
  }
  if (!partial || updates.title !== undefined) {
    if (typeof updates.title !== "string" || !updates.title.trim() || updates.title.trim().length > 100) {
      return "Activity title must be between 1 and 100 characters";
    }
    updates.title = updates.title.trim();
  }
  if (!partial || updates.type !== undefined) {
    if (typeof updates.type !== "string" || !ACTIVITY_TYPES.has(updates.type)) {
      return "Choose a valid activity type";
    }
  }
  if (!partial || updates.dayOfWeek !== undefined) {
    if (!Number.isInteger(updates.dayOfWeek) || updates.dayOfWeek < 0 || updates.dayOfWeek > 6) {
      return "Choose a valid day of the week";
    }
  }
  if (updates.preferredTime !== undefined) {
    if (
      typeof updates.preferredTime !== "string" ||
      (updates.preferredTime !== "" && !TIME_PATTERN.test(updates.preferredTime))
    ) {
      return "Preferred time must use HH:MM format";
    }
  }
  if (updates.assessmentType !== undefined) {
    if (
      typeof updates.assessmentType !== "string" ||
      !ASSESSMENT_TYPES.has(updates.assessmentType)
    ) {
      return "Choose a valid assessment type";
    }
  }
  if (updates.paused !== undefined && typeof updates.paused !== "boolean") {
    return "paused must be a boolean";
  }
  if (updates.type && updates.type !== "assessment") {
    delete updates.assessmentType;
  }
  return updates;
};

export const createActivity = async (req, res) => {
  const validated = validateActivityInput(req.body);
  if (typeof validated === "string") {
    return res.status(400).json({ message: validated });
  }

  try {
    const plan = await WellnessPlan.findOneAndUpdate(
      { userId: req.user._id },
      { $setOnInsert: { userId: req.user._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    if (plan.activities.length >= 100) {
      return res.status(400).json({ message: "A plan can contain up to 100 activities" });
    }
    plan.activities.push(validated);
    await plan.save();
    return res.status(201).json({ activity: plan.activities.at(-1) });
  } catch (error) {
    console.error("Failed to create wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to create activity" });
  }
};

export const updateActivity = async (req, res) => {
  const validated = validateActivityInput(req.body, { partial: true });
  if (typeof validated === "string") {
    return res.status(400).json({ message: validated });
  }
  if (!Object.keys(validated).length) {
    return res.status(400).json({ message: "Provide at least one activity field to update" });
  }

  try {
    const plan = await WellnessPlan.findOne({ userId: req.user._id });
    const activity = plan && findActivity(plan, req.params.activityId);
    if (!activity || activity.archivedAt) {
      return res.status(404).json({ message: "Activity not found" });
    }
    Object.assign(activity, validated);
    if (validated.type && validated.type !== "assessment") {
      activity.assessmentType = undefined;
    }
    await plan.save();
    return res.json({ activity });
  } catch (error) {
    console.error("Failed to update wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to update activity" });
  }
};

const getOccurrenceRequest = (body, allowedFields = ["scheduledDate"]) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "A request body is required" };
  }
  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    return { error: "Request contains an unsupported field" };
  }
  if (!isDateKey(body.scheduledDate)) {
    return { error: "scheduledDate must use YYYY-MM-DD format" };
  }
  return { scheduledDate: body.scheduledDate };
};

const getOwnedActivity = async (req) => {
  const plan = await WellnessPlan.findOne({ userId: req.user._id });
  if (!plan) return { plan: null, activity: null };
  const activity = findActivity(plan, req.params.activityId);
  return { plan, activity: activity?.archivedAt ? null : activity };
};

export const completeActivity = async (req, res) => {
  const input = getOccurrenceRequest(req.body);
  if (input.error) {
    return res.status(400).json({ message: input.error });
  }
  const { scheduledDate } = input;
  try {
    const { plan, activity } = await getOwnedActivity(req);
    if (!activity) return res.status(404).json({ message: "Activity not found" });
    const weekday = new Date(`${scheduledDate}T00:00:00.000Z`).getUTCDay();
    if (weekday !== activity.dayOfWeek) {
      return res.status(400).json({ message: "Date does not match the activity schedule" });
    }
    const occurrence =
      activity.occurrences.find((item) => item.scheduledDate === scheduledDate) ||
      activity.occurrences.create({ scheduledDate });
    if (!activity.occurrences.includes(occurrence)) activity.occurrences.push(occurrence);
    occurrence.status = "completed";
    occurrence.completedAt = new Date();
    occurrence.rescheduledTo = undefined;
    await plan.save();
    return res.json({ activityId: activity._id, scheduledDate, status: "completed" });
  } catch (error) {
    console.error("Failed to complete wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to complete activity" });
  }
};

export const skipActivity = async (req, res) => {
  const input = getOccurrenceRequest(req.body);
  if (input.error) {
    return res.status(400).json({ message: input.error });
  }
  const { scheduledDate } = input;
  try {
    const { plan, activity } = await getOwnedActivity(req);
    if (!activity) return res.status(404).json({ message: "Activity not found" });
    if (new Date(`${scheduledDate}T00:00:00.000Z`).getUTCDay() !== activity.dayOfWeek) {
      return res.status(400).json({ message: "Date does not match the activity schedule" });
    }
    let occurrence = activity.occurrences.find(
      (item) => item.scheduledDate === scheduledDate
    );
    if (occurrence?.status === "completed") {
      return res.status(409).json({ message: "Completed activities cannot be skipped" });
    }
    if (!occurrence) {
      activity.occurrences.push({ scheduledDate, status: "skipped" });
      occurrence = activity.occurrences.at(-1);
    } else {
      occurrence.status = "skipped";
      occurrence.completedAt = undefined;
    }
    await plan.save();
    return res.json({ activityId: activity._id, scheduledDate, status: "skipped" });
  } catch (error) {
    console.error("Failed to skip wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to skip activity" });
  }
};

export const rescheduleActivity = async (req, res) => {
  const input = getOccurrenceRequest(req.body, ["scheduledDate", "rescheduledTo"]);
  if (input.error) {
    return res.status(400).json({ message: input.error });
  }
  const { scheduledDate } = input;
  const { rescheduledTo } = req.body;
  if (!isDateKey(rescheduledTo)) {
    return res.status(400).json({ message: "rescheduledTo must use YYYY-MM-DD format" });
  }
  try {
    const { plan, activity } = await getOwnedActivity(req);
    if (!activity) return res.status(404).json({ message: "Activity not found" });
    if (new Date(`${scheduledDate}T00:00:00.000Z`).getUTCDay() !== activity.dayOfWeek) {
      return res.status(400).json({ message: "Date does not match the activity schedule" });
    }
    let occurrence = activity.occurrences.find(
      (item) => item.scheduledDate === scheduledDate
    );
    if (occurrence?.status === "completed") {
      return res.status(409).json({ message: "Completed activities cannot be rescheduled" });
    }
    if (!occurrence) {
      activity.occurrences.push({ scheduledDate, rescheduledTo });
      occurrence = activity.occurrences.at(-1);
    } else {
      occurrence.rescheduledTo = rescheduledTo;
      occurrence.status = "pending";
      occurrence.completedAt = undefined;
    }
    await plan.save();
    return res.json({
      activityId: activity._id,
      scheduledDate,
      rescheduledTo,
      status: "pending",
    });
  } catch (error) {
    console.error("Failed to reschedule wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to reschedule activity" });
  }
};

export const deleteActivity = async (req, res) => {
  try {
    const plan = await WellnessPlan.findOne({ userId: req.user._id });
    const activity = plan && findActivity(plan, req.params.activityId);
    if (!activity || activity.archivedAt) {
      return res.status(404).json({ message: "Activity not found" });
    }
    activity.archivedAt = new Date();
    await plan.save();
    return res.json({ activityId: activity._id, archived: true });
  } catch (error) {
    console.error("Failed to delete wellness plan activity:", error);
    return res.status(500).json({ message: "Failed to delete activity" });
  }
};
