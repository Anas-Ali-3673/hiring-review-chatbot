import type { Candidate } from "../types";

export const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "gates", label: "Meets both gates", test: (row: Candidate) => row.meetsBothGates },
  { id: "review", label: "Gate needs review", test: (row: Candidate) => !row.meetsBothGates },
  { id: "flagged", label: "Flagged", test: (row: Candidate) => row.unusualText.length > 0 || row.samePersonAs.length > 0 },
] as const;
export type FilterId = (typeof FILTERS)[number]["id"];

export function applyFilters(ranking: Candidate[], filterId: FilterId, search: string): Candidate[] {
  const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0];
  const needle = search.trim().toLowerCase();
  return ranking.filter((row) => filter.test(row) && (needle === "" || row.name.toLowerCase().includes(needle) || row.fileName.toLowerCase().includes(needle)));
}
