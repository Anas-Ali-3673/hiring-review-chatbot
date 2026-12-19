import { describe, expect, it } from "vitest";
import { lastNameOf, rankCandidates } from "@/lib/scoring/rank";

const row = (name: string, total: number, meetsBothGates: boolean) => ({ name, total, meetsBothGates });

describe("ranking", () => {
  it("lists candidates who meet both gates first, whatever their total", () => {
    const ranked = rankCandidates([row("Ann Lee", 100, false), row("Bo Kim", 10, true)]);
    expect(ranked.map((r) => r.name)).toEqual(["Bo Kim", "Ann Lee"]);
  });

  it("sorts by total inside each group, highest first", () => {
    const ranked = rankCandidates([row("A One", 32.5, true), row("B Two", 75, true), row("C Three", 50, true)]);
    expect(ranked.map((r) => r.total)).toEqual([75, 50, 32.5]);
  });

  it("shares a rank between ties and skips the next: 1, 2, 3, 3, 5", () => {
    const ranked = rankCandidates([
      row("A Able", 90, true),
      row("B Baker", 80, true),
      row("D Young", 70, true),
      row("C Adams", 70, true),
      row("E Echo", 60, true),
    ]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3, 3, 5]);
  });

  it("lists tied candidates alphabetically by last name", () => {
    const ranked = rankCandidates([row("Zed Brown", 70, true), row("Amy Zhang", 70, true), row("Carl Adams", 70, true)]);
    expect(ranked.map((r) => r.name)).toEqual(["Carl Adams", "Zed Brown", "Amy Zhang"]);
  });

  it("does not tie candidates in different gate groups", () => {
    const ranked = rankCandidates([row("A Able", 50, true), row("B Baker", 50, false), row("C Cole", 50, false)]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 2]);
  });
});

describe("last name", () => {
  it.each([
    ["Alexander Valdez III", "Valdez"],
    ["Jane Doe, CPA", "Doe"],
    ["Yijia (Harper) Hong", "Hong"],
    ["Md. Mustafizur Rahman Khan Mamun", "Mamun"],
    ["Jy'Trevian Vance", "Vance"],
  ])("%s → %s", (name, last) => {
    expect(lastNameOf(name)).toBe(last);
  });
});
