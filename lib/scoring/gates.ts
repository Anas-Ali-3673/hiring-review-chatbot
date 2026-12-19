import { EXCEL_SUFFICIENT_ALONE, EXCEL_TECHNIQUES_NEEDED, type ExcelTechnique } from "./rules";
import type { Degree, ExcelEvidence, GateResult } from "./types";

/**
 * Met: a completed bachelor's degree with an explicit Accounting major or
 * concentration. Documented mismatch: degrees are documented and none is in
 * Accounting. Everything else is Unverified, which asks for human review.
 */
export function accountingDegreeGate(listed: Degree[]): GateResult {
  // A high school diploma or a certificate is not a degree, so it cannot be a mismatch.
  const degrees = listed.filter((degree) => degree.level !== "other");
  const accounting = degrees.filter((degree) => degree.accounting === "accounting");
  const completedBachelor = accounting.find((degree) => degree.level === "bachelor" && !degree.inProgress);
  if (completedBachelor) {
    return { status: "Met", reason: "Bachelor's degree with an Accounting major or concentration.", citations: [completedBachelor.citation] };
  }
  if (degrees.length === 0) {
    return { status: "Unverified", reason: "No degree information was found in the resume.", citations: [] };
  }
  if (accounting.length > 0) {
    const inProgress = accounting.some((degree) => degree.level === "bachelor" && degree.inProgress);
    const reason = inProgress
      ? "An Accounting bachelor's degree is listed as in progress or expected, not completed."
      : "Accounting study is listed, but not clearly as a bachelor's degree.";
    return { status: "Unverified", reason, citations: accounting.map((degree) => degree.citation) };
  }
  if (degrees.some((degree) => degree.accounting === "unclear")) {
    return {
      status: "Unverified",
      reason: "A degree is listed, but its major or concentration is not clear.",
      citations: degrees.map((degree) => degree.citation),
    };
  }
  return {
    status: "Documented mismatch",
    reason: "The documented degree is in another field, with no Accounting major or concentration.",
    citations: degrees.map((degree) => degree.citation),
  };
}

/**
 * Met: concrete techniques (for example PivotTables together with advanced
 * lookups), Power Query, or a described Excel workflow. A generic mention of
 * Excel stays Unverified. Documented mismatch: the resume says the candidate
 * does not use Excel.
 */
export function advancedExcelGate(evidence: ExcelEvidence[]): GateResult {
  const refusal = evidence.find((item) => item.statesNoExcel);
  if (refusal) {
    return { status: "Documented mismatch", reason: "The resume states the candidate does not use Excel.", citations: [refusal.citation] };
  }
  const techniques = new Set<ExcelTechnique>(evidence.flatMap((item) => item.techniques));
  const supporting = evidence.filter((item) => item.techniques.length > 0 || item.describesWorkflow);
  const sufficientAlone = EXCEL_SUFFICIENT_ALONE.some((technique) => techniques.has(technique));

  if (sufficientAlone || techniques.size >= EXCEL_TECHNIQUES_NEEDED) {
    return {
      status: "Met",
      reason: `Concrete Excel techniques are named: ${[...techniques].join(", ").replaceAll("_", " ")}.`,
      citations: supporting.map((item) => item.citation),
    };
  }
  if (evidence.some((item) => item.describesWorkflow)) {
    return { status: "Met", reason: "The resume describes a concrete Excel workflow.", citations: supporting.map((item) => item.citation) };
  }
  if (techniques.size === 1) {
    return {
      status: "Unverified",
      reason: `Only one Excel technique is named (${[...techniques][0].replaceAll("_", " ")}); the rules ask for techniques used together, Power Query, or a described workflow.`,
      citations: supporting.map((item) => item.citation),
    };
  }
  const reason = evidence.length > 0 ? "Only a generic mention of Excel was found." : "Excel is not mentioned in the resume.";
  return { status: "Unverified", reason, citations: evidence.map((item) => item.citation) };
}
