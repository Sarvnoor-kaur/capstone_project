/**
 * Earlier versions only blocked double-booking for in-person sessions, so the
 * unique appointmentSlot index was limited to preferredMode "in_person". Calls
 * now share the same slots, so that index is replaced by one covering every
 * request that has a slot. MongoDB cannot change an index's options in place,
 * so the old one has to be dropped before the new one can be built.
 */
export const removeLegacyAppointmentSlotIndex = async (collection) => {
  const indexes = await collection.indexes();
  const legacyIndex = indexes.find(
    (index) =>
      Object.keys(index.key).length === 1 &&
      index.key.appointmentSlot === 1 &&
      index.partialFilterExpression?.preferredMode !== undefined
  );

  if (!legacyIndex) {
    return null;
  }

  try {
    await collection.dropIndex(legacyIndex.name);
    return legacyIndex.name;
  } catch (error) {
    // 27 = IndexNotFound: another process already dropped it.
    if (error.code === 27) {
      return null;
    }
    throw error;
  }
};

/** Drops the legacy slot index if present, then builds the model's current indexes. */
export const ensureSupportRequestIndexes = async (SupportRequest) => {
  const removed = await removeLegacyAppointmentSlotIndex(SupportRequest.collection);
  if (removed) {
    console.warn(`Replaced obsolete MongoDB index "${removed}" on supportrequests`);
  }
  await SupportRequest.createIndexes();
  return removed;
};
