/**
 * Signs the server in to Google as one account (the counseling team's), shared
 * by Google Meet (calendar events) and Gmail (counselor replies). The account's
 * OAuth refresh token lives in .env and is obtained once with
 * `npm run google:auth`. See docs/google-meet-setup.md.
 *
 * Required env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";

export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
export const GOOGLE_GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
/** Everything the server asks the Google account for. */
export const GOOGLE_SCOPES = [GOOGLE_CALENDAR_SCOPE, GOOGLE_GMAIL_SEND_SCOPE];

export class GoogleApiError extends Error {
  constructor(message, { code = "GOOGLE_API_ERROR", status = 502 } = {}) {
    super(message);
    this.name = "GoogleApiError";
    this.code = code;
    this.status = status;
  }
}

export const createGoogleAuth = ({
  env = process.env,
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
} = {}) => {
  let cachedToken = null;

  const credentials = () => ({
    clientId: env.GOOGLE_CLIENT_ID?.trim(),
    clientSecret: env.GOOGLE_CLIENT_SECRET?.trim(),
    refreshToken: env.GOOGLE_REFRESH_TOKEN?.trim(),
  });

  const isConfigured = () => {
    const { clientId, clientSecret, refreshToken } = credentials();
    return Boolean(clientId && clientSecret && refreshToken);
  };

  /** fetch, with network failures turned into a clear GoogleApiError. */
  const send = async (url, options) => {
    try {
      return await fetchImpl(url, options);
    } catch {
      throw new GoogleApiError("Couldn't reach Google. Check the server's internet connection and try again.", {
        code: "GOOGLE_UNREACHABLE",
      });
    }
  };

  /** A short-lived access token, reused until a minute before it expires. */
  const getAccessToken = async () => {
    if (cachedToken && cachedToken.expiresAt - 60_000 > now()) {
      return cachedToken.value;
    }

    const { clientId, clientSecret, refreshToken } = credentials();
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
        throw new GoogleApiError(
          "The server's Google sign-in has expired or was revoked. Run `npm run google:auth` in the backend folder, then restart the backend.",
          { code: "GOOGLE_AUTH_EXPIRED" }
        );
      }
      if (data.error === "invalid_client" || data.error === "unauthorized_client") {
        throw new GoogleApiError("The Google client ID or secret in the server settings is wrong.", {
          code: "GOOGLE_AUTH_INVALID_CLIENT",
        });
      }
      throw new GoogleApiError(`Google sign-in failed (${data.error || `HTTP ${response.status}`}).`, {
        code: "GOOGLE_AUTH_FAILED",
      });
    }

    cachedToken = {
      value: data.access_token,
      expiresAt: now() + (Number(data.expires_in) || 3600) * 1000,
    };
    return cachedToken.value;
  };

  /** Call after Google answers 401, so the next request signs in again. */
  const forgetAccessToken = () => {
    cachedToken = null;
  };

  return { isConfigured, send, getAccessToken, forgetAccessToken };
};

/** The server's shared sign-in, used by both the Meet and Gmail clients. */
export const googleAuth = createGoogleAuth();
