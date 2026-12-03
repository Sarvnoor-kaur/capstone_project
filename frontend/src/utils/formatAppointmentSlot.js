export const formatAppointmentSlot = (slot, timezoneOffset = 0) => {
  const localSlot = new Date(
    new Date(slot).getTime() - timezoneOffset * 60 * 1000
  );
  const date = localSlot.toLocaleDateString(undefined, { timeZone: "UTC" });
  const time = localSlot.toLocaleTimeString(undefined, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date}, ${time}`;
};
