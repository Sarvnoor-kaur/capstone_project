/**
 * Sends email through the Gmail API from the counseling team's Google account
 * (the same account and sign-in as Google Meet; see googleAccessToken.js).
 *
 * Optional env:
 *   EMAIL_REDIRECT_TO  while set, every email goes to this address instead of
 *                      the real recipient (for testing with made-up student
 *                      addresses); the subject says who it was meant for.
 *   EMAIL_FROM         sender shown to the recipient, e.g.
 *                      "Mentovya Counseling <team@gmail.com>". The address must
 *                      be the Google account's own (or one of its Gmail
 *                      "Send mail as" addresses). Default: the account itself.
 */
import { createGoogleAuth, googleAuth, GoogleApiError } from "./googleAccessToken.js";

const GMAIL_SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

const EMAIL_PATTERN = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

export const isEmailAddress = (value) => typeof value === "string" && EMAIL_PATTERN.test(value.trim());

/** Header values must stay on one line, or they could add headers of their own. */
const oneLine = (value) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();

/** RFC 2047 encoding, so non-ASCII subjects (names, emoji) arrive intact. */
const encodeHeader = (value) => {
  const text = oneLine(value);
  return /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${Buffer.from(text, "utf8").toString("base64")}?=`;
};

const base64Lines = (text) =>
  Buffer.from(text, "utf8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n");

/** A plain-text + HTML email as the raw (base64url) message Gmail expects. */
export const buildRawEmail = ({ from, to, subject, text, html, boundary = "mentovya-boundary" }) => {
  const headers = [
    ...(from ? [`From: ${oneLine(from)}`] : []),
    `To: ${oneLine(to)}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type, body) =>
    [`--${boundary}`, `Content-Type: ${type}; charset="UTF-8"`, "Content-Transfer-Encoding: base64", "", base64Lines(body)].join(
      "\r\n"
    );

  const message = [
    headers.join("\r\n"),
    "",
    part("text/plain", text),
    ...(html ? [part("text/html", html)] : []),
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return Buffer.from(message, "utf8").toString("base64url");
};

/** Turns Gmail's error answer into a message a counselor can act on. */
const gmailError = (status, data) => {
  const error = data?.error || {};
  const reasons = [
    ...(error.details || []).map((detail) => detail?.reason),
    ...(error.errors || []).map((entry) => entry?.reason),
  ].filter(Boolean);

  if (reasons.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT") || reasons.includes("insufficientPermissions")) {
    return new GoogleApiError(
      "The server's Google sign-in doesn't allow sending email yet. Run `npm run google:auth` in the backend folder, allow sending email, then restart the backend.",
      { code: "GMAIL_NOT_ALLOWED", status: 503 }
    );
  }
  if (reasons.includes("SERVICE_DISABLED") || reasons.includes("accessNotConfigured")) {
    return new GoogleApiError(
      "The Gmail API isn't turned on for the server's Google Cloud project. Enable it under APIs & Services → Library → Gmail API, wait a minute, and try again.",
      { code: "GMAIL_API_DISABLED", status: 503 }
    );
  }
  return new GoogleApiError(`Gmail refused the email: ${error.message || `HTTP ${status}`}`, { code: "GMAIL_ERROR" });
};

export const createGmailClient = ({ env = process.env, fetchImpl, now, auth = createGoogleAuth({ env, fetchImpl, now }) } = {}) => {
  /**
   * Sends one email.
   * @returns {Promise<{ messageId: string | null, redirected: boolean }>}
   */
  const sendEmail = async ({ to, subject, text, html }) => {
    if (!auth.isConfigured()) {
      throw new GoogleApiError(
        "Email isn't set up on the server yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN to backend/.env (see docs/google-meet-setup.md).",
        { code: "GOOGLE_NOT_CONFIGURED", status: 503 }
      );
    }
    if (!isEmailAddress(to)) {
      throw new GoogleApiError("The recipient's email address isn't valid.", { code: "INVALID_RECIPIENT", status: 400 });
    }

    const redirectTo = env.EMAIL_REDIRECT_TO?.trim();
    if (redirectTo && !isEmailAddress(redirectTo)) {
      throw new GoogleApiError("EMAIL_REDIRECT_TO in the server settings isn't a valid email address.", {
        code: "INVALID_REDIRECT",
        status: 500,
      });
    }

    const raw = buildRawEmail({
      from: env.EMAIL_FROM?.trim(),
      to: redirectTo || to.trim(),
      subject: redirectTo ? `[Test, meant for ${oneLine(to)}] ${subject}` : subject,
      text,
      html,
    });

    const token = await auth.getAccessToken();
    const response = await auth.send(GMAIL_SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        auth.forgetAccessToken();
      }
      throw gmailError(response.status, data);
    }
    return { messageId: data.id || null, redirected: Boolean(redirectTo) };
  };

  return { isConfigured: auth.isConfigured, sendEmail };
};

export const gmailClient = createGmailClient({ auth: googleAuth });
