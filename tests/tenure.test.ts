import { describe, expect, it } from "vitest";
import { calculateTenure, parseJobDates } from "@/lib/scoring/tenure";

const tenureOf = (text: string) => calculateTenure(parseJobDates(text));

describe("tenure, using the examples in the Scoring Rules", () => {
  it("April 2026 – November 2026 is 7 months and is excluded", () => {
    expect(tenureOf("April 2026 – November 2026")).toMatchObject({ months: 7, status: "excluded" });
  });
  it("January 2024 – January 2025 is exactly 12 months and qualifies", () => {
    expect(tenureOf("January 2024 – January 2025")).toMatchObject({ months: 12, status: "qualifies" });
  });
  it("March 2021 – Present runs to December 2026: 69 months", () => {
    expect(tenureOf("March 2021 – Present")).toMatchObject({ months: 69, status: "qualifies" });
  });
  it("11 months does not qualify", () => {
    expect(tenureOf("Feb 2025 - Jan 2026")).toMatchObject({ months: 11, status: "excluded" });
  });
});

describe("date formats found in the sample resumes", () => {
  it.each([
    ["Jun 2025 – Oct 2026", 16],
    ["6/2026 – Present", 6],
    ["1/2026 – 6/2026", 5],
    ["08/2022 – 02/2023", 6],
    ["August 2014 – June 2022", 94],
    ["February 2024–August 5, 2024", 6],
    ["01.07.20 TO 04.07.23", 36],
    ["November 2025-Present", 13],
    ["Sept. 2019 to Current", 87],
    ["03/15/2021 - 04/01/2022", 13],
  ])("%s → %i months", (text, months) => {
    expect(tenureOf(text).months).toBe(months);
  });

  it("a single date is a job with no measurable length", () => {
    expect(tenureOf("July 2021")).toMatchObject({ months: 0, status: "excluded" });
  });
  it("returns uncertain when there is no date at all", () => {
    expect(tenureOf("Summer internship").status).toBe("uncertain");
  });
});

describe("year-only dates give a range", () => {
  it("2017-2019 could be 13 to 35 months, so it qualifies", () => {
    expect(tenureOf("2017-2019")).toMatchObject({ months: null, minMonths: 13, maxMonths: 35, status: "qualifies" });
  });
  it("2019-2020 could be 1 to 23 months, so it is uncertain", () => {
    expect(tenureOf("2019 - 2020")).toMatchObject({ minMonths: 1, maxMonths: 23, status: "uncertain" });
  });
  it("a single year is at most 11 months, so it is excluded", () => {
    expect(tenureOf("2026")).toMatchObject({ maxMonths: 11, status: "excluded" });
  });
  it("2012-2020 qualifies", () => {
    expect(tenureOf("2012-2020").status).toBe("qualifies");
  });
});
