import test from "node:test";
import assert from "node:assert/strict";
import { createGmailClient, buildRawEmail, isEmailAddress } from "../services/gmailService.js";
import { createGoogleAuth, GoogleApiError } from "../services/googleAccessToken.js";
import { createGoogleMeetClient } from "../services/googleMeetService.js";
import { buildCounselorReplyEmail, COUNSELOR_REPLY_SUBJECT } from "../services/counselorReplyEmail.js";

const CONFIGURED_ENV = {
  GOOGLE_CLIENT_ID: "client-id",
  GOOGLE_CLIENT_SECRET: "client-secret",
  GOOGLE_REFRESH_TOKEN: "refresh-token",
};

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

/** Fake fetch for the token endpoint and Gmail; records every call. */
const fakeGoogle = ({ gmail = [{ status: 200, body: { id: "msg-1" } }] } = {}) => {
  const calls = [];
  const queue = [...gmail];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).startsWith("https://oauth2.googleapis.com/token")) {
      return jsonResponse(200, { access_token: "access-1", expires_in: 3600 });
    }
    const next = queue.shift() || { status: 200, body: {} };
    return jsonResponse(next.status, next.body);
  };
  return { fetchImpl, calls };
};

/** Decodes the raw message Gmail was given into headers and text parts. */
const decodeRaw = (raw) => {
  const message = Buffer.from(raw, "base64url").toString("utf8");
  const [head] = message.split("\r\n\r\n");
  const headers = Object.fromEntries(
    head.split("\r\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()])
  );
  const parts = {};
  for (const match of message.matchAll(/Content-Type: (text\/\w+);[^\r\n]*\r\nContent-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n--/g)) {
    parts[match[1]] = Buffer.from(match[2].replace(/\s+/g, ""), "base64").toString("utf8");
  }
  return { message, headers, parts };
};

const sentRaw = (calls) => JSON.parse(calls.find((c) => c.url.includes("gmail.googleapis.com")).options.body).raw;

const EMAIL = { to: "student@example.com", subject: "Hello", text: "Plain body", html: "<p>HTML body</p>" };

test("isEmailAddress accepts one plain address only", () => {
  assert.equal(isEmailAddress("student@example.com"), true);
  assert.equal(isEmailAddress("no-at-sign"), false);
  assert.equal(isEmailAddress("a@b.com, c@d.com"), false);
  assert.equal(isEmailAddress("a@b.com\r\nBcc: x@y.com"), false);
  assert.equal(isEmailAddress(undefined), false);
});

test("sendEmail posts a plain-text and HTML message to Gmail with the access token", async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const client = createGmailClient({ env: CONFIGURED_ENV, fetchImpl });

  const result = await client.sendEmail(EMAIL);

  assert.deepEqual(result, { messageId: "msg-1", redirected: false });
  const gmailCall = calls.find((c) => c.url.includes("gmail.googleapis.com"));
  assert.equal(gmailCall.url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
  assert.equal(gmailCall.options.method, "POST");
  assert.equal(gmailCall.options.headers.Authorization, "Bearer access-1");

  const { headers, parts } = decodeRaw(sentRaw(calls));
  assert.equal(headers.To, "student@example.com");
  assert.equal(headers.Subject, "Hello");
  assert.equal(headers.From, undefined);
  assert.match(headers["Content-Type"], /^multipart\/alternative/);
  assert.equal(parts["text/plain"], "Plain body");
  assert.equal(parts["text/html"], "<p>HTML body</p>");
});

test("EMAIL_REDIRECT_TO sends the email to the test inbox and says who it was for", async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const client = createGmailClient({
    env: { ...CONFIGURED_ENV, EMAIL_REDIRECT_TO: "tester@gmail.com", EMAIL_FROM: "Mentovya <team@gmail.com>" },
    fetchImpl,
  });

  const result = await client.sendEmail(EMAIL);

  assert.equal(result.redirected, true);
  const { headers } = decodeRaw(sentRaw(calls));
  assert.equal(headers.To, "tester@gmail.com");
  assert.equal(headers.Subject, "[Test, meant for student@example.com] Hello");
  assert.equal(headers.From, "Mentovya <team@gmail.com>");
});

test("non-ASCII subjects are encoded and line breaks can't add headers", () => {
  const raw = buildRawEmail({ to: "a@b.com", subject: "Réponse 💬\r\nBcc: evil@x.com", text: "Hi" });
  const { headers, message } = decodeRaw(raw);
  assert.match(headers.Subject, /^=\?UTF-8\?B\?/);
  const decoded = Buffer.from(headers.Subject.slice(10, -2), "base64").toString("utf8");
  assert.equal(decoded, "Réponse 💬 Bcc: evil@x.com");
  assert.equal(/^Bcc:/m.test(message), false);
});

test("sendEmail refuses to run without Google settings or with a bad address", async () => {
  const { fetchImpl, calls } = fakeGoogle();

  await assert.rejects(createGmailClient({ env: {}, fetchImpl }).sendEmail(EMAIL), (err) => {
    assert.ok(err instanceof GoogleApiError);
    assert.equal(err.code, "GOOGLE_NOT_CONFIGURED");
    assert.equal(err.status, 503);
    return true;
  });
  await assert.rejects(
    createGmailClient({ env: CONFIGURED_ENV, fetchImpl }).sendEmail({ ...EMAIL, to: "not-an-email" }),
    { code: "INVALID_RECIPIENT", status: 400 }
  );
  await assert.rejects(
    createGmailClient({ env: { ...CONFIGURED_ENV, EMAIL_REDIRECT_TO: "oops" }, fetchImpl }).sendEmail(EMAIL),
    { code: "INVALID_REDIRECT" }
  );
  assert.equal(calls.length, 0);
});

test("a sign-in without the send-email permission gives a clear fix", async () => {
  const { fetchImpl } = fakeGoogle({
    gmail: [
      {
        status: 403,
        body: {
          error: {
            message: "Request had insufficient authentication scopes.",
            details: [{ reason: "ACCESS_TOKEN_SCOPE_INSUFFICIENT" }],
          },
        },
      },
    ],
  });

  await assert.rejects(createGmailClient({ env: CONFIGURED_ENV, fetchImpl }).sendEmail(EMAIL), (err) => {
    assert.equal(err.code, "GMAIL_NOT_ALLOWED");
    assert.match(err.message, /npm run google:auth/);
    return true;
  });
});

test("a disabled Gmail API is reported with how to enable it", async () => {
  const { fetchImpl } = fakeGoogle({
    gmail: [
      {
        status: 403,
        body: { error: { message: "Gmail API has not been used in project 1 before or it is disabled.", errors: [{ reason: "accessNotConfigured" }] } },
      },
    ],
  });

  await assert.rejects(createGmailClient({ env: CONFIGURED_ENV, fetchImpl }).sendEmail(EMAIL), (err) => {
    assert.equal(err.code, "GMAIL_API_DISABLED");
    assert.match(err.message, /Gmail API/);
    return true;
  });
});

test("other Gmail errors include Gmail's reason", async () => {
  const { fetchImpl } = fakeGoogle({ gmail: [{ status: 400, body: { error: { message: "Invalid To header" } } }] });

  await assert.rejects(createGmailClient({ env: CONFIGURED_ENV, fetchImpl }).sendEmail(EMAIL), {
    code: "GMAIL_ERROR",
    message: "Gmail refused the email: Invalid To header",
  });
});

test("Meet and Gmail share one sign-in, so the token is fetched once", async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (String(url).startsWith("https://oauth2.googleapis.com/token")) {
      return jsonResponse(200, { access_token: "shared", expires_in: 3600 });
    }
    if (String(url).includes("gmail")) return jsonResponse(200, { id: "m" });
    return jsonResponse(200, { id: "evt", hangoutLink: "https://meet.google.com/x" });
  };
  const auth = createGoogleAuth({ env: CONFIGURED_ENV, fetchImpl });

  await createGmailClient({ env: CONFIGURED_ENV, auth }).sendEmail(EMAIL);
  await createGoogleMeetClient({ env: CONFIGURED_ENV, auth }).createMeeting({
    requestId: "r",
    start: "2026-12-09T05:00:00.000Z",
  });

  assert.equal(calls.filter((url) => url.startsWith("https://oauth2.googleapis.com/token")).length, 1);
});

test("the reply email has a general subject, the counselor's message and a link back", () => {
  const email = buildCounselorReplyEmail({
    studentName: "Aman",
    counselorName: "Dr. Rao",
    message: "Thanks for writing.\nLet's talk on Monday <b>soon</b> & take care.",
    appUrl: "https://mentovya.example/",
  });

  assert.equal(email.subject, COUNSELOR_REPLY_SUBJECT);
  assert.match(email.text, /^Hi Aman,/);
  assert.match(email.text, /Thanks for writing\.\nLet's talk on Monday <b>soon<\/b> & take care\./);
  assert.match(email.text, /— Dr\. Rao, Mentovya counseling team/);
  assert.match(email.text, /https:\/\/mentovya\.example\/support/);
  // The message is escaped in the HTML version, never inserted as markup.
  assert.match(email.html, /Let&#39;s talk on Monday &lt;b&gt;soon&lt;\/b&gt; &amp; take care\./);
  assert.match(email.html, /Thanks for writing\.<br>/);
  assert.equal(email.html.includes("<b>soon</b>"), false);
});
