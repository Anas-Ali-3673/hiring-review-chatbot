import { ResumeText } from "@/lib/resumes/text";
import type { Citation } from "@/lib/scoring/types";
import type { ClaimLabel, Verdict } from "./prompt";
import type { RawClaim } from "./schema";

export interface Claim {
  statement: string;
  label: ClaimLabel;
  /** Cut from the resume itself. Null when the resume does not support the claim. */
  citation: Citation | null;
  /** Set when the program changed the AI's label. */
  note: string | null;
}

const DOWNGRADED = "The AI labelled this Documented, but its supporting quote was not found in the resume, so it is shown as Uncertain.";

/** Attaches a real citation to each claim and downgrades any claim whose quote is not in the resume. */
export function checkClaims(fileName: string, resumeText: string, raw: RawClaim[]): Claim[] {
  const resume = new ResumeText(resumeText);
  return raw.map((claim) => {
    if (claim.label === "Not found in reviewed documents") return { statement: claim.statement, label: claim.label, citation: null, note: null };
    const located = claim.quote ? resume.locate(claim.quote) : null;
    if (!located) {
      const note = claim.label === "Documented" ? DOWNGRADED : "No supporting text was found in the resume for this claim.";
      return { statement: claim.statement, label: "Uncertain", citation: null, note };
    }
    const citation: Citation = { fileName, section: resume.sectionAt(located.offset), excerpt: located.excerpt };
    return { statement: claim.statement, label: claim.label, citation, note: null };
  });
}

/** A resume is a match only if a Documented claim survived the check and no supporting claim is Uncertain. */
export function checkVerdict(verdict: Verdict, claims: Claim[]): Verdict {
  if (verdict !== "match") return verdict;
  const isDocumented = claims.some((claim) => claim.label === "Documented");
  const hasOpenPoint = claims.some((claim) => claim.label === "Uncertain");
  return isDocumented && !hasOpenPoint ? "match" : "uncertain";
}
