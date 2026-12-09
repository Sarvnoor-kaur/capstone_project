import WellnessPlan from "../models/WellnessPlan.js";

export const getUtcDateKey = (date = new Date()) => date.toISOString().slice(0, 10);

const getWeekday = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`).getUTCDay();

const ensureOccurrence = (activity, scheduledDate) => {
  let occurrence = activity.occurrences.find(
    (item) => item.scheduledDate === scheduledDate
  );
  if (!occurrence) {
    activity.occurrences.push({ scheduledDate });
    occurrence = activity.occurrences[activity.occurrences.length - 1];
  }
  return occurrence;
};

export const recordPlannedActivityCompletion = async (
  userId,
  { type, assessmentType, date = getUtcDateKey() }
) => {
  const plan = await WellnessPlan.findOne({ userId });
  if (!plan) return false;

  const activity = plan.activities.find(
    (item) =>
      !item.paused &&
      !item.archivedAt &&
      item.type === type &&
      (item.dayOfWeek === getWeekday(date) ||
        item.occurrences.some(
          (occurrence) =>
            occurrence.rescheduledTo === date && occurrence.status === "pending"
        )) &&
      (type !== "assessment" ||
        !item.assessmentType ||
        item.assessmentType === assessmentType)
  );
  if (!activity) return false;

  const occurrence =
    activity.occurrences.find((item) => item.rescheduledTo === date) ||
    ensureOccurrence(activity, date);
  occurrence.status = "completed";
  occurrence.completedAt = new Date();
  occurrence.rescheduledTo = undefined;
  await plan.save();
  return true;
};
