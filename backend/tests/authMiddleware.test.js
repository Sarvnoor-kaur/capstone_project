import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRole, requireRole } from "../middleware/authMiddleware.js";

const runRoleCheck = (roles, role) => {
  let statusCode;
  let nextCalled = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };

  requireRole(roles)(
    { user: { role } },
    response,
    () => {
      nextCalled = true;
    }
  );

  return { statusCode, nextCalled };
};

test("requireRole rejects a student on counselor-only routes", () => {
  const result = runRoleCheck(["counselor"], "student");

  assert.equal(result.statusCode, 403);
  assert.equal(result.nextCalled, false);
});

test("legacy counsellor role retains counselor permissions", () => {
  assert.equal(normalizeRole("counsellor"), "counselor");
  assert.deepEqual(runRoleCheck(["counselor"], "counsellor"), {
    statusCode: undefined,
    nextCalled: true,
  });
});
