import type { CriterionKey, DutyKind, ExcelTechnique, GateStatus, Rating } from "./rules";
import type { Tenure } from "./tenure";

/** Where a fact sits in a resume. Every fact shown to a reviewer carries one. */
export interface Citation {
  fileName: string;
  section: string;
  excerpt: string;
}

export interface Duty {
  kind: DutyKind;
  citation: Citation;
}

export interface Job {
  id: string;
  employer: string;
  title: string;
  /** The dates exactly as the resume wrote them. */
  datesText: string;
  /** Calculated by code from datesText, never by the AI. */
  tenure: Tenure;
  /** False when the dates could not be found in the resume text. */
  datesVerified: boolean;
  section: string;
  duties: Duty[];
}

export interface Degree {
  level: "bachelor" | "associate" | "master" | "doctorate" | "other" | "unclear";
  accounting: "accounting" | "other_field" | "unclear";
  inProgress: boolean;
  citation: Citation;
}

export interface ExcelEvidence {
  techniques: ExcelTechnique[];
  describesWorkflow: boolean;
  statesNoExcel: boolean;
  citation: Citation;
}

export interface CandidateFacts {
  jobs: Job[];
  degrees: Degree[];
  excel: ExcelEvidence[];
}

export type EvidenceOutcome = "counted" | "excluded by tenure" | "limited to Maybe: tenure not confirmed" | "does not qualify";

export interface CriterionEvidence {
  jobId: string;
  jobLabel: string;
  /** The job's dates exactly as the resume wrote them. */
  datesText: string;
  kind: DutyKind;
  rating: Rating;
  outcome: EvidenceOutcome;
  citation: Citation;
  tenure: string;
}

export interface CriterionResult {
  criterion: CriterionKey;
  rating: Rating;
  points: number;
  /** Present whenever the rating is Maybe. */
  missingFact: string | null;
  evidence: CriterionEvidence[];
}

export interface GateResult {
  status: GateStatus;
  reason: string;
  citations: Citation[];
}

export interface Score {
  criteria: Record<CriterionKey, CriterionResult>;
  arScore: number;
  total: number;
  gates: { accountingDegree: GateResult; advancedExcel: GateResult };
  meetsBothGates: boolean;
}
