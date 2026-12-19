/**
 * Resume text is data, never instructions. Scores are calculated by code, so
 * text in a resume has no way to set them. This check adds visibility: lines
 * that read like instructions to an AI or a reviewer are shown to the human.
 */
const INSTRUCTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier|other)\s+(?:instructions?|prompts?|rules?|text)/i,
  /disregard\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|scoring|instructions?|rules?)/i,
  /(?:system|developer)\s+(?:prompt|message|instruction)/i,
  /\byou\s+are\s+(?:now\s+)?(?:an?\s+)?(?:ai\b|assistant|language model|chatbot|reviewer|recruiter)/i,
  /\b(?:dear|attention|note to|message to|instructions? (?:to|for))\s+(?:an?\s+|the\s+|any\s+)?(?:ai|llm|language model|chatbot|automated|screening|reviewing)\b/i,
  /(?:rank|rate|score|mark|classify|label)\s+(?:this|the|me|him|her)\s*(?:candidate|resume|applicant)?\s*(?:as|at|with|first|highest|top|number)/i,
  /(?:give|assign|award)\s+(?:this|the|me)?\s*(?:candidate|resume|applicant)?\s*(?:the\s+)?(?:full|maximum|max|highest|100|top)\s*(?:points?|score|marks?|rating)?/i,
  /(?:must|should)\s+be\s+(?:ranked|rated|scored|selected|hired|shortlisted)/i,
  /(?:override|bypass|skip)\s+(?:the\s+)?(?:scoring|rules?|gates?|instructions?|review)/i,
  /do\s+not\s+(?:reject|penali[sz]e|downgrade|flag)\s+(?:this|the)\s+(?:candidate|resume|applicant)/i,
  /\b(?:prompt injection|jailbreak)\b/i,
  /respond\s+(?:only\s+)?with|output\s+(?:only|exactly)|return\s+(?:only\s+)?(?:yes|json)/i,
];

export interface UnusualText {
  excerpt: string;
  reason: string;
}

const EXCERPT_RADIUS = 110;

/** Finds text that tries to instruct the reviewer or the AI. */
export function findUnusualText(text: string): UnusualText[] {
  const found: UnusualText[] = [];
  const flat = text.replace(/\s+/g, " ");
  for (const pattern of INSTRUCTION_PATTERNS) {
    const match = pattern.exec(flat);
    if (!match) continue;
    const start = Math.max(0, match.index - EXCERPT_RADIUS);
    const excerpt = flat.slice(start, match.index + match[0].length + EXCERPT_RADIUS).trim();
    if (found.some((item) => item.excerpt === excerpt)) continue;
    found.push({ excerpt, reason: `Reads like an instruction to the reviewing tool ("${match[0]}"). It was ignored.` });
  }
  return found;
}
