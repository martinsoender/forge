import { it, expect } from "vitest";
import { formatDateTime } from "./dateTime";
it("uses the applicable New York daylight saving offset", () => {
  expect(formatDateTime(new Date("2026-01-01T12:00Z"), "iso", "America/New_York")).toContain(
    "07:00",
  );
  expect(formatDateTime(new Date("2026-07-01T12:00Z"), "iso", "America/New_York")).toContain(
    "08:00",
  );
});
it("handles fractional offsets and day boundaries", () => {
  expect(formatDateTime(new Date("2026-01-01T20:00Z"), "iso", "Asia/Kathmandu")).toContain(
    "2026-01-02 01:45",
  );
});
