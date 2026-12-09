import test from "node:test";
import assert from "node:assert/strict";
import MoodEntry from "../models/MoodEntry.js";
import WellnessPlan from "../models/WellnessPlan.js";
import moodRoutes from "../routes/moodRoutes.js";

const getCreateHandler = () => {
  const route = moodRoutes.stack.find(
    (layer) => layer.route?.path === "/"
  ).route;
  return route.stack[route.stack.length - 1].handle;
};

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

test("mood entries have a unique per-user daily index for new entries", () => {
  const dailyIndex = MoodEntry.schema
    .indexes()
    .find(([fields]) => fields.user === 1 && fields.dayKey === 1);

  assert.ok(dailyIndex);
  assert.equal(dailyIndex[1].unique, true);
  assert.deepEqual(dailyIndex[1].partialFilterExpression, {
    dayKey: { $type: "string" },
  });
});

test("rejects a second mood entry for the current UTC day", async () => {
  const originalExists = MoodEntry.exists;
  const originalCreate = MoodEntry.create;
  const originalPlanFindOne = WellnessPlan.findOne;
  let createCalled = false;
  let query;
  MoodEntry.exists = async (value) => {
    query = value;
    return { _id: "existing-entry" };
  };
  MoodEntry.create = async () => {
    createCalled = true;
  };
  WellnessPlan.findOne = async () => null;

  try {
    const response = createResponse();
    await getCreateHandler()(
      {
        user: { _id: "student-1" },
        body: { mood: 4, date: "2000-01-01T00:00:00.000Z" },
      },
      response
    );

    assert.equal(response.statusCode, 409);
    assert.match(response.body.message, /already logged a mood today/i);
    assert.equal(query.user, "student-1");
    assert.equal(query.date.$lt.getTime() - query.date.$gte.getTime(), 86400000);
    assert.equal(createCalled, false);
  } finally {
    MoodEntry.exists = originalExists;
    MoodEntry.create = originalCreate;
    WellnessPlan.findOne = originalPlanFindOne;
  }
});

test("stores the server's UTC day instead of a client-supplied date", async () => {
  const originalExists = MoodEntry.exists;
  const originalCreate = MoodEntry.create;
  const originalPlanFindOne = WellnessPlan.findOne;
  let savedEntry;
  MoodEntry.exists = async () => null;
  MoodEntry.create = async (entry) => {
    savedEntry = entry;
    return entry;
  };
  WellnessPlan.findOne = async () => null;

  try {
    const response = createResponse();
    await getCreateHandler()(
      {
        user: { _id: "student-1" },
        body: { mood: 4, date: "2000-01-01T00:00:00.000Z" },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(savedEntry.date.toISOString().slice(0, 10), savedEntry.dayKey);
    assert.notEqual(savedEntry.dayKey, "2000-01-01");
  } finally {
    MoodEntry.exists = originalExists;
    MoodEntry.create = originalCreate;
    WellnessPlan.findOne = originalPlanFindOne;
  }
});
