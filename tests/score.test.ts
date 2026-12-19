import { describe, expect, it } from "vitest";
import { scoreCandidate } from "@/lib/scoring/score";
import { calculateTenure, parseJobDates } from "@/lib/scoring/tenure";
import type { DutyKind } from "@/lib/scoring/rules";
import type { CandidateFacts, Degree, ExcelEvidence, Job } from "@/lib/scoring/types";

const cite = (excerpt: string) => ({ fileName: "resume.pdf", section: "Experience", excerpt });

let nextId = 0;
function job(datesText: string, kinds: DutyKind[], datesVerified = true): Job {
  nextId += 1;
  return {
    id: `job-${nextId}`,
    employer: "Acme Steel",
    title: "Billing Clerk",
    datesText,
    tenure: calculateTenure(parseJobDates(datesText)),
    datesVerified,
    section: "Experience",
    duties: kinds.map((kind) => ({ kind, citation: cite(`${kind} evidence`) })),
  };
}
const facts = (jobs: Job[], degrees: Degree[] = [], excel: ExcelEvidence[] = []): CandidateFacts => ({ jobs, degrees, excel });
const degree = (over: Partial<Degree>): Degree => ({ level: "bachelor", accounting: "accounting", inProgress: false, citation: cite("B.S. in Accounting"), ...over });
const excel = (over: Partial<ExcelEvidence>): ExcelEvidence => ({ techniques: [], describesWorkflow: false, statesNoExcel: false, citation: cite("Excel"), ...over });

describe("points", () => {
  it("gives full points for Yes ratings and totals 100", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["materials_invoicing", "ar_follow_through", "payroll_processing"])]));
    expect(score.criteria.materialsInvoicing).toMatchObject({ rating: "Yes", points: 65 });
    expect(score.criteria.arFollowThrough.points).toBe(10);
    expect(score.criteria.payroll.points).toBe(25);
    expect(score.arScore).toBe(75);
    expect(score.total).toBe(100);
  });

  it("gives the half points in the rules for Maybe: 32.50, 5.00, 12.50", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["customer_invoicing_unclear", "ar_unclear", "payroll_adjacent"])]));
    expect(score.criteria.materialsInvoicing.points).toBe(32.5);
    expect(score.criteria.arFollowThrough.points).toBe(5);
    expect(score.criteria.payroll.points).toBe(12.5);
    expect(score.total).toBe(50);
  });

  it("states the missing fact whenever a rating is Maybe", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["customer_invoicing_unclear"])]));
    expect(score.criteria.materialsInvoicing.missingFact).toMatch(/unclear whether invoices included materials/);
  });

  it("gives 0 for service-only billing", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["service_only_invoicing"])]));
    expect(score.criteria.materialsInvoicing).toMatchObject({ rating: "No", points: 0 });
    expect(score.criteria.materialsInvoicing.evidence[0].outcome).toBe("does not qualify");
  });

  it("never adds vendor AP to the total", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["vendor_ap"])]));
    expect(score.criteria.vendorAp).toMatchObject({ rating: "Yes", points: 0 });
    expect(score.total).toBe(0);
  });
});

describe("tenure", () => {
  it("excludes duties from a job shorter than 12 months", () => {
    const score = scoreCandidate(facts([job("April 2026 – November 2026", ["materials_invoicing"])]));
    expect(score.criteria.materialsInvoicing).toMatchObject({ rating: "No", points: 0 });
    expect(score.criteria.materialsInvoicing.evidence[0].outcome).toBe("excluded by tenure");
  });

  it("never adds two short jobs together to reach 12 months", () => {
    const score = scoreCandidate(
      facts([job("Jan 2025 – Aug 2025", ["materials_invoicing"]), job("Sep 2025 – Apr 2026", ["materials_invoicing"])]),
    );
    expect(score.criteria.materialsInvoicing.rating).toBe("No");
  });

  it("does not stack two qualifying jobs past the maximum", () => {
    const score = scoreCandidate(
      facts([job("Jan 2020 – Jan 2022", ["materials_invoicing"]), job("Feb 2022 – Present", ["materials_invoicing"])]),
    );
    expect(score.criteria.materialsInvoicing.points).toBe(65);
  });

  it("uses the strongest eligible rating across jobs", () => {
    const score = scoreCandidate(
      facts([job("Jan 2026 – Jun 2026", ["materials_invoicing"]), job("Jan 2020 – Jan 2022", ["customer_invoicing_unclear"])]),
    );
    expect(score.criteria.materialsInvoicing).toMatchObject({ rating: "Maybe", points: 32.5 });
  });

  it("limits a rating to Maybe when year-only dates leave 12 months unproven", () => {
    const score = scoreCandidate(facts([job("2019 - 2020", ["payroll_processing"])]));
    expect(score.criteria.payroll).toMatchObject({ rating: "Maybe", points: 12.5 });
    expect(score.criteria.payroll.missingFact).toMatch(/12 months is not established/);
  });

  it("limits a rating to Maybe when the dates were not found in the resume", () => {
    const score = scoreCandidate(facts([job("Jan 2020 – Present", ["payroll_processing"], false)]));
    expect(score.criteria.payroll.rating).toBe("Maybe");
  });
});

describe("accounting degree gate", () => {
  it("is Met for a bachelor's with an Accounting major", () => {
    expect(scoreCandidate(facts([], [degree({})])).gates.accountingDegree.status).toBe("Met");
  });
  it("is a Documented mismatch for a degree in another field", () => {
    expect(scoreCandidate(facts([], [degree({ accounting: "other_field" })])).gates.accountingDegree.status).toBe("Documented mismatch");
  });
  it("is Unverified with no degree information", () => {
    expect(scoreCandidate(facts([])).gates.accountingDegree.status).toBe("Unverified");
  });
  it("is Unverified when the Accounting degree is still in progress", () => {
    expect(scoreCandidate(facts([], [degree({ inProgress: true })])).gates.accountingDegree.status).toBe("Unverified");
  });
  it("is Unverified for an associate degree in Accounting", () => {
    expect(scoreCandidate(facts([], [degree({ level: "associate" })])).gates.accountingDegree.status).toBe("Unverified");
  });
  it("is Met when a Finance degree sits beside an Accounting bachelor's", () => {
    const score = scoreCandidate(facts([], [degree({ accounting: "other_field", level: "master" }), degree({})]));
    expect(score.gates.accountingDegree.status).toBe("Met");
  });
});

describe("advanced Excel gate", () => {
  it("is Met for PivotTables together with lookups", () => {
    expect(scoreCandidate(facts([], [], [excel({ techniques: ["pivot_tables", "advanced_lookup"] })])).gates.advancedExcel.status).toBe("Met");
  });
  it("is Met for Power Query alone", () => {
    expect(scoreCandidate(facts([], [], [excel({ techniques: ["power_query"] })])).gates.advancedExcel.status).toBe("Met");
  });
  it("is Met for a described workflow", () => {
    expect(scoreCandidate(facts([], [], [excel({ describesWorkflow: true })])).gates.advancedExcel.status).toBe("Met");
  });
  it("stays Unverified for a generic mention", () => {
    expect(scoreCandidate(facts([], [], [excel({})])).gates.advancedExcel.status).toBe("Unverified");
  });
  it("stays Unverified for one technique on its own", () => {
    expect(scoreCandidate(facts([], [], [excel({ techniques: ["pivot_tables"] })])).gates.advancedExcel.status).toBe("Unverified");
  });
  it("is a Documented mismatch when the resume says Excel is not used", () => {
    expect(scoreCandidate(facts([], [], [excel({ statesNoExcel: true })])).gates.advancedExcel.status).toBe("Documented mismatch");
  });
  it("gates never change the points", () => {
    const withGates = scoreCandidate(facts([job("Jan 2020 – Present", ["payroll_processing"])], [degree({})], [excel({ techniques: ["power_query"] })]));
    const without = scoreCandidate(facts([job("Jan 2020 – Present", ["payroll_processing"])]));
    expect(withGates.total).toBe(without.total);
    expect(withGates.meetsBothGates).toBe(true);
    expect(without.meetsBothGates).toBe(false);
  });
});
