import type { ReviewState } from "@/lib/review/state";

export type { ReviewState };
export type Candidate = ReviewState["ranking"][number];
