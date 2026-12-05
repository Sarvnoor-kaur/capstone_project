import test from "node:test";
import assert from "node:assert/strict";
import SupportRequest from "../models/SupportRequest.js";
import { getAppointmentSlotsForDate } from "../services/appointmentSlots.js";

test("appointment slots are offered in the requested local timezone", () => {
  const now = new Date("2026-01-05T00:00:00.000Z");
  const slots = getAppointmentSlotsForDate("2026-01-06", {
    now,
    timezoneOffset: -330,
  });

  assert.equal(slots.length, 16);
  assert.equal(slots[0], "2026-01-06T03:30:00.000Z");
  assert.equal(slots[slots.length - 1], "2026-01-06T11:00:00.000Z");
});

test("appointment slots exclude past times, weekends, and invalid dates", () => {
  const now = new Date("2026-01-05T10:15:00.000Z");

  assert.deepEqual(
    getAppointmentSlotsForDate("2026-01-05", { now }).slice(0, 2),
    ["2026-01-05T10:30:00.000Z", "2026-01-05T11:00:00.000Z"]
  );
  assert.deepEqual(getAppointmentSlotsForDate("2026-01-10", { now }), []);
  assert.deepEqual(getAppointmentSlotsForDate("2026-02-31", { now }), []);
});

test("booked slots are unique across in-person sessions and calls", () => {
  const slotIndex = SupportRequest.schema
    .indexes()
    .find(([fields]) => fields.appointmentSlot === 1);

  assert.ok(slotIndex);
  assert.equal(slotIndex[1].unique, true);
  // No preferredMode in the filter: a call and an in-person session can't share a slot.
  assert.deepEqual(slotIndex[1].partialFilterExpression, {
    appointmentSlot: { $type: "string" },
  });
});
