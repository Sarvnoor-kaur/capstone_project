/**
 * Creates Google Meet links by adding an event with a Meet conference to a
 * Google Calendar. One Google account (the counseling team's) is used for every
 * meeting: its OAuth refresh token lives in .env and is obtained once with
 * `npm run google:auth`. See docs/google-meet-setup.md.
 *
 * Required env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
 * Optional env: GOOGLE_CALENDAR_ID (default "primary"),
 *               GOOGLE_SEND_INVITES ("true" to have Google email the invite)
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const CALENDAR_API = "https://www.googleapis.com/calendar/v3";

export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";

export class GoogleMeetError extends Error {
  constructor(message, { code = "GOOGLE_MEET_ERROR", status = 502 } = {}) {
    super(message);
    this.name = "GoogleMeetError";
    this.code = code;
    this.status = status;
  }
}

const meetLinkOf = (event) =>
  event?.hangoutLink ||
  event?.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === "video")?.uri ||
  null;

export const createGoogleMeetClient = ({
  env = process.env,
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) => {
  let cachedToken = null;

  const config = () => ({
    clientId: env.GOOGLE_CLIENT_ID?.trim(),
    clientSecret: env.GOOGLE_CLIENT_SECRET?.trim(),
    refreshToken: env.GOOGLE_REFRESH_TOKEN?.trim(),
    calendarId: env.GOOGLE_CALENDAR_ID?.trim() || "primary",
    sendInvites: env.GOOGLE_SEND_INVITES === "true",
  });

  const isConfigured = () => {
    const { clientId, clientSecret, refreshToken } = config();
    return Boolean(clientId && clientSecret && refreshToken);
  };

  const send = async (url, options) => {
    try {
      return await fetchImpl(url, options);
    } catch {
      throw new GoogleMeetError("Couldn't reach Google. Check the server's internet connection and try again.", {
        code: "GOOGLE_UNREACHABLE",
      });
    }
  };

  const getAccessToken = async () => {
    if (cachedToken && cachedToken.expiresAt - 60_000 > now()) {
      return cachedToken.value;
    }

    const { clientId, clientSecret, refreshToken } = config();
    const response = await send(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }).toString(),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.access_token) {
      if (data.error === "invalid_grant") {
        throw new GoogleMeetError(
          "The server's Google sign-in has expired or was revoked. Run `npm run google:auth` in the backend folder and update GOOGLE_REFRESH_TOKEN.",
          { code: "GOOGLE_AUTH_EXPIRED" }
        );
      }
      if (data.error === "invalid_client" || data.error === "unauthorized_client") {
        throw new GoogleMeetError("The Google client ID or secret in the server settings is wrong.", {
          code: "GOOGLE_AUTH_INVALID_CLIENT",
        });
      }
      throw new GoogleMeetError(`Google sign-in failed (${data.error || `HTTP ${response.status}`}).`, {
        code: "GOOGLE_AUTH_FAILED",
      });
    }

    cachedToken = {
      value: data.access_token,
      expiresAt: now() + (Number(data.expires_in) || 3600) * 1000,
    };
    return cachedToken.value;
  };

  const calendarRequest = async (path, { method = "GET", query, body } = {}) => {
    const token = await getAccessToken();
    const url = new URL(`${CALENDAR_API}/calendars/${encodeURIComponent(config().calendarId)}${path}`);
    for (const [key, value] of Object.entries(query || {})) {
      url.searchParams.set(key, value);
    }

    const response = await send(url.toString(), {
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
        cachedToken = null;
      }
      const reason = data?.error?.message || `HTTP ${response.status}`;
      throw new GoogleMeetError(`Google Calendar refused the request: ${reason}`, {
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
      throw new GoogleMeetError(
        "Google Meet isn't set up on the server yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN to backend/.env (see docs/google-meet-setup.md).",
        { code: "GOOGLE_MEET_NOT_CONFIGURED", status: 503 }
      );
    }

    const startDate = new Date(start);
    if (Number.isNaN(startDate.getTime())) {
      throw new GoogleMeetError("The session time is not a valid date.", { code: "INVALID_START", status: 400 });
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
      throw new GoogleMeetError(
        "Google Calendar didn't return a Meet link. Check that Google Meet is available for the server's Google account.",
        { code: "GOOGLE_MEET_NO_LINK" }
      );
    }

    return { meetLink, eventId: event.id, eventLink: event.htmlLink || null };
  };

  return { isConfigured, createMeeting, deleteMeeting };
};

export const googleMeetClient = createGoogleMeetClient();
