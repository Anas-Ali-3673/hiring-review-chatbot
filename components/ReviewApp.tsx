"use client";

import { useCallback, useState } from "react";
import { AppHeader } from "./AppHeader";
import { AskPanel } from "./ask/AskPanel";
import { EmptyState } from "./EmptyState";
import { NotAssessedList } from "./NotAssessedList";
import { Overview } from "./Overview";
import { ProgressBanner } from "./ProgressBanner";
import { RankingView } from "./ranking/RankingView";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { Icon } from "./ui/Icon";
import { Tabs, type TabItem } from "./ui/Tabs";
import { useBatchActions } from "./useBatchActions";
import type { ReviewState } from "./types";

type TabId = "ranking" | "ask" | "files";

function RankingPlaceholder() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name="clock" className="size-5" />
      </span>
      <p className="mt-3 text-sm font-semibold">No resume is scored yet</p>
      <p className="mt-1 text-sm text-slate-500">Candidates appear here as soon as their resumes are analysed.</p>
    </div>
  );
}

export function ReviewApp({ initialState }: { initialState: ReviewState }) {
  const [state, setState] = useState<ReviewState>(initialState);
  const [tab, setTab] = useState<TabId>("ranking");
  const [askScope, setAskScope] = useState("");
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (!response.ok) return null;
    const next: ReviewState = await response.json();
    setState(next);
    return next;
  }, []);
  const batch = useBatchActions(state, refresh);

  const notAssessed = state.notAssessed.filter((item) => item.kind !== "waiting for analysis");
  const hasResumes = state.counts.uploaded > 0;
  const tabs: TabItem<TabId>[] = [
    { id: "ranking", label: "Ranking", icon: "list", count: state.ranking.length },
    { id: "ask", label: "Ask", icon: "message" },
    { id: "files", label: "Not assessed", icon: "alert", count: notAssessed.length },
  ];

  function askAbout(candidateId: string) {
    setAskScope(candidateId);
    setTab("ask");
  }

  async function confirmClear() {
    setIsConfirmingClear(false);
    await batch.clear();
    setTab("ranking");
    setAskScope("");
  }

  return (
    <div className="min-h-screen">
      <AppHeader hasResumes={hasResumes} isBusy={batch.isBusy} onFiles={(files) => void batch.upload(files)} onClear={() => setIsConfirmingClear(true)} />
      <main className="mx-auto max-w-[1360px] space-y-5 px-4 pb-16 pt-6 sm:px-6">
        {batch.error && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <Icon name="alert" />
            <span className="flex-1">{batch.error}</span>
            <button type="button" onClick={batch.dismissError} className="font-medium underline-offset-2 hover:underline">Dismiss</button>
          </div>
        )}
        {batch.progress && <ProgressBanner progress={batch.progress} />}

        {!hasResumes && <EmptyState isBusy={batch.isBusy} onFiles={(files) => void batch.upload(files)} />}
        {hasResumes && (
          <>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Review workspace</h1>
              <p className="mt-0.5 text-sm text-slate-600">The AI extracts quoted facts. Code applies the scoring rules. People make every hiring decision.</p>
            </div>
            <Overview state={state} isBusy={batch.isBusy} onAnalyse={() => void batch.analyseRemaining()} />
            <Tabs items={tabs} active={tab} onChange={setTab} />
            <div id="panel-ranking" role="tabpanel" aria-labelledby="tab-ranking" hidden={tab !== "ranking"}>
              {state.ranking.length > 0 ? <RankingView ranking={state.ranking} onAsk={askAbout} /> : <RankingPlaceholder />}
            </div>
            <div id="panel-ask" role="tabpanel" aria-labelledby="tab-ask" hidden={tab !== "ask"}>
              {state.ranking.length > 0 ? <AskPanel state={state} scope={askScope} onScopeChange={setAskScope} /> : <RankingPlaceholder />}
            </div>
            <div id="panel-files" role="tabpanel" aria-labelledby="tab-files" hidden={tab !== "files"}>
              <NotAssessedList items={notAssessed} />
            </div>
          </>
        )}
      </main>
      {isConfirmingClear && (
        <ConfirmDialog
          title="Clear this batch?"
          message={`This removes all ${state.counts.uploaded} resumes and their results from this workspace. It cannot be undone.`}
          confirmLabel="Clear batch"
          onConfirm={() => void confirmClear()}
          onCancel={() => setIsConfirmingClear(false)}
        />
      )}
    </div>
  );
}
