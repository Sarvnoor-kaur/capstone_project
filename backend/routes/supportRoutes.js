import express from "express";
import mongoose from "mongoose";
import SupportRequest, { SCHEDULED_MODES, MAX_EMAIL_REPLY_LENGTH } from "../models/SupportRequest.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import {
  getAppointmentSlotsForDate,
  SLOT_INTERVAL_MINUTES,
} from "../services/appointmentSlots.js";
import { googleMeetClient } from "../services/googleMeetService.js";
import { GoogleApiError } from "../services/googleAccessToken.js";
import { gmailClient } from "../services/gmailService.js";
import { buildCounselorReplyEmail } from "../services/counselorReplyEmail.js";

const router = express.Router();

const withPeople = (query) =>
  query
    .populate("student", "name email")
    .populate("acceptedBy", "name")
    .populate("emailReplies.sentBy", "name");

router.get("/slots", protect, requireRole(["student"]), async (req, res) => {
  const { date } = req.query;
  const timezoneOffset = Number(req.query.timezoneOffset ?? 0);
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isInteger(timezoneOffset) ||
    Math.abs(timezoneOffset) > 14 * 60
  ) {
    return res.status(400).json({ message: "A valid date is required" });
  }

  try {
    const slots = getAppointmentSlotsForDate(date, { timezoneOffset });
    // In-person sessions and calls share the same counselor time.
    const bookedSlots = await SupportRequest.find({
      appointmentSlot: { $in: slots },
    }).distinct("appointmentSlot");

    res.json({
      slots: slots.filter((slot) => !bookedSlots.includes(slot)),
    });
  } catch (err) {
    console.error("Failed to fetch appointment slots:", err);
    res.status(500).json({ message: "Failed to fetch appointment slots" });
  }
});

router.post("/", protect, requireRole(["student"]), async (req, res) => {
  try {
    const { topic, preferredMode = "email", description } = req.body;
    let appointmentSlot;

    if (SCHEDULED_MODES.includes(preferredMode)) {
      if (typeof req.body.appointmentSlot !== "string") {
        return res.status(400).json({
          message: "Choose an available appointment slot",
        });
      }

      const timezoneOffset = Number(req.body.timezoneOffset ?? 0);
      if (
        !Number.isInteger(timezoneOffset) ||
        Math.abs(timezoneOffset) > 14 * 60
      ) {
        return res.status(400).json({ message: "Invalid timezone offset" });
      }

      const requestedDate = new Date(req.body.appointmentSlot);
      if (Number.isNaN(requestedDate.getTime())) {
        return res.status(400).json({ message: "Invalid appointment slot" });
      }
      appointmentSlot = requestedDate.toISOString();

      const localDate = new Date(
        requestedDate.getTime() - timezoneOffset * 60 * 1000
      )
        .toISOString()
        .slice(0, 10);
      const validSlots = getAppointmentSlotsForDate(localDate, {
        timezoneOffset,
      });
      if (!validSlots.includes(appointmentSlot)) {
        return res.status(400).json({ message: "Invalid appointment slot" });
      }

      const alreadyBooked = await SupportRequest.exists({ appointmentSlot });
      if (alreadyBooked) {
        return res.status(409).json({
          message: "That appointment slot has just been booked. Choose another.",
        });
      }
    }

    const supportRequest = await SupportRequest.create({
      topic,
      preferredMode,
      description,
      ...(appointmentSlot ? { appointmentSlot } : {}),
      ...(appointmentSlot
        ? { appointmentTimezoneOffset: Number(req.body.timezoneOffset ?? 0) }
        : {}),
      student: req.user._id,
    });
    res.status(201).json(supportRequest);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "That appointment slot has just been booked. Choose another.",
      });
    }
    console.error("Failed to create support request:", err);
    res.status(400).json({ message: "Error creating support request" });
  }
});


router.get("/my", protect, requireRole(["student"]), async (req, res) => {
  try {
    const requests = await SupportRequest.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .populate("acceptedBy", "name");
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get("/", protect, requireRole(["counselor"]), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const requests = await withPeople(
      SupportRequest.find(filter).sort({ createdAt: -1 })
    );
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.put("/:id", protect, requireRole(["counselor"]), async (req, res) => {
  try {
    const { status, counselorNote } = req.body;
    const supportRequest = await withPeople(
      SupportRequest.findByIdAndUpdate(
        req.params.id,
        { status, counselorNote },
        { new: true }
      )
    );

    if (!supportRequest) {
      return res.status(404).json({ message: "Support request not found" });
    }
    res.json(supportRequest);
  } catch (err) {
    res.status(400).json({ message: "Error updating support request" });
  }
});

/**
 * A counselor accepts a call request: a Google Meet is scheduled for the
 * booked slot, and the link is saved so both the student and counselors see it.
 * An optional `counselorNote` in the body is saved with it.
 */
router.post(
  "/:id/accept",
  protect,
  requireRole(["counselor"]),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid support request ID" });
      }

      const supportRequest = await withPeople(
        SupportRequest.findById(req.params.id)
      );
      if (!supportRequest) {
        return res.status(404).json({ message: "Support request not found" });
      }
      if (supportRequest.meetLink) {
        // Already accepted (possibly by another counselor): return it as is.
        return res.json(supportRequest);
      }
      if (supportRequest.preferredMode !== "call") {
        return res
          .status(400)
          .json({ message: "Only call requests get a Google Meet link." });
      }
      if (supportRequest.status === "closed") {
        return res.status(400).json({ message: "This request is closed." });
      }
      if (!supportRequest.appointmentSlot) {
        return res.status(400).json({
          message:
            "This call request has no session time, so a meeting can't be scheduled. Ask the student to send a new request and choose a time.",
        });
      }

      const start = new Date(supportRequest.appointmentSlot);
      const sessionEnd = start.getTime() + SLOT_INTERVAL_MINUTES * 60 * 1000;
      if (sessionEnd <= Date.now()) {
        return res
          .status(400)
          .json({ message: "This session time has already passed." });
      }

      const meeting = await googleMeetClient.createMeeting({
        requestId: `mentovya-${supportRequest._id}-${Date.now()}`,
        start,
        durationMinutes: SLOT_INTERVAL_MINUTES,
        attendees: [supportRequest.student?.email, req.user.email],
        summary: "Mentovya counseling call",
        description:
          "Counseling call booked through Mentovya. Join with the Google Meet link at the scheduled time.",
      });

      const { counselorNote } = req.body || {};
      const accepted = await withPeople(
        SupportRequest.findOneAndUpdate(
          { _id: supportRequest._id, meetLink: { $exists: false } },
          {
            $set: {
              meetLink: meeting.meetLink,
              calendarEventId: meeting.eventId,
              acceptedBy: req.user._id,
              acceptedAt: new Date(),
              status: "in_progress",
              ...(typeof counselorNote === "string" ? { counselorNote } : {}),
            },
          },
          { new: true }
        )
      );

      if (!accepted) {
        // Another counselor accepted at the same moment; keep their meeting.
        await googleMeetClient.deleteMeeting(meeting.eventId).catch(() => {});
        return res.json(
          await withPeople(SupportRequest.findById(supportRequest._id))
        );
      }

      res.json(accepted);
    } catch (err) {
      if (err instanceof GoogleApiError) {
        console.error("Google Meet creation failed:", err.code, err.message);
        return res
          .status(err.status)
          .json({ message: err.message, code: err.code });
      }
      console.error("Failed to accept support request:", err);
      res.status(500).json({ message: "Couldn't accept the request. Please try again." });
    }
  }
);

/**
 * A counselor answers a request by email: the reply is sent to the student's
 * account email from the counseling team's Gmail, saved as the counselor's
 * response, and recorded in emailReplies.
 */
router.post("/:id/email", protect, requireRole(["counselor"]), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid support request ID" });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message) {
      return res.status(400).json({ message: "Write a reply before sending it by email." });
    }
    if (message.length > MAX_EMAIL_REPLY_LENGTH) {
      return res.status(400).json({
        message: `Replies sent by email can be up to ${MAX_EMAIL_REPLY_LENGTH} characters.`,
      });
    }

    const supportRequest = await withPeople(SupportRequest.findById(req.params.id));
    if (!supportRequest) {
      return res.status(404).json({ message: "Support request not found" });
    }
    if (supportRequest.preferredMode !== "email") {
      return res.status(400).json({
        message: "Only requests where the student chose email can be answered by email.",
      });
    }
    if (supportRequest.status === "closed") {
      return res.status(400).json({ message: "This request is closed. Reopen it to send an email." });
    }
    if (!supportRequest.student?.email) {
      return res.status(400).json({
        message: "This student's account was deleted, so there's no email address to send to.",
      });
    }

    const email = buildCounselorReplyEmail({
      studentName: supportRequest.student.name,
      counselorName: req.user.name,
      message,
      appUrl: process.env.APP_URL,
    });
    const sent = await gmailClient.sendEmail({ to: supportRequest.student.email, ...email });

    let updated;
    try {
      updated = await withPeople(
        SupportRequest.findByIdAndUpdate(
          supportRequest._id,
          {
            $set: { counselorNote: message, status: "in_progress" },
            $push: {
              emailReplies: {
                message,
                sentBy: req.user._id,
                sentAt: new Date(),
                messageId: sent.messageId,
                redirected: sent.redirected,
              },
            },
          },
          { new: true }
        )
      );
    } catch (saveError) {
      console.error("Email sent but the support request couldn't be updated:", saveError);
      return res.status(500).json({
        message: "The email was sent, but it couldn't be saved here. Refresh the page before sending it again.",
      });
    }

    res.json(updated);
  } catch (err) {
    if (err instanceof GoogleApiError) {
      console.error("Sending email failed:", err.code, err.message);
      return res.status(err.status).json({ message: err.message, code: err.code });
    }
    console.error("Failed to email support request reply:", err);
    res.status(500).json({ message: "Couldn't send the email. Please try again." });
  }
});

export default router;
