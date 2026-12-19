import { CRITERIA, CRITERION_KEYS, KIND_RULES, RATING_FACTOR, type CriterionKey, type Rating } from "./rules";
import { advancedExcelGate, accountingDegreeGate } from "./gates";
import type { CandidateFacts, CriterionEvidence, CriterionResult, EvidenceOutcome, Job, Score } from "./types";

const STRENGTH: Record<Rating, number> = { No: 0, Maybe: 1, Yes: 2 };

function tenureLimit(job: Job): { cap: Rating; outcome: EvidenceOutcome; missingFact: string | null } {
  if (!job.datesVerified) {
    return {
      cap: "Maybe",
      outcome: "limited to Maybe: tenure not confirmed",
      missingFact: "the job's dates could not be confirmed in the resume text, so 12 months of tenure is not established",
    };
  }
  if (job.tenure.status === "excluded") return { cap: "No", outcome: "excluded by tenure", missingFact: null };
  if (job.tenure.status === "uncertain") {
    return {
      cap: "Maybe",
      outcome: "limited to Maybe: tenure not confirmed",
      missingFact: `tenure of at least 12 months is not established (${job.tenure.explanation})`,
    };
  }
  return { cap: "Yes", outcome: "counted", missingFact: null };
}

function weaker(a: Rating, b: Rating): Rating {
  return STRENGTH[a] <= STRENGTH[b] ? a : b;
}

interface Rated extends CriterionEvidence {
  missingFact: string | null;
}

/** Rates one duty inside one job. Jobs are never added together. */
function rateDuty(job: Job, dutyIndex: number): Rated {
  const duty = job.duties[dutyIndex];
  const rule = KIND_RULES[duty.kind];
  const limit = tenureLimit(job);
  const rating = weaker(rule.rating, limit.cap);

  let outcome: EvidenceOutcome = limit.outcome;
  if (rule.rating === "No") outcome = "does not qualify";
  else if (limit.cap === "Yes") outcome = "counted";

  const limitedByTenure = STRENGTH[limit.cap] < STRENGTH[rule.rating];
  const missingFact = rating !== "Maybe" ? null : limitedByTenure ? limit.missingFact : (rule.missingFact ?? null);

  return {
    jobId: job.id,
    jobLabel: `${job.title}, ${job.employer}`,
    datesText: job.datesText,
    kind: duty.kind,
    rating,
    outcome,
    citation: duty.citation,
    tenure: job.tenure.explanation,
    missingFact,
  };
}

/** The strongest eligible rating found in any single job. Extra jobs do not stack. */
function rateCriterion(criterion: CriterionKey, jobs: Job[]): CriterionResult {
  const rated: Rated[] = [];
  for (const job of jobs) {
    job.duties.forEach((duty, dutyIndex) => {
      if (KIND_RULES[duty.kind].criterion === criterion) rated.push(rateDuty(job, dutyIndex));
    });
  }
  const best = rated.reduce<Rated | null>((top, item) => (!top || STRENGTH[item.rating] > STRENGTH[top.rating] ? item : top), null);
  const rating: Rating = best?.rating ?? "No";

  return {
    criterion,
    rating,
    points: CRITERIA[criterion].maxPoints * RATING_FACTOR[rating],
    missingFact: rating === "Maybe" ? (best?.missingFact ?? null) : null,
    evidence: rated.map((item) => ({
      jobId: item.jobId,
      jobLabel: item.jobLabel,
      datesText: item.datesText,
      kind: item.kind,
      rating: item.rating,
      outcome: item.outcome,
      citation: item.citation,
      tenure: item.tenure,
    })),
  };
}

/**
 * Applies the Scoring Rules to the facts extracted from one resume.
 * This function is the only place points are calculated, and it never
 * sees the candidate's name or any other personal detail.
 */
export function scoreCandidate(facts: CandidateFacts): Score {
  const criteria = Object.fromEntries(
    CRITERION_KEYS.map((key) => [key, rateCriterion(key, facts.jobs)]),
  ) as Record<CriterionKey, CriterionResult>;

  const arScore = criteria.materialsInvoicing.points + criteria.arFollowThrough.points;
  const total = arScore + criteria.payroll.points;
  const gates = {
    accountingDegree: accountingDegreeGate(facts.degrees),
    advancedExcel: advancedExcelGate(facts.excel),
  };

  return {
    criteria,
    arScore,
    total,
    gates,
    meetsBothGates: gates.accountingDegree.status === "Met" && gates.advancedExcel.status === "Met",
  };
}
