// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { reminderDelayMs } from "./reminder.ts";

test("the reminder waits until the estimate drops to the TA's minutes", () => {
  assert.equal(reminderDelayMs(30 * 60, 15), 15 * 60_000);
  assert.equal(reminderDelayMs(15 * 60, 15), 0);
  assert.equal(reminderDelayMs(4 * 60, 15), 0, "already closer than that: due now");
});

test("no reminder when the TA turned it off or the wait is unknown", () => {
  assert.equal(reminderDelayMs(30 * 60, 0), null);
  assert.equal(reminderDelayMs(undefined, 15), null);
});
