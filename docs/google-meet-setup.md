# Google Meet setup for counseling calls

When a student books a **call** and a counselor accepts it, the backend creates a
30-minute Google Calendar event at the booked time with a Google Meet link. The
link then appears for both the student and the counselor in Mentovya.

All meetings are created by **one Google account**, for example the counseling
team's account. The backend needs three values for it in `backend/.env`:
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN`. Until they
are set, accepting a call shows the counselor "Google Meet isn't set up on the
server yet", and nothing else is affected.

## 1. Create the Google Cloud credentials (once)

1. Sign in to <https://console.cloud.google.com> with the Google account that
   should own the meetings, and create a new project (for example "Mentovya").
2. Go to **APIs & Services → Library**, search for **Google Calendar API** and
   click **Enable**.
3. Go to **Google Auth Platform** (called **OAuth consent screen** in older
   consoles) and click **Get started**:
   - App name: `Mentovya`; support email: your email.
   - Audience: **External**.
   - Under **Audience → Test users**, add the same Google account.
   - Under **Data access**, add the scope
     `https://www.googleapis.com/auth/calendar.events`.
4. Go to **Clients** (or **Credentials → Create credentials → OAuth client ID**),
   choose application type **Desktop app**, and create it. Copy the **Client ID**
   and **Client secret**.

> While the app is in **Testing** mode, Google expires the refresh token after
> **7 days**, so step 3 below has to be repeated weekly. For a longer-lived token,
> click **Publish app** under **Audience**. Google will then show an
> "unverified app" warning during sign-in; choose **Advanced → Go to Mentovya**.

## 2. Add the client ID and secret

In `backend/.env`:

```
GOOGLE_CLIENT_ID=<client id>
GOOGLE_CLIENT_SECRET=<client secret>
```

## 3. Get the refresh token

```
cd backend
npm run google:auth
```

Open the printed link, sign in with the meetings account, and allow access. The
helper saves `GOOGLE_REFRESH_TOKEN` into `backend/.env` for you; then **restart
the backend**. Keep this value secret: it lets the server manage that account's
calendar events. Running the helper again replaces the saved token.

## Optional settings

| Setting | Default | Meaning |
|---|---|---|
| `GOOGLE_CALENDAR_ID` | `primary` | Which calendar of that account the events go in. |
| `GOOGLE_SEND_INVITES` | `false` | `true` makes Google email the invite to the student and counselor. Keep it `false` with test accounts such as `student1@test.com`, which are real domains that are not yours. |

## Joining the call

The student's and counselor's Mentovya email addresses are added as guests on
the event. Anyone signed in to Google with one of those addresses joins
directly. Anyone else (for example a student whose Mentovya email is not a
Google account) has to click **Ask to join** and be let in by someone in the
meeting.
