import { describe, expect, it } from "vitest";
import {
  BREATHING_EXERCISES,
  GUIDED_WELLNESS_EXERCISES,
  WELLNESS_CATEGORIES,
} from "../data/wellnessExercises.js";

describe("student wellness activities", () => {
  it("only exposes breathing activities", () => {
    expect(WELLNESS_CATEGORIES.map(({ id }) => id)).toEqual([
      "breathing",
    ]);
    expect(BREATHING_EXERCISES).toHaveLength(3);
    expect(BREATHING_EXERCISES.every(({ category }) => category === "breathing")).toBe(true);
    expect(GUIDED_WELLNESS_EXERCISES).toHaveLength(0);
  });
});
