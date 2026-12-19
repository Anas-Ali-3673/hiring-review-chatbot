import { ReviewApp } from "@/components/ReviewApp";
import { loadReviewState } from "@/lib/review/state";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <ReviewApp initialState={await loadReviewState()} />;
}
