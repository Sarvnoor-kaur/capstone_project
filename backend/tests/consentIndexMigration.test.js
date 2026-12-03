import test from "node:test";
import assert from "node:assert/strict";
import { removeLegacyConsentStudentIndex } from "../services/consentIndexMigration.js";

test("removes the obsolete unique student index from the consents collection", async () => {
  const droppedIndexes = [];
  const collection = {
    indexes: async () => [
      { name: "_id_", key: { _id: 1 } },
      { name: "student_1", key: { student: 1 }, unique: true },
      { name: "userId_1_consentType_1", key: { userId: 1, consentType: 1 } },
    ],
    dropIndex: async (name) => droppedIndexes.push(name),
  };

  const removedIndex = await removeLegacyConsentStudentIndex(collection);

  assert.equal(removedIndex, "student_1");
  assert.deepEqual(droppedIndexes, ["student_1"]);
});

test("does not remove unrelated or non-unique consent indexes", async () => {
  const droppedIndexes = [];
  const collection = {
    indexes: async () => [
      { name: "_id_", key: { _id: 1 } },
      { name: "student_1", key: { student: 1 } },
      { name: "userId_1", key: { userId: 1 }, unique: true },
      {
        name: "student_1_consentType_1",
        key: { student: 1, consentType: 1 },
        unique: true,
      },
    ],
    dropIndex: async (name) => droppedIndexes.push(name),
  };

  const removedIndex = await removeLegacyConsentStudentIndex(collection);

  assert.equal(removedIndex, null);
  assert.deepEqual(droppedIndexes, []);
});
