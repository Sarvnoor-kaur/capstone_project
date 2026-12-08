# Google setup: Meet links for calls and email replies

Two features use Google, through **one Google account** (for example the
counseling team's account):

- **Video calls.** When a student books a call and a counselor accepts it, the
  backend creates a 30-minute Google Calendar event at the booked time with a
  Google Meet link. The link then appears for both the student and the
  counselor in Mentovya.
- **Email replies.** When a student chooses Email, the counselor can click
  **Send by email**. The reply is sent through Gmail from that account to the
  student's account email and saved on the request.

The backend needs three values for the account in `backend/.env`:
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN`. Until they
are set, accepting a call or sending an email shows the counselor that Google
isn't set up on the server yet, and nothing else is affected.

## 1. Create the Google Cloud credentials (once)

1. Sign in to <https://console.cloud.google.com> with the Google account that
   should own the meetings and send the emails, and create a new project (for
   example "Mentovya").
2. Go to **APIs & Services → Library** and enable two APIs: search for
   **Google Calendar API** and click **Enable**, then do the same for
   **Gmail API**.
3. Go to **Google Auth Platform** (called **OAuth consent screen** in older
   consoles) and click **Get started**:
   - App name: `Mentovya`; support email: your email.
   - Audience: **External**.
   - Under **Audience → Test users**, add the same Google account.
   - Under **Data access**, add the scopes
     `https://www.googleapis.com/auth/calendar.events` and
     `https://www.googleapis.com/auth/gmail.send`.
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

Open the printed link, sign in with the account, and allow access to both
calendar events and sending email. The helper saves `GOOGLE_REFRESH_TOKEN` into
`backend/.env` for you; then **restart the backend**. Keep this value secret: it
lets the server manage that account's calendar events and send email from it.
Running the helper again replaces the saved token.

If you set up Meet links before email replies existed, run the helper once more
so the token also allows sending email. Until then, **Send by email** tells the
counselor to do this.

## Optional settings

| Setting | Default | Meaning |
|---|---|---|
| `GOOGLE_CALENDAR_ID` | `primary` | Which calendar of that account the events go in. |
| `GOOGLE_SEND_INVITES` | `false` | `true` makes Google email the invite to the student and counselor. Keep it `false` with test accounts such as `student1@test.com`, which are real domains that are not yours. |
| `EMAIL_REDIRECT_TO` | empty | While set, every email reply goes to this address instead of the student, and its subject says who it was meant for. Use your own address while testing with made-up student emails; leave it empty to email students for real. |
| `EMAIL_FROM` | the account itself | Sender shown to the student, e.g. `Mentovya Counseling <team@gmail.com>`. The address must be the account's own (or one of its Gmail "Send mail as" addresses). |
| `APP_URL` | `http://localhost:3000` | Website address used for the link in the email. |

## Joining the call

The student's and counselor's Mentovya email addresses are added as guests on
the event. Anyone signed in to Google with one of those addresses joins
directly. Anyone else (for example a student whose Mentovya email is not a
Google account) has to click **Ask to join** and be let in by someone in the
meeting.

## Email replies

- Only requests where the student chose **Email** have the **Send by email**
  button, and only while the request isn't closed.
- The subject is always "A reply from your Mentovya counselor", so the topic
  of the request doesn't show in phone notifications. The email contains the
  counselor's reply, their name, and a link back to Mentovya.
- If the student answers the email, the answer arrives in the Google account's
  Gmail inbox, not in Mentovya.
- Each email sent is listed on the counselor's request card, and the student
  sees "Emailed to you on …" under the reply.
- A personal Gmail account can send about 500 emails a day.
