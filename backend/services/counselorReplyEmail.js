/**
 * The email a student gets when a counselor answers their request by email.
 * The subject stays general so the request's topic doesn't show in phone
 * notifications or inbox previews.
 */

export const COUNSELOR_REPLY_SUBJECT = "A reply from your Mentovya counselor";

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
  );

const CRISIS_NOTE =
  "If you're in immediate danger or thinking about harming yourself, contact local emergency services or a crisis helpline now. This mailbox isn't monitored around the clock.";

/** @returns {{ subject: string, text: string, html: string }} */
export const buildCounselorReplyEmail = ({ studentName, counselorName, message, appUrl }) => {
  const greeting = studentName ? `Hi ${studentName},` : "Hi,";
  const signature = `${counselorName || "Your counselor"}, Mentovya counseling team`;
  const supportUrl = `${String(appUrl || "http://localhost:3000").replace(/\/+$/, "")}/support`;

  const text = [
    greeting,
    "",
    message,
    "",
    `— ${signature}`,
    "",
    `You can also read this reply, and see your other requests, at ${supportUrl}`,
    "",
    CRISIS_NOTE,
  ].join("\n");

  const paragraph = (content, style = "") => `<p style="margin:0 0 16px;${style}">${content}</p>`;
  const html = `<!DOCTYPE html>
<html><body style="margin:0;padding:24px;background:#f6f8f8;font-family:Arial,Helvetica,sans-serif;color:#1f2933;">
<div style="max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e3e8e8;border-radius:8px;font-size:15px;line-height:1.6;">
${paragraph(escapeHtml(greeting))}
${paragraph(escapeHtml(message).replace(/\r?\n/g, "<br>"), "white-space:normal;")}
${paragraph(`— ${escapeHtml(signature)}`)}
${paragraph(
  `You can also read this reply, and see your other requests, on <a href="${escapeHtml(supportUrl)}" style="color:#0f766e;">Mentovya</a>.`
)}
<p style="margin:0;font-size:13px;color:#5f6b76;">${escapeHtml(CRISIS_NOTE)}</p>
</div>
</body></html>`;

  return { subject: COUNSELOR_REPLY_SUBJECT, text, html };
};
