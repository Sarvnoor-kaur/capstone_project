import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import supportRoutes from "../routes/supportRoutes.js";
import SupportRequest from "../models/SupportRequest.js";
import { googleMeetClient } from "../services/googleMeetService.js";
import { GoogleApiError } from "../services/googleAccessToken.js";

const acceptHandler = () => {
  const layer = supportRoutes.stack.find(
    (l) => l.route?.path === "/:id/accept" && l.route.methods.post
  );
  return layer.route.stack[layer.route.stack.length - 1].handle;
};

// Mongoose queries are chained with .populate() and then awaited.
const query = (value) => {
  const q = {
    populate: () => q,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return q;
};

const fakeRes = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const originals = {
  findById: SupportRequest.findById,
  findOneAndUpdate: SupportRequest.findOneAndUpdate,
  createMeeting: googleMeetClient.createMeeting,
  deleteMeeting: googleMeetClient.deleteMeeting,
};

afterEach(() => {
  SupportRequest.findById = originals.findById;
  SupportRequest.findOneAndUpdate = originals.findOneAndUpdate;
  googleMeetClient.createMeeting = originals.createMeeting;
  googleMeetClient.deleteMeeting = originals.deleteMeeting;
});

const id = new mongoose.Types.ObjectId().toString();
const counselor = { _id: "counselor-1", email: "counselor@example.com", role: "counselor" };
const inTwoHours = () => new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

const callRequest = (overrides = {}) => ({
  _id: id,
  preferredMode: "call",
  status: "open",
  appointmentSlot: inTwoHours(),
  student: { name: "Student", email: "student@example.com" },
  ...overrides,
});

const run = async (doc, body = {}) => {
  SupportRequest.findById = () => query(doc);
  const res = fakeRes();
  await acceptHandler()({ params: { id }, user: counselor, body }, res);
  return res;
};

test("accepting a call creates a Meet link and saves it on the request", async () => {
  const request = callRequest();
  let meetingArgs;
  let update;
  googleMeetClient.createMeeting = async (args) => {
    meetingArgs = args;
    return { meetLink: "https://meet.google.com/abc-defg-hij", eventId: "evt-1" };
  };
  SupportRequest.findOneAndUpdate = (filter, change) => {
    update = { filter, change };
    return query({ ...request, ...change.$set });
  };

  const res = await run(request);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.meetLink, "https://meet.google.com/abc-defg-hij");
  assert.equal(res.body.status, "in_progress");
  assert.deepEqual(meetingArgs.attendees, ["student@example.com", "counselor@example.com"]);
  assert.equal(meetingArgs.durationMinutes, 30);
  assert.equal(new Date(meetingArgs.start).toISOString(), request.appointmentSlot);
  assert.deepEqual(update.filter, { _id: id, meetLink: { $exists: false } });
  assert.equal(update.change.$set.calendarEventId, "evt-1");
  assert.equal(update.change.$set.acceptedBy, "counselor-1");
  assert.equal("counselorNote" in update.change.$set, false);
});

test("a reply sent with the acceptance is saved too", async () => {
  let update;
  googleMeetClient.createMeeting = async () => ({ meetLink: "https://meet.google.com/abc-defg-hij", eventId: "evt-1" });
  SupportRequest.findOneAndUpdate = (filter, change) => {
    update = change;
    return query({ ...callRequest(), ...change.$set });
  };

  const res = await run(callRequest(), { counselorNote: "Talk soon." });

  assert.equal(res.statusCode, 200);
  assert.equal(update.$set.counselorNote, "Talk soon.");
  assert.equal(res.body.counselorNote, "Talk soon.");
});

test("an already accepted request is returned without creating another meeting", async () => {
  let created = false;
  googleMeetClient.createMeeting = async () => {
    created = true;
  };

  const res = await run(callRequest({ meetLink: "https://meet.google.com/existing" }));

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.meetLink, "https://meet.google.com/existing");
  assert.equal(created, false);
});

test("only call requests with a future session time can be accepted", async () => {
  assert.equal((await run(callRequest({ preferredMode: "email" }))).statusCode, 400);
  assert.equal((await run(callRequest({ appointmentSlot: undefined }))).statusCode, 400);
  assert.equal((await run(callRequest({ status: "closed" }))).statusCode, 400);
  assert.equal(
    (await run(callRequest({ appointmentSlot: "2020-01-01T09:00:00.000Z" }))).statusCode,
    400
  );
  assert.equal((await run(null)).statusCode, 404);
});

test("a Google problem is passed on to the counselor with its message", async () => {
  googleMeetClient.createMeeting = async () => {
    throw new GoogleApiError("Google Meet isn't set up on the server yet.", {
      code: "GOOGLE_MEET_NOT_CONFIGURED",
      status: 503,
    });
  };

  const res = await run(callRequest());

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, "GOOGLE_MEET_NOT_CONFIGURED");
  assert.match(res.body.message, /isn't set up/);
});

test("if another counselor accepted first, the extra meeting is deleted", async () => {
  const request = callRequest();
  const deleted = [];
  googleMeetClient.createMeeting = async () => ({ meetLink: "https://meet.google.com/mine", eventId: "evt-mine" });
  googleMeetClient.deleteMeeting = async (eventId) => deleted.push(eventId);
  SupportRequest.findOneAndUpdate = () => query(null);
  let lookups = 0;
  SupportRequest.findById = () => {
    lookups += 1;
    return query(lookups === 1 ? request : { ...request, meetLink: "https://meet.google.com/theirs" });
  };

  const res = fakeRes();
  await acceptHandler()({ params: { id }, user: counselor }, res);

  assert.deepEqual(deleted, ["evt-mine"]);
  assert.equal(res.body.meetLink, "https://meet.google.com/theirs");
});
