/**
 * Finding quoted text inside a resume.
 *
 * The AI is asked to quote the resume word for word, and nothing it reports
 * is used until the quote has been found in the resume text here. Matching
 * ignores case, spacing and punctuation, because PDF text extraction often
 * breaks lines and hyphens in odd places. The excerpt shown to the reviewer
 * is then cut from the resume itself, so names, titles, dates and
 * credentials always appear exactly as written.
 */

interface Indexed {
  /** Letters and digits only, lower case. */
  compact: string;
  /** compact[i] came from original[positions[i]]. */
  positions: number[];
}

function indexText(original: string): Indexed {
  const chars: string[] = [];
  const positions: number[] = [];
  for (let i = 0; i < original.length; i += 1) {
    const folded = original[i].normalize("NFKD").toLowerCase();
    for (const ch of folded) {
      if (/[\p{L}\p{N}]/u.test(ch)) {
        chars.push(ch);
        positions.push(i);
      }
    }
  }
  return { compact: chars.join(""), positions };
}

const compactOf = (text: string) => indexText(text).compact;

export interface Located {
  /** The matching text, cut from the resume exactly as written. */
  excerpt: string;
  /** Offset of the match in the resume text. */
  offset: number;
}

const MIN_QUOTE_CHARACTERS = 3;
const OPENING_MARKS = /[($[#]/;
const CLOSING_MARKS = /[.)\]%+]/;

export class ResumeText {
  private readonly indexed: Indexed;
  private readonly headings: { offset: number; text: string }[];

  constructor(readonly original: string) {
    this.indexed = indexText(original);
    this.headings = findHeadings(original);
  }

  /** Returns where the quote sits in the resume, or null if it is not there. */
  locate(quote: string): Located | null {
    const needle = compactOf(quote);
    if (needle.length < MIN_QUOTE_CHARACTERS) return null;
    const at = this.indexed.compact.indexOf(needle);
    if (at === -1) return null;
    let start = this.indexed.positions[at];
    let end = this.indexed.positions[at + needle.length - 1] + 1;
    // Matching skips punctuation, so take back the marks that touch the match: "$" before, ".", ")" or "%" after.
    while (start > 0 && OPENING_MARKS.test(this.original[start - 1])) start -= 1;
    while (end < this.original.length && CLOSING_MARKS.test(this.original[end])) end += 1;
    return { excerpt: this.original.slice(start, end).replace(/\s+/g, " ").trim(), offset: start };
  }

  /** The heading the resume itself uses for the section holding this offset. */
  sectionAt(offset: number): string {
    let current = "Top of resume (before the first heading)";
    for (const heading of this.headings) {
      if (heading.offset > offset) break;
      current = heading.text;
    }
    return current;
  }
}

const HEADING = new RegExp(
  "^(?:professional|work|relevant|related|employment|career|additional|other|technical|core|key|areas of|summary of)?\\s*" +
    "(?:experience|work history|employment(?: history)?|history|education|skills?|summary|profile|objective|" +
    "certifications?|projects?|competenc(?:ies|e)|qualifications?|activities|leadership|volunteer\\w*|awards?|honors?|" +
    "languages?|references?|training|licenses?|publications?|interests|affiliations?|achievements?|accomplishments?|" +
    "expertise|strengths|software|tools|highlights|about me|contact)" +
    "(?:\\s*(?:&|and|/|,)\\s*[\\w ]{2,30})?\\s*:?$",
  "i",
);
/** An all-capitals line is a heading when it holds one of these words: "CAREER HISTORY INCLUDING EXPERIENCE". */
const HEADING_WORD =
  /experience|history|employment|education|skills?|summary|profile|objective|certificat|projects?|competenc|qualification|activities|leadership|volunteer|awards?|honors?|languages?|references?|training|licens|publications?|interests|affiliations?|achievements?|accomplishments?|coursework|proficienc/i;
const ALL_CAPITALS = /^[A-Z][A-Z &/,:-]+$/;
const SPACED_LETTERS = /^(?:\S ){3,}\S$/;
const MAX_HEADING_LENGTH = 48;
const MAX_HEADING_WORDS = 6;

function isHeading(line: string): boolean {
  if (line.length === 0 || line.length > MAX_HEADING_LENGTH) return false;
  // Some resumes letter-space their headings: "S K I L L S".
  const text = SPACED_LETTERS.test(line) ? line.replace(/ /g, "") : line;
  if (HEADING.test(text)) return true;
  return ALL_CAPITALS.test(text) && HEADING_WORD.test(text) && text.split(/\s+/).length <= MAX_HEADING_WORDS;
}

function findHeadings(text: string): { offset: number; text: string }[] {
  const headings: { offset: number; text: string }[] = [];
  let offset = 0;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (isHeading(trimmed)) {
      headings.push({ offset, text: trimmed.replace(/:$/, "") });
    }
    offset += line.length + 1;
  }
  return headings;
}
