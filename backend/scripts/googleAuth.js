/**
 * One-time helper: signs in the Google account that owns the counseling
 * Google Meet calls and sends counselors' email replies, and saves the refresh
 * token the server uses for both.
 *
 *   1. Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env
 *   2. Run `npm run google:auth` in the backend folder
 *   3. Open the printed link, sign in and allow access (calendar events and sending email)
 *   4. The refresh token is saved to backend/.env; restart the backend
 *
 * The OAuth client must be a "Desktop app" client so Google accepts the
 * http://127.0.0.1 redirect used here. See docs/google-meet-setup.md.
 */
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { GOOGLE_SCOPES } from "../services/googleAccessToken.js";

const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env");
dotenv.config({ path: envPath });

/** Sets GOOGLE_REFRESH_TOKEN in backend/.env, replacing an existing value. */
const saveRefreshToken = (token) => {
  const current = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const eol = current.includes("\r\n") ? "\r\n" : "\n";
  const line = `GOOGLE_REFRESH_TOKEN=${token}`;
  const existing = /^[ \t]*GOOGLE_REFRESH_TOKEN[ \t]*=.*$/m;
  const next = existing.test(current)
    ? current.replace(existing, () => line)
    : `${current}${current && !current.endsWith("\n") ? eol : ""}${line}${eol}`;
  fs.writeFileSync(envPath, next);
};

const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

if (!clientId || !clientSecret) {
  console.error(
    "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in backend/.env first (see docs/google-meet-setup.md)."
  );
  process.exit(1);
}

const port = Number(process.env.GOOGLE_AUTH_PORT) || 53682;
const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
const state = crypto.randomBytes(16).toString("hex");

const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
authUrl.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: "code",
  scope: GOOGLE_SCOPES.join(" "),
  access_type: "offline",
  prompt: "consent",
  state,
}).toString();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, redirectUri);
  if (url.pathname !== "/oauth2callback") {
    res.writeHead(404).end();
    return;
  }

  const reply = (status, message) => {
    res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(message);
  };

  if (url.searchParams.get("state") !== state) {
    reply(400, "This sign-in link is out of date. Run npm run google:auth again.");
    return;
  }

  try {
    const error = url.searchParams.get("error");
    if (error) {
      throw new Error(`Google returned "${error}". Access was not granted.`);
    }

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: url.searchParams.get("code") || "",
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.refresh_token) {
      throw new Error(data.error_description || data.error || "Google didn't return a refresh token.");
    }

    reply(200, "Done. You can close this tab and go back to the terminal.");
    try {
      saveRefreshToken(data.refresh_token);
      console.log(`\nSigned in. GOOGLE_REFRESH_TOKEN was saved to ${envPath}`);
      console.log("Restart the backend (Ctrl+C, then npm start) to use it for Meet links and email replies.\n");
    } catch (writeError) {
      console.log(`\nSigned in, but ${envPath} couldn't be updated (${writeError.message}).`);
      console.log("Add this line to backend/.env yourself (keep it secret), then restart the backend:\n");
      console.log(`GOOGLE_REFRESH_TOKEN=${data.refresh_token}\n`);
    }
  } catch (err) {
    reply(500, "Sign-in didn't finish. Check the terminal for details.");
    console.error(`\nSign-in failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

server.on("error", (err) => {
  console.error(`Couldn't listen on port ${port}: ${err.message}. Set GOOGLE_AUTH_PORT to another port.`);
  process.exit(1);
});

server.listen(port, "127.0.0.1", () => {
  console.log("Open this link, sign in with the Google account that owns the counseling calls and email replies, and allow access:\n");
  console.log(authUrl.toString());
  console.log("\nWaiting for Google to send you back here...");
});
