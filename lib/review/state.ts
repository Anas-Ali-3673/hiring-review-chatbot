import "server-only";
import { listRecords } from "@/lib/resumes/store";
import { buildReview, type Review } from "./batch";

/** The reviewer view plus the resumes that still need AI analysis. */
export type ReviewState = Review & { waitingIds: string[] };

export async function loadReviewState(): Promise<ReviewState> {
  const review = buildReview(await listRecords());
  const waitingIds = review.notAssessed
    .filter((item) => item.kind === "waiting for analysis" || item.kind === "analysis failed")
    .map((item) => item.id);
  return { ...review, waitingIds };
}
