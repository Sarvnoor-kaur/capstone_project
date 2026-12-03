import express from "express";
import SupportRequest from "../models/SupportRequest.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import { getAppointmentSlotsForDate } from "../services/appointmentSlots.js";

const router = express.Router();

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
    const bookedSlots = await SupportRequest.find({
      preferredMode: "in_person",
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

    if (preferredMode === "in_person") {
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

      const alreadyBooked = await SupportRequest.exists({
        preferredMode: "in_person",
        appointmentSlot,
      });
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
    const requests = await SupportRequest.find({ student: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get("/", protect, requireRole(["counselor"]), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const requests = await SupportRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate("student", "name email");
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.put("/:id", protect, requireRole(["counselor"]), async (req, res) => {
  try {
    const { status, counselorNote } = req.body;
    const supportRequest = await SupportRequest.findByIdAndUpdate(
      req.params.id,
      { status, counselorNote },
      { new: true }
    ).populate("student", "name email");

    if (!supportRequest) {
      return res.status(404).json({ message: "Support request not found" });
    }
    res.json(supportRequest);
  } catch (err) {
    res.status(400).json({ message: "Error updating support request" });
  }
});

export default router;
