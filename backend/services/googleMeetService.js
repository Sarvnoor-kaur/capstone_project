/**
 * Creates Google Meet links by adding an event with a Meet conference to a
 * Google Calendar. One Google account (the counseling team's) is used for every
 * meeting; its sign-in is shared with Gmail (see googleAccessToken.js and
 * docs/google-meet-setup.md).
 *
 * Optional env: GOOGLE_CALENDAR_ID (default "primary"),
 *               GOOGLE_SEND_INVITES ("true" to have Google email the invite)
 */
import { createGoogleAuth, googleAuth, GoogleApiError } from "./googleAccessToken.js";

const CALENDAR_API = "https://www.googleapis.com/calendar/v3";

const meetLinkOf = (event) =>
  event?.hangoutLink ||
  event?.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === "video")?.uri ||
  null;

export const createGoogleMeetClient = ({
  env = process.env,
  fetchImpl,
  now,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  auth = createGoogleAuth({ env, fetchImpl, now }),
} = {}) => {
  const config = () => ({
    calendarId: env.GOOGLE_CALENDAR_ID?.trim() || "primary",
    sendInvites: env.GOOGLE_SEND_INVITES === "true",
  });

  const { isConfigured } = auth;

  const calendarRequest = async (path, { method = "GET", query, body } = {}) => {
    const token = await auth.getAccessToken();
    const url = new URL(`${CALENDAR_API}/calendars/${encodeURIComponent(config().calendarId)}${path}`);
    for (const [key, value] of Object.entries(query || {})) {
      url.searchParams.set(key, value);
    }

    const response = await auth.send(url.toString(), {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        auth.forgetAccessToken();
      }
      const reason = data?.error?.message || `HTTP ${response.status}`;
      throw new GoogleApiError(`Google Calendar refused the request: ${reason}`, {
        code: "GOOGLE_CALENDAR_ERROR",
      });
    }
    return data;
  };

  const deleteMeeting = async (eventId) => {
    if (!eventId) return;
    await calendarRequest(`/events/${encodeURIComponent(eventId)}`, {
      method: "DELETE",
      query: { sendUpdates: config().sendInvites ? "all" : "none" },
    });
  };

  /**
   * Creates a calendar event with a Google Meet link.
   * @returns {Promise<{ meetLink: string, eventId: string, eventLink: string | null }>}
   */
  const createMeeting = async ({
    requestId,
    start,
    durationMinutes = 30,
    attendees = [],
    summary = "Counseling call",
    description = "",
  }) => {
    if (!isConfigured()) {
      throw new GoogleApiError(
        "Google Meet isn't set up on the server yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN to backend/.env (see docs/google-meet-setup.md).",
        { code: "GOOGLE_MEET_NOT_CONFIGURED", status: 503 }
      );
    }

    const startDate = new Date(start);
    if (Number.isNaN(startDate.getTime())) {
      throw new GoogleApiError("The session time is not a valid date.", { code: "INVALID_START", status: 400 });
    }
    const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

    let event = await calendarRequest("/events", {
      method: "POST",
      query: {
        conferenceDataVersion: "1",
        sendUpdates: config().sendInvites ? "all" : "none",
      },
      body: {
        summary,
        description,
        start: { dateTime: startDate.toISOString() },
        end: { dateTime: endDate.toISOString() },
        attendees: [...new Set(attendees.filter(Boolean))].map((email) => ({ email })),
        guestsCanInviteOthers: false,
        conferenceData: {
          createRequest: {
            requestId,
            conferenceSolutionKey: { type: "hangoutsMeet" },
          },
        },
      },
    });

    // Google usually attaches the Meet link straight away, but it may report the
    // conference as "pending"; check back a few times before giving up.
    for (
      let attempt = 0;
      !meetLinkOf(event) && event?.conferenceData?.createRequest?.status?.statusCode === "pending" && attempt < 5;
      attempt += 1
    ) {
      await sleep(1000);
      event = await calendarRequest(`/events/${encodeURIComponent(event.id)}`);
    }

    const meetLink = meetLinkOf(event);
    if (!meetLink) {
      await deleteMeeting(event?.id).catch(() => {});
      throw new GoogleApiError(
        "Google Calendar didn't return a Meet link. Check that Google Meet is available for the server's Google account.",
        { code: "GOOGLE_MEET_NO_LINK" }
      );
    }

    return { meetLink, eventId: event.id, eventLink: event.htmlLink || null };
  };

  return { isConfigured, createMeeting, deleteMeeting };
};

export const googleMeetClient = createGoogleMeetClient({ auth: googleAuth });
