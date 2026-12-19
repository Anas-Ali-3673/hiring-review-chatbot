const NAME_SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v", "cpa", "mba", "cma", "ea", "phd", "msc", "ms", "ma"]);

/** "Alexander Valdez III" → "Valdez"; "Jane Doe, CPA" → "Doe"; "Yijia (Harper) Hong" → "Hong". */
export function lastNameOf(fullName: string): string {
  const words = fullName
    .replace(/\(.*?\)/g, " ")
    .split(/[\s,]+/)
    .map((word) => word.replace(/\./g, ""))
    .filter((word) => word && !NAME_SUFFIXES.has(word.toLowerCase()));
  return words[words.length - 1] ?? fullName;
}

export interface Rankable {
  name: string;
  total: number;
  meetsBothGates: boolean;
}

export type Ranked<T> = T & { rank: number };

const toCents = (total: number) => Math.round(total * 100);

/**
 * Candidates who meet both gates come first. Inside each group the highest
 * total comes first. Candidates in the same group with the same total share
 * a rank and are listed by last name, and the next rank skips the tied
 * positions: 1, 2, 3, 3, 5.
 */
export function rankCandidates<T extends Rankable>(candidates: T[]): Ranked<T>[] {
  const collator = new Intl.Collator("en", { sensitivity: "base" });
  const ordered = [...candidates].sort(
    (a, b) =>
      Number(b.meetsBothGates) - Number(a.meetsBothGates) ||
      toCents(b.total) - toCents(a.total) ||
      collator.compare(lastNameOf(a.name), lastNameOf(b.name)) ||
      collator.compare(a.name, b.name),
  );

  const ranked: Ranked<T>[] = [];
  ordered.forEach((candidate, position) => {
    const previous = ranked[position - 1];
    const tied =
      previous && previous.meetsBothGates === candidate.meetsBothGates && toCents(previous.total) === toCents(candidate.total);
    ranked.push({ ...candidate, rank: tied ? previous.rank : position + 1 });
  });
  return ranked;
}
