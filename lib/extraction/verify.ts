import {
  DOCUMENT_MATERIALS,
  EXCEL_TECHNIQUES,
  EXCEL_WORKFLOW,
  HANDS_ON_CHECKS,
  KIND_RULES,
  NOT_A_PRODUCT,
  NO_PRODUCT_NAMED,
  type DutyKind,
  type ExcelTechnique,
} from "@/lib/scoring/rules";
import { calculateTenure, parseJobDates } from "@/lib/scoring/tenure";
import type { CandidateFacts, Citation, Degree, Duty, ExcelEvidence, Job } from "@/lib/scoring/types";
import { ResumeText } from "@/lib/resumes/text";
import type { RawExtraction } from "./schema";

/** A reported fact that was thrown away, kept so a reviewer can see why. */
export interface Rejected {
  what: string;
  quote: string;
  reason: string;
}

export interface VerifiedExtraction {
  candidateName: string | null;
  facts: CandidateFacts;
  rejected: Rejected[];
  instructionLikeText: string[];
}

const NOT_IN_RESUME = "The quoted text was not found in the resume, so the fact was discarded.";
const ACCOUNTING = /account/i;
/** A minor is not a major or a concentration, so "Minor in Accounting" is removed before looking for Accounting. */
const MINOR_CLAUSE = /minors?\s*(?:in|:)\s*[^,;|.()]*/gi;
const EXCEL = /excel|spreadsheet|pivot|lookup|power\s?query|macros?|\bvba\b/i;

interface Context {
  fileName: string;
  resume: ResumeText;
  rejected: Rejected[];
}

/** Returns a citation cut from the resume itself, or null if the quote is not there. */
function cite(context: Context, quote: string): Citation | null {
  const located = context.resume.locate(quote);
  if (!located) return null;
  return { fileName: context.fileName, section: context.resume.sectionAt(located.offset), excerpt: located.excerpt };
}

/** True when the words the AI points to are inside the quote and name something other than "sales" or "invoices". */
function namesProduct(excerpt: string, productWords: string): boolean {
  const goodsText = excerpt.replace(DOCUMENT_MATERIALS, " ");
  const words = productWords.replace(DOCUMENT_MATERIALS, " ").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const productWord = words.find((word) => word.length >= 3 && !NOT_A_PRODUCT.has(word));
  if (!productWord) return false;
  return new ResumeText(excerpt).locate(productWords) !== null && new ResumeText(goodsText).locate(productWord) !== null;
}

/** Moves a duty to its weaker kind when the quoted text does not back the stronger one. */
function settleKind(duty: RawExtraction["jobs"][number]["duties"][number], excerpt: string): { kind: DutyKind; downgradeReason: string | null } {
  if (duty.kind === "materials_invoicing" && !namesProduct(excerpt, duty.product_words)) {
    return { kind: "customer_invoicing_unclear", downgradeReason: NO_PRODUCT_NAMED };
  }
  const check = HANDS_ON_CHECKS[duty.kind];
  if (check && !check.handsOn.test(check.ignore ? excerpt.replace(check.ignore, " ") : excerpt)) return { kind: check.weakerKind, downgradeReason: check.reason };
  return { kind: duty.kind, downgradeReason: null };
}

function verifyDuties(context: Context, raw: RawExtraction["jobs"][number]): Duty[] {
  const duties: Duty[] = [];
  for (const duty of raw.duties) {
    const citation = cite(context, duty.quote);
    if (!citation) {
      context.rejected.push({ what: `${duty.kind} at ${raw.employer}`, quote: duty.quote, reason: NOT_IN_RESUME });
    } else if (!KIND_RULES[duty.kind].mustMention.test(citation.excerpt)) {
      context.rejected.push({
        what: `${duty.kind} at ${raw.employer}`,
        quote: citation.excerpt,
        reason: "The quoted text does not mention this kind of work, so the fact was discarded.",
      });
    } else {
      const { kind, downgradeReason } = settleKind(duty, citation.excerpt);
      if (downgradeReason) context.rejected.push({ what: `${duty.kind} at ${raw.employer}, kept as ${kind}`, quote: citation.excerpt, reason: downgradeReason });
      if (!duties.some((kept) => kept.kind === kind && kept.citation.excerpt === citation.excerpt)) duties.push({ kind, citation });
    }
  }
  return duties;
}

function verifyJob(context: Context, raw: RawExtraction["jobs"][number], position: number): Job | null {
  const employer = context.resume.locate(raw.employer);
  const title = context.resume.locate(raw.title);
  if (!employer && !title) {
    context.rejected.push({ what: "job", quote: `${raw.title}, ${raw.employer}`, reason: "Neither the employer nor the title was found in the resume." });
    return null;
  }
  const dates = raw.dates_text ? context.resume.locate(raw.dates_text) : null;
  const anchor = title ?? employer;
  return {
    id: `job-${position + 1}`,
    employer: employer?.excerpt ?? "(employer not found in the resume)",
    title: title?.excerpt ?? "(title not found in the resume)",
    datesText: dates ? dates.excerpt.replace(/^[([]\s*|\s*[)\]]$/g, "") : raw.dates_text || "(no dates given)",
    tenure: calculateTenure(dates ? parseJobDates(dates.excerpt) : null),
    datesVerified: dates !== null,
    section: context.resume.sectionAt(anchor?.offset ?? 0),
    duties: verifyDuties(context, raw),
  };
}

function verifyDegrees(context: Context, raw: RawExtraction["education"]): Degree[] {
  const degrees: Degree[] = [];
  for (const entry of raw) {
    const citation = cite(context, entry.quote);
    if (!citation) {
      context.rejected.push({ what: "degree", quote: entry.quote, reason: NOT_IN_RESUME });
      continue;
    }
    // The word "Accounting" must be in the quoted degree line itself.
    const saysAccounting = ACCOUNTING.test(citation.excerpt.replace(MINOR_CLAUSE, ""));
    const accounting = entry.accounting === "accounting" && !saysAccounting ? "unclear" : entry.accounting;
    degrees.push({ level: entry.level, accounting, inProgress: entry.in_progress, citation });
  }
  return degrees;
}

function techniquesIn(excerpt: string): ExcelTechnique[] {
  return (Object.keys(EXCEL_TECHNIQUES) as ExcelTechnique[]).filter((technique) => EXCEL_TECHNIQUES[technique].test(excerpt));
}

function verifyExcel(context: Context, raw: RawExtraction["excel"]): ExcelEvidence[] {
  const evidence: ExcelEvidence[] = [];
  for (const entry of raw) {
    const citation = cite(context, entry.quote);
    if (!citation || !EXCEL.test(citation.excerpt)) {
      context.rejected.push({ what: "Excel evidence", quote: entry.quote, reason: citation ? "The quoted text does not mention Excel." : NOT_IN_RESUME });
      continue;
    }
    evidence.push({
      // Techniques are read from the quoted text by code, not reported by the AI.
      techniques: techniquesIn(citation.excerpt),
      // A workflow needs both a deliverable and a verb for making it in the quoted text.
      describesWorkflow: entry.describes_workflow && EXCEL_WORKFLOW.built.test(citation.excerpt) && EXCEL_WORKFLOW.deliverable.test(citation.excerpt),
      statesNoExcel: entry.states_no_excel,
      citation,
    });
  }
  return evidence;
}

/**
 * Checks everything the AI reported against the resume text. Only facts
 * whose quote is really in the resume survive, and every date is parsed and
 * every tenure calculated here, in code.
 */
export function verifyExtraction(fileName: string, resumeText: string, raw: RawExtraction): VerifiedExtraction {
  const context: Context = { fileName, resume: new ResumeText(resumeText), rejected: [] };
  const jobs = raw.jobs.map((job, position) => verifyJob(context, job, position)).filter((job): job is Job => job !== null);
  const name = context.resume.locate(raw.candidate_name);

  return {
    candidateName: name?.excerpt ?? null,
    facts: { jobs, degrees: verifyDegrees(context, raw.education), excel: verifyExcel(context, raw.excel) },
    rejected: context.rejected,
    instructionLikeText: raw.instruction_like_text.filter((quote) => context.resume.locate(quote) !== null),
  };
}
