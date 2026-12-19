import { EVALUATION_DATE, MIN_TENURE_MONTHS } from "./rules";

export interface MonthDate {
  year: number;
  /** 1 to 12, or null when the resume gives only a year. */
  month: number | null;
}

export interface JobDates {
  start: MonthDate | null;
  end: MonthDate | null;
  isOngoing: boolean;
}

export type TenureStatus = "qualifies" | "excluded" | "uncertain";

export interface Tenure {
  /** Exact elapsed months, or null when a year-only date leaves a range. */
  months: number | null;
  minMonths: number;
  maxMonths: number;
  status: TenureStatus;
  /** Plain words, shown next to the resume's own dates. */
  explanation: string;
}

const MONTH_NAMES =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const ONGOING = /\b(present|current|currently|now|ongoing|to date|till date|today)\b/i;

const TOKEN = new RegExp(
  [
    `\\b(?<name>${MONTH_NAMES})\\.?,?\\s*(?:\\d{1,2}(?:st|nd|rd|th)?,?\\s+)?'?(?<nameYear>\\d{4}|\\d{2})\\b`,
    `(?<a>\\d{1,2})(?<sep>[/.])(?:(?<b>\\d{1,2})[/.])?(?<numYear>\\d{4}|\\d{2})\\b`,
    `(?<yearOnly>\\b(?:19|20)\\d{2}\\b)`,
    `(?<ongoing>${ONGOING.source})`,
  ].join("|"),
  "gi",
);

function fullYear(text: string): number {
  const value = Number(text);
  if (text.length === 4) return value;
  return value > 50 ? 1900 + value : 2000 + value;
}

function monthFromName(name: string): number {
  const order = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  return order.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

/** "03/2021" is month/year. "03/15/2021" is month/day/year, "15.03.2021" day.month.year. */
function monthFromNumbers(a: number, b: number | null, separator: string): number | null {
  if (b === null) return a >= 1 && a <= 12 ? a : null;
  const month = separator === "." || a > 12 ? b : a;
  return month >= 1 && month <= 12 ? month : null;
}

type DateToken = { kind: "date"; date: MonthDate } | { kind: "ongoing" };

function readTokens(text: string): DateToken[] {
  const tokens: DateToken[] = [];
  for (const match of text.matchAll(TOKEN)) {
    const g = match.groups ?? {};
    if (g.ongoing) tokens.push({ kind: "ongoing" });
    else if (g.name) tokens.push({ kind: "date", date: { year: fullYear(g.nameYear), month: monthFromName(g.name) } });
    else if (g.a) {
      const month = monthFromNumbers(Number(g.a), g.b ? Number(g.b) : null, g.sep);
      tokens.push({ kind: "date", date: { year: fullYear(g.numYear), month } });
    } else if (g.yearOnly) tokens.push({ kind: "date", date: { year: Number(g.yearOnly), month: null } });
  }
  return tokens;
}

/**
 * Reads a job's dates from the text exactly as the resume wrote it, for
 * example "Jun 2025 – Oct 2026", "6/2026 – Present" or "2017-2019".
 * Returns null when the text holds no date this parser understands.
 */
export function parseJobDates(datesText: string): JobDates | null {
  const tokens = readTokens(datesText);
  const first = tokens[0];
  if (!first || first.kind !== "date") return null;
  const second = tokens[1];
  if (!second) return { start: first.date, end: first.date, isOngoing: false };
  if (second.kind === "ongoing") return { start: first.date, end: null, isOngoing: true };
  return { start: first.date, end: second.date, isOngoing: false };
}

const index = (year: number, month: number) => year * 12 + month;

function describe(date: MonthDate): string {
  if (date.month === null) return String(date.year);
  return `${date.year}-${String(date.month).padStart(2, "0")}`;
}

/**
 * Tenure is the number of elapsed calendar months between the start month
 * and the end month: April 2026 to November 2026 is 7, January 2024 to
 * January 2025 is 12. Ongoing jobs run to the evaluation date.
 *
 * A year-only date could be any month of that year, so it gives a range.
 * The job qualifies only if even the shortest reading reaches 12 months,
 * is excluded if even the longest falls short, and is otherwise uncertain.
 */
export function calculateTenure(dates: JobDates | null): Tenure {
  if (!dates || !dates.start) {
    return { months: null, minMonths: 0, maxMonths: 0, status: "uncertain", explanation: "No usable dates were found for this job." };
  }
  const end: MonthDate = dates.isOngoing || !dates.end ? { ...EVALUATION_DATE } : dates.end;
  const { start } = dates;

  const latestStart = index(start.year, start.month ?? 12);
  const earliestStart = index(start.year, start.month ?? 1);
  const earliestEnd = index(end.year, end.month ?? 1);
  const latestEnd = index(end.year, end.month ?? 12);

  const minMonths = Math.max(0, earliestEnd - latestStart);
  const maxMonths = Math.max(0, latestEnd - earliestStart);
  const span = `${describe(start)} to ${dates.isOngoing ? `${describe(end)} (ongoing, evaluation date)` : describe(end)}`;

  if (minMonths === maxMonths) {
    const status: TenureStatus = minMonths >= MIN_TENURE_MONTHS ? "qualifies" : "excluded";
    return { months: minMonths, minMonths, maxMonths, status, explanation: `${minMonths} months (${span}).` };
  }
  const status: TenureStatus =
    minMonths >= MIN_TENURE_MONTHS ? "qualifies" : maxMonths < MIN_TENURE_MONTHS ? "excluded" : "uncertain";
  return {
    months: null,
    minMonths,
    maxMonths,
    status,
    explanation: `Between ${minMonths} and ${maxMonths} months (${span}); the resume gives a year without a month.`,
  };
}
