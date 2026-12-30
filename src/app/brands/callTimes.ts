import { istInputValue } from "@/lib/client/format";
import { CALL_DAYS_AHEAD, DAY, MIN } from "@/lib/domain/config";

// Compare zero-padded IST timestamps in the same format the campaign API accepts.
export function callWindow(now: number) {
  return { start: istInputValue(now + MIN), end: istInputValue(now + CALL_DAYS_AHEAD * DAY) };
}

const minutes = Array.from({ length: 24 * 60 }, (_, i) =>
  `${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`,
);

export function callTimes(day: string, start: string, end: string) {
  if (day < start.slice(0, 10) || day > end.slice(0, 10)) return [];
  const first = start.startsWith(day) ? minutes.indexOf(start.slice(11)) : 0;
  const last = end.startsWith(day) ? minutes.indexOf(end.slice(11)) + 1 : minutes.length;
  return minutes.slice(first, last);
}
