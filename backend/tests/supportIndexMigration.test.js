import test from "node:test";
import assert from "node:assert/strict";
import {
  removeLegacyAppointmentSlotIndex,
  ensureSupportRequestIndexes,
} from "../services/supportIndexMigration.js";

const LEGACY = {
  name: "appointmentSlot_1",
  key: { appointmentSlot: 1 },
  unique: true,
  partialFilterExpression: { preferredMode: "in_person", appointmentSlot: { $type: "string" } },
};
const CURRENT = {
  name: "appointmentSlot_1",
  key: { appointmentSlot: 1 },
  unique: true,
  partialFilterExpression: { appointmentSlot: { $type: "string" } },
};

const fakeCollection = (indexes, dropError) => {
  const dropped = [];
  return {
    dropped,
    indexes: async () => indexes,
    dropIndex: async (name) => {
      if (dropError) throw dropError;
      dropped.push(name);
    },
  };
};

test("drops the old in-person-only slot index", async () => {
  const collection = fakeCollection([{ name: "_id_", key: { _id: 1 } }, LEGACY]);

  assert.equal(await removeLegacyAppointmentSlotIndex(collection), "appointmentSlot_1");
  assert.deepEqual(collection.dropped, ["appointmentSlot_1"]);
});

test("keeps the current slot index", async () => {
  const collection = fakeCollection([{ name: "_id_", key: { _id: 1 } }, CURRENT]);

  assert.equal(await removeLegacyAppointmentSlotIndex(collection), null);
  assert.deepEqual(collection.dropped, []);
});

test("an index already dropped by another process is not an error", async () => {
  const collection = fakeCollection([LEGACY], Object.assign(new Error("index not found"), { code: 27 }));

  assert.equal(await removeLegacyAppointmentSlotIndex(collection), null);
});

test("ensureSupportRequestIndexes rebuilds indexes after removing the old one", async () => {
  const order = [];
  const collection = fakeCollection([LEGACY]);
  const originalDrop = collection.dropIndex;
  collection.dropIndex = async (name) => {
    order.push("drop");
    return originalDrop(name);
  };
  const model = { collection, createIndexes: async () => order.push("create") };

  await ensureSupportRequestIndexes(model);

  assert.deepEqual(order, ["drop", "create"]);
});
