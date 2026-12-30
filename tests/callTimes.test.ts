import { describe, expect, it } from "vitest";
import { callTimes, callWindow } from "@/app/brands/callTimes";

describe("Strategy call calendar in IST", () => {
  const { start, end } = callWindow(Date.parse("2026-12-30T08:17:42Z"));

  it("starts at the next minute and stops at the 90-day limit", () => {
    expect(start).toBe("2026-12-30T13:48");
    expect(end).toBe("2027-03-30T13:47");
    expect(callTimes("2026-12-30", start, end)[0]).toBe("13:48");
    expect(callTimes("2027-03-30", start, end).at(-1)).toBe("13:47");
    expect(callTimes("2026-12-29", start, end)).toEqual([]);
    expect(callTimes("2027-03-31", start, end)).toEqual([]);
  });

  it("allows every minute on a Sunday beyond the first week", () => {
    const times = callTimes("2027-01-17", start, end);
    expect(times).toHaveLength(1440);
    expect(times[0]).toBe("00:00");
    expect(times).toContain("13:31");
    expect(times.at(-1)).toBe("23:59");
  });

  it("moves the earliest date forward when there are no minutes left today", () => {
    const late = callWindow(Date.parse("2026-12-31T23:59:00+05:30"));
    expect(late.start).toBe("2027-01-01T00:00");
    expect(callTimes("2026-12-31", late.start, late.end)).toEqual([]);
  });
});
