import test from "node:test";
import assert from "node:assert/strict";

import { formatIST, getTimeRemaining, parseTime } from "../src/utils/timezone.js";

test("formats UTC instants in IST without applying the offset twice", () => {
  const formatted = formatIST(
    "2026-12-11T00:00:00Z",
    { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
  );
  assert.equal(formatted, "05:30");
});

test("parses AM, PM and 24-hour pickup times", () => {
  assert.deepEqual(parseTime("12:00 AM"), { hours: 0, minutes: 0 });
  assert.deepEqual(parseTime("12:15 PM"), { hours: 12, minutes: 15 });
  assert.deepEqual(parseTime("14:30"), { hours: 14, minutes: 30 });
  assert.throws(() => parseTime("25:00"), RangeError);
});

test("calculates pickup time remaining in IST independently of host timezone", () => {
  const originalNow = Date.now;
  Date.now = () => Date.parse("2026-12-11T00:00:00Z");
  try {
    assert.equal(getTimeRemaining("2026-12-11", "12:00 PM"), "6h 30m");
  } finally {
    Date.now = originalNow;
  }
});
