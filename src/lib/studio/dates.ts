/** The sample data ends on this day, so the studio treats it as today. */
export const TODAY = "2026-12-31";

const DAY = 86_400_000;
const parse = (date: string) => new Date(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number) =>
  new Date(parse(date).getTime() + days * DAY).toISOString().slice(0, 10);

export const weekday = (date: string) => parse(date).getUTCDay();

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const shortDate = (date: string) => short.format(parse(date));
export const longDate = (date: string) => long.format(parse(date));

/** Every day from `from` to `to`, both included. */
export function eachDay(from: string, to: string) {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}
