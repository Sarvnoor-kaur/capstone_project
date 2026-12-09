import test from "node:test";
import assert from "node:assert/strict";
import WellnessPlan from "../models/WellnessPlan.js";
import {
  completeActivity,
  createActivity,
  summarizeWeek,
  updateActivity,
} from "../controllers/wellnessPlanController.js";
import { recordPlannedActivityCompletion } from "../services/wellnessPlanProgress.js";
import wellnessPlanRoutes from "../routes/wellnessPlanRoutes.js";
import { protect } from "../middleware/authMiddleware.js";

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("wellness plans are unique per user and validate recurring schedule fields", () => {
  const indexes = WellnessPlan.schema.indexes();
  assert.ok(indexes.some(([fields, options]) => fields.userId === 1 && options.unique));

  const plan = new WellnessPlan({
    userId: "507f1f77bcf86cd799439011",
    activities: [
      {
        title: "Journal",
        type: "journal",
        dayOfWeek: 8,
        preferredTime: "25:90",
      },
    ],
  });
  const error = plan.validateSync();
  assert.ok(error);
  assert.ok(error.errors["activities.0.dayOfWeek"]);
  assert.ok(error.errors["activities.0.preferredTime"]);
});

test("wellness plan endpoints require authentication and the student role", () => {
  const guards = wellnessPlanRoutes.stack
    .filter((layer) => !layer.route)
    .map((layer) => layer.handle);
  assert.equal(guards.length, 2);
  assert.equal(guards[0], protect);
  const response = createResponse();
  let nextCalled = false;
  guards[1](
    { user: { role: "counselor" } },
    response,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("create activity rejects invalid input before writing a plan", async () => {
  const response = createResponse();
  await createActivity(
    {
      user: { _id: "student-1" },
      body: { title: "  ", type: "mood", dayOfWeek: 1 },
    },
    response
  );
  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /title/i);
});

test("create activity persists the validated schedule for the authenticated user", async () => {
  const originalFindOneAndUpdate = WellnessPlan.findOneAndUpdate;
  const plan = { activities: [], save: async () => {} };
  let query;
  WellnessPlan.findOneAndUpdate = async (value) => {
    query = value;
    return plan;
  };
  try {
    const response = createResponse();
    await createActivity(
      {
        user: { _id: "student-1" },
        body: {
          title: "Morning mood check",
          type: "mood",
          dayOfWeek: 1,
          preferredTime: "09:00",
        },
      },
      response
    );
    assert.equal(response.statusCode, 201);
    assert.deepEqual(query, { userId: "student-1" });
    assert.equal(plan.activities[0].title, "Morning mood check");
  } finally {
    WellnessPlan.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("activity updates only query the authenticated user's plan", async () => {
  const originalFindOne = WellnessPlan.findOne;
  let query;
  WellnessPlan.findOne = async (value) => {
    query = value;
    return null;
  };
  try {
    const response = createResponse();
    await updateActivity(
      { user: { _id: "student-1" }, params: { activityId: "activity-1" }, body: { paused: true } },
      response
    );
    assert.deepEqual(query, { userId: "student-1" });
    assert.equal(response.statusCode, 404);
  } finally {
    WellnessPlan.findOne = originalFindOne;
  }
});

test("students can edit an activity in their own plan", async () => {
  const originalFindOne = WellnessPlan.findOne;
  const activity = {
    _id: "activity-1",
    title: "Journal",
    type: "journal",
    dayOfWeek: 1,
    preferredTime: "",
    paused: false,
    archivedAt: null,
  };
  const activities = [activity];
  activities.id = (id) => activities.find((item) => item._id === id);
  WellnessPlan.findOne = async () => ({ activities, save: async () => {} });
  try {
    const response = createResponse();
    await updateActivity(
      {
        user: { _id: "student-1" },
        params: { activityId: "activity-1" },
        body: { dayOfWeek: 3, paused: true },
      },
      response
    );
    assert.equal(response.statusCode, 200);
    assert.equal(activity.dayOfWeek, 3);
    assert.equal(activity.paused, true);
  } finally {
    WellnessPlan.findOne = originalFindOne;
  }
});

test("completion records an occurrence only on the activity's scheduled weekday", async () => {
  const originalFindOne = WellnessPlan.findOne;
  const now = new Date();
  const scheduledDate = now.toISOString().slice(0, 10);
  const activityId = "activity-1";
  const activity = {
    _id: activityId,
    dayOfWeek: now.getUTCDay(),
    archivedAt: null,
    occurrences: [],
  };
  activity.occurrences.create = (value) => ({ ...value });
  const activities = [activity];
  activities.id = (id) => activities.find((item) => item._id === id);
  const plan = { activities, save: async () => {} };
  WellnessPlan.findOne = async (query) => {
    assert.deepEqual(query, { userId: "student-1" });
    return plan;
  };

  try {
    const response = createResponse();
    await completeActivity(
      {
        user: { _id: "student-1" },
        params: { activityId },
        body: { scheduledDate },
      },
      response
    );
    assert.equal(response.statusCode, 200);
    assert.equal(activity.occurrences[0].status, "completed");
  } finally {
    WellnessPlan.findOne = originalFindOne;
  }
});

test("rescheduling stores a new date without changing the recurring schedule", async () => {
  const originalFindOne = WellnessPlan.findOne;
  const scheduledDate = "2026-12-07";
  const activity = {
    _id: "activity-1",
    dayOfWeek: 1,
    archivedAt: null,
    occurrences: [],
  };
  const activities = [activity];
  activities.id = (id) => activities.find((item) => item._id === id);
  const plan = { activities, save: async () => {} };
  WellnessPlan.findOne = async () => plan;
  try {
    const response = createResponse();
    await wellnessPlanRoutes.stack
      .find((layer) => layer.route?.path === "/activities/:activityId/reschedule")
      .route.stack.at(-1).handle(
        {
          user: { _id: "student-1" },
          params: { activityId: "activity-1" },
          body: { scheduledDate, rescheduledTo: "2026-12-09" },
        },
        response
      );
    assert.equal(response.statusCode, 200);
    assert.equal(activity.occurrences[0].scheduledDate, scheduledDate);
    assert.equal(activity.occurrences[0].rescheduledTo, "2026-12-09");
  } finally {
    WellnessPlan.findOne = originalFindOne;
  }
});

test("automatic feature completion is saved against the owning user's plan", async () => {
  const originalFindOne = WellnessPlan.findOne;
  const today = new Date();
  const activity = {
    type: "journal",
    dayOfWeek: today.getUTCDay(),
    paused: false,
    archivedAt: null,
    occurrences: [],
  };
  const plan = { activities: [activity], save: async () => {} };
  let query;
  WellnessPlan.findOne = async (value) => {
    query = value;
    return plan;
  };
  try {
    const completed = await recordPlannedActivityCompletion("student-1", {
      type: "journal",
      date: today.toISOString().slice(0, 10),
    });
    assert.equal(completed, true);
    assert.deepEqual(query, { userId: "student-1" });
    assert.equal(activity.occurrences[0].status, "completed");
  } finally {
    WellnessPlan.findOne = originalFindOne;
  }
});

test("skipped activities do not reduce the weekly completion percentage", () => {
  assert.deepEqual(
    summarizeWeek([
      { status: "completed" },
      { status: "pending" },
      { status: "skipped" },
    ]),
    {
      completed: 1,
      pending: 1,
      skipped: 1,
      total: 2,
      completionRate: 50,
    }
  );
});
