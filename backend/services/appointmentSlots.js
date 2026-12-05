export const SLOT_INTERVAL_MINUTES = 30;
const SLOT_START_MINUTES = 9 * 60;
const SLOT_END_MINUTES = 17 * 60;
const MAX_BOOKING_DAYS = 30;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export const getAppointmentSlotsForDate = (
  date,
  { now = new Date(), timezoneOffset = 0 } = {}
) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return [];
  }

  const day = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
    return [];
  }

  const localNow = new Date(now.getTime() - timezoneOffset * 60 * 1000);
  const today = Date.UTC(
    localNow.getUTCFullYear(),
    localNow.getUTCMonth(),
    localNow.getUTCDate()
  );
  const dayDifference = (day.getTime() - today) / DAY_IN_MILLISECONDS;
  if (dayDifference < 0 || dayDifference > MAX_BOOKING_DAYS) {
    return [];
  }

  const weekday = day.getUTCDay();
  if (weekday === 0 || weekday === 6) {
    return [];
  }

  const slots = [];
  for (
    let minutes = SLOT_START_MINUTES;
    minutes < SLOT_END_MINUTES;
    minutes += SLOT_INTERVAL_MINUTES
  ) {
    const slot = new Date(
      Date.UTC(
        day.getUTCFullYear(),
        day.getUTCMonth(),
        day.getUTCDate(),
        Math.floor(minutes / 60),
        minutes % 60
      ) +
        timezoneOffset * 60 * 1000
    );
    if (slot > now) {
      slots.push(slot.toISOString());
    }
  }

  return slots;
};
