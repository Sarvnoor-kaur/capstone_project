import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import supportRoutes from "../routes/supportRoutes.js";
import SupportRequest, { MAX_EMAIL_REPLY_LENGTH } from "../models/SupportRequest.js";
import { gmailClient } from "../services/gmailService.js";
import { GoogleApiError } from "../services/googleAccessToken.js";
import { COUNSELOR_REPLY_SUBJECT } from "../services/counselorReplyEmail.js";

const emailHandler = () => {
  const layer = supportRoutes.stack.find((l) => l.route?.path === "/:id/email" && l.route.methods.post);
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

const failingQuery = (error) => {
  const q = {
    populate: () => q,
    then: (resolve, reject) => Promise.reject(error).then(resolve, reject),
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
  findByIdAndUpdate: SupportRequest.findByIdAndUpdate,
  sendEmail: gmailClient.sendEmail,
};

afterEach(() => {
  SupportRequest.findById = originals.findById;
  SupportRequest.findByIdAndUpdate = originals.findByIdAndUpdate;
  gmailClient.sendEmail = originals.sendEmail;
});

const id = new mongoose.Types.ObjectId().toString();
const counselor = { _id: "counselor-1", name: "Dr. Rao", email: "counselor@example.com", role: "counselor" };

const emailRequest = (overrides = {}) => ({
  _id: id,
  topic: "Anxiety",
  preferredMode: "email",
  status: "open",
  student: { name: "Aman", email: "aman@example.com" },
  emailReplies: [],
  ...overrides,
});

const run = async (doc, body = { message: "  Thanks for reaching out.  " }) => {
  SupportRequest.findById = () => query(doc);
  const res = fakeRes();
  await emailHandler()({ params: { id }, user: counselor, body }, res);
  return res;
};

test("sending a reply emails the student and saves it on the request", async () => {
  let sent;
  let update;
  gmailClient.sendEmail = async (email) => {
    sent = email;
    return { messageId: "msg-1", redirected: false };
  };
  SupportRequest.findByIdAndUpdate = (docId, change) => {
    update = { docId, change };
    return query({ ...emailRequest(), ...change.$set, emailReplies: [change.$push.emailReplies] });
  };

  const res = await run(emailRequest());

  assert.equal(res.statusCode, 200);
  assert.equal(sent.to, "aman@example.com");
  assert.equal(sent.subject, COUNSELOR_REPLY_SUBJECT);
  assert.equal(sent.subject.includes("Anxiety"), false);
  assert.match(sent.text, /Hi Aman,\n\nThanks for reaching out\.\n\n— Dr\. Rao/);

  assert.equal(update.docId, id);
  assert.equal(update.change.$set.counselorNote, "Thanks for reaching out.");
  assert.equal(update.change.$set.status, "in_progress");
  const record = update.change.$push.emailReplies;
  assert.equal(record.message, "Thanks for reaching out.");
  assert.equal(record.sentBy, "counselor-1");
  assert.equal(record.messageId, "msg-1");
  assert.equal(record.redirected, false);
  assert.ok(record.sentAt instanceof Date);
  assert.equal(res.body.emailReplies.length, 1);
});

test("only open email requests from existing students can be answered by email", async () => {
  let sends = 0;
  gmailClient.sendEmail = async () => {
    sends += 1;
    return { messageId: "x", redirected: false };
  };

  assert.equal((await run(emailRequest({ preferredMode: "call" }))).statusCode, 400);
  assert.equal((await run(emailRequest({ status: "closed" }))).statusCode, 400);
  assert.equal((await run(emailRequest({ student: null }))).statusCode, 400);
  assert.equal((await run(null)).statusCode, 404);
  assert.equal(sends, 0);
});

test("the reply must be non-empty text within the length limit", async () => {
  let looked = false;
  SupportRequest.findById = () => {
    looked = true;
    return query(emailRequest());
  };
  const send = async (body) => {
    const res = fakeRes();
    await emailHandler()({ params: { id }, user: counselor, body }, res);
    return res;
  };

  assert.equal((await send({ message: "   " })).statusCode, 400);
  assert.equal((await send({ message: 42 })).statusCode, 400);
  assert.equal((await send({})).statusCode, 400);
  assert.equal((await send({ message: "x".repeat(MAX_EMAIL_REPLY_LENGTH + 1) })).statusCode, 400);
  assert.equal(looked, false);

  const badId = fakeRes();
  await emailHandler()({ params: { id: "nope" }, user: counselor, body: { message: "Hi" } }, badId);
  assert.equal(badId.statusCode, 400);
});

test("a Gmail problem is passed on to the counselor and nothing is saved", async () => {
  let saved = false;
  gmailClient.sendEmail = async () => {
    throw new GoogleApiError("The Gmail API isn't turned on.", { code: "GMAIL_API_DISABLED", status: 503 });
  };
  SupportRequest.findByIdAndUpdate = () => {
    saved = true;
    return query(null);
  };

  const res = await run(emailRequest());

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, "GMAIL_API_DISABLED");
  assert.equal(saved, false);
});

test("if saving fails after sending, the counselor is told the email did go out", async () => {
  gmailClient.sendEmail = async () => ({ messageId: "msg-1", redirected: true });
  SupportRequest.findByIdAndUpdate = () => failingQuery(new Error("db down"));

  const originalError = console.error;
  console.error = () => {};
  try {
    const res = await run(emailRequest());
    assert.equal(res.statusCode, 500);
    assert.match(res.body.message, /email was sent/);
  } finally {
    console.error = originalError;
  }
});
