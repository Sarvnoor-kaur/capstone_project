import test from "node:test";
import assert from "node:assert/strict";
import { createGoogleMeetClient } from "../services/googleMeetService.js";
import { GoogleApiError } from "../services/googleAccessToken.js";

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

/** Fake fetch that answers token and calendar requests and records every call. */
const fakeGoogle = ({ token = { access_token: "access-1", expires_in: 3600 }, events = [] } = {}) => {
  const calls = [];
  const queue = [...events];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).startsWith("https://oauth2.googleapis.com/token")) {
      return typeof token === "function" ? token() : jsonResponse(200, token);
    }
    const next = queue.shift();
    return next ? jsonResponse(next.status ?? 200, next.body) : jsonResponse(204, {});
  };
  return { fetchImpl, calls };
};

const MEETING = {
  requestId: "req-1",
  start: "2026-12-07T04:00:00.000Z",
  attendees: ["student@example.com", "counselor@example.com", "student@example.com"],
};

test("isConfigured needs the client ID, secret and refresh token", () => {
  assert.equal(createGoogleMeetClient({ env: {} }).isConfigured(), false);
  assert.equal(
    createGoogleMeetClient({ env: { ...CONFIGURED_ENV, GOOGLE_REFRESH_TOKEN: " " } }).isConfigured(),
    false
  );
  assert.equal(createGoogleMeetClient({ env: CONFIGURED_ENV }).isConfigured(), true);
});

test("createMeeting without configuration fails with 503 and calls nothing", async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const client = createGoogleMeetClient({ env: {}, fetchImpl });

  await assert.rejects(client.createMeeting(MEETING), (err) => {
    assert.ok(err instanceof GoogleApiError);
    assert.equal(err.code, "GOOGLE_MEET_NOT_CONFIGURED");
    assert.equal(err.status, 503);
    return true;
  });
  assert.equal(calls.length, 0);
});

test("createMeeting creates a 30-minute Meet event and returns the link", async () => {
  const { fetchImpl, calls } = fakeGoogle({
    events: [{ body: { id: "evt-1", hangoutLink: "https://meet.google.com/abc-defg-hij", htmlLink: "https://calendar/evt-1" } }],
  });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl });

  const result = await client.createMeeting(MEETING);

  assert.deepEqual(result, {
    meetLink: "https://meet.google.com/abc-defg-hij",
    eventId: "evt-1",
    eventLink: "https://calendar/evt-1",
  });

  const tokenBody = new URLSearchParams(calls[0].options.body);
  assert.equal(tokenBody.get("grant_type"), "refresh_token");
  assert.equal(tokenBody.get("refresh_token"), "refresh-token");

  const eventCall = calls[1];
  const url = new URL(eventCall.url);
  assert.equal(url.pathname, "/calendar/v3/calendars/primary/events");
  assert.equal(url.searchParams.get("conferenceDataVersion"), "1");
  assert.equal(url.searchParams.get("sendUpdates"), "none");
  assert.equal(eventCall.options.headers.Authorization, "Bearer access-1");

  const body = JSON.parse(eventCall.options.body);
  assert.equal(body.start.dateTime, "2026-12-07T04:00:00.000Z");
  assert.equal(body.end.dateTime, "2026-12-07T04:30:00.000Z");
  assert.deepEqual(body.attendees, [{ email: "student@example.com" }, { email: "counselor@example.com" }]);
  assert.deepEqual(body.conferenceData.createRequest, {
    requestId: "req-1",
    conferenceSolutionKey: { type: "hangoutsMeet" },
  });
});

test("GOOGLE_SEND_INVITES=true asks Google to email the guests", async () => {
  const { fetchImpl, calls } = fakeGoogle({ events: [{ body: { id: "e", hangoutLink: "https://meet.google.com/x" } }] });
  const client = createGoogleMeetClient({ env: { ...CONFIGURED_ENV, GOOGLE_SEND_INVITES: "true" }, fetchImpl });

  await client.createMeeting(MEETING);

  assert.equal(new URL(calls[1].url).searchParams.get("sendUpdates"), "all");
});

test("the access token is reused until it is about to expire", async () => {
  let clock = 0;
  const event = { body: { id: "e", hangoutLink: "https://meet.google.com/x" } };
  const { fetchImpl, calls } = fakeGoogle({ events: [event, event, event] });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl, now: () => clock });

  await client.createMeeting(MEETING);
  await client.createMeeting(MEETING);
  clock = 3600 * 1000; // past expiry
  await client.createMeeting(MEETING);

  const tokenCalls = calls.filter((c) => c.url.startsWith("https://oauth2.googleapis.com/token"));
  assert.equal(tokenCalls.length, 2);
});

test("a pending conference is checked again until the link is ready", async () => {
  const { fetchImpl, calls } = fakeGoogle({
    events: [
      { body: { id: "evt-2", conferenceData: { createRequest: { status: { statusCode: "pending" } } } } },
      {
        body: {
          id: "evt-2",
          conferenceData: { entryPoints: [{ entryPointType: "video", uri: "https://meet.google.com/pending-ok" }] },
        },
      },
    ],
  });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl, sleep: async () => {} });

  const result = await client.createMeeting(MEETING);

  assert.equal(result.meetLink, "https://meet.google.com/pending-ok");
  assert.equal(new URL(calls[2].url).pathname, "/calendar/v3/calendars/primary/events/evt-2");
});

test("an event without a Meet link is deleted and reported", async () => {
  const { fetchImpl, calls } = fakeGoogle({ events: [{ body: { id: "evt-3" } }] });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl });

  await assert.rejects(client.createMeeting(MEETING), { code: "GOOGLE_MEET_NO_LINK" });
  const last = calls[calls.length - 1];
  assert.equal(last.options.method, "DELETE");
  assert.equal(new URL(last.url).pathname, "/calendar/v3/calendars/primary/events/evt-3");
});

test("an expired or revoked refresh token gives a clear error", async () => {
  const { fetchImpl } = fakeGoogle({ token: () => jsonResponse(400, { error: "invalid_grant" }) });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl });

  await assert.rejects(client.createMeeting(MEETING), { code: "GOOGLE_AUTH_EXPIRED", status: 502 });
});

test("Google Calendar errors include Google's reason", async () => {
  const { fetchImpl } = fakeGoogle({
    events: [{ status: 403, body: { error: { message: "Calendar usage limits exceeded." } } }],
  });
  const client = createGoogleMeetClient({ env: CONFIGURED_ENV, fetchImpl });

  await assert.rejects(client.createMeeting(MEETING), (err) => {
    assert.equal(err.code, "GOOGLE_CALENDAR_ERROR");
    assert.match(err.message, /Calendar usage limits exceeded/);
    return true;
  });
});

test("network failures are reported as Google being unreachable", async () => {
  const client = createGoogleMeetClient({
    env: CONFIGURED_ENV,
    fetchImpl: async () => {
      throw new TypeError("fetch failed");
    },
  });

  await assert.rejects(client.createMeeting(MEETING), { code: "GOOGLE_UNREACHABLE" });
});
