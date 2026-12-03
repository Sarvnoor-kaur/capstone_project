import test from "node:test";
import assert from "node:assert/strict";
import { resolveMoodSharingEnabled } from "../services/moodSharingService.js";

test("accepted counselor sharing consent enables mood visibility", () => {
  assert.equal(
    resolveMoodSharingEnabled(
      { shareMoodWithCounselor: false },
      { isAccepted: true }
    ),
    true
  );
});

test("a withdrawn consent overrides an earlier profile preference", () => {
  assert.equal(
    resolveMoodSharingEnabled(
      { shareMoodWithCounselor: true },
      { isAccepted: false }
    ),
    false
  );
});

test("the profile preference is used when no counselor consent exists", () => {
  assert.equal(resolveMoodSharingEnabled({ shareMoodWithCounselor: true }, null), true);
  assert.equal(resolveMoodSharingEnabled({ shareMoodWithCounselor: false }, null), false);
});
