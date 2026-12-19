"use client";

import { useCallback, useState } from "react";
import { AskPanel } from "./AskPanel";
import { NotAssessedList } from "./NotAssessedList";
import { RankingTable } from "./RankingTable";
import { UploadPanel } from "./UploadPanel";
import type { ReviewState } from "./types";

export function ReviewApp({ initialState }: { initialState: ReviewState }) {
  const [state, setState] = useState<ReviewState>(initialState);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (!response.ok) return null;
    const next: ReviewState = await response.json();
    setState(next);
    return next;
  }, []);

  return (
    <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-6">
      <header>
        <h1 className="text-xl font-semibold">Hiring Review Chatbot</h1>
        <p className="text-sm text-slate-600">
          Excel &amp; Cost Accountant role. The AI extracts quoted facts; code applies the Scoring Rules. Evaluation date: December 16, 2026. All hiring decisions are made by people.
        </p>
      </header>
      <UploadPanel state={state} onChange={refresh} />
      <NotAssessedList items={state.notAssessed.filter((item) => item.kind !== "waiting for analysis")} />
      {state.ranking.length > 0 && <AskPanel state={state} />}
      <RankingTable ranking={state.ranking} />
    </main>
  );
}
