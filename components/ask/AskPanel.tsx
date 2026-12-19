"use client";

import { useEffect, useRef, useState } from "react";
import type { BatchAnswer, SingleAnswer } from "@/lib/qa/ask";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import type { ReviewState } from "../types";
import { BatchView, SingleView } from "./AnswerViews";
import { Composer, WHOLE_BATCH } from "./Composer";

type Answer = SingleAnswer | BatchAnswer;
type Result = { status: "loading" } | { status: "done"; answer: Answer } | { status: "error"; message: string };

interface Exchange {
  id: number;
  question: string;
  scopeLabel: string;
  isBatch: boolean;
  result: Result;
}

const FAILED = "The question could not be answered.";

async function fetchAnswer(question: string, resumeId: string | null): Promise<Result> {
  try {
    const response = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, resumeId }) });
    const body = await response.json();
    if (!response.ok) return { status: "error", message: body.error ?? FAILED };
    return { status: "done", answer: body };
  } catch (cause) {
    return { status: "error", message: cause instanceof Error ? cause.message : FAILED };
  }
}

function Loading({ isBatch }: { isBatch: boolean }) {
  return (
    <div role="status" className="space-y-3">
      <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <span className="size-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" aria-hidden="true" />
        {isBatch ? "Checking every readable resume…" : "Reading the resume…"}
      </p>
      {isBatch && <p className="text-xs text-slate-500">A large batch takes about a minute. Each quote is checked against its resume before it is shown.</p>}
      <div className="space-y-2" aria-hidden="true">
        <div className="h-3 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

function ExchangeView({ exchange, names }: { exchange: Exchange; names: Map<string, string> }) {
  const { result } = exchange;
  return (
    <li className="animate-rise-in space-y-3">
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-white">
        <p className="text-[11px] font-medium uppercase tracking-wide text-indigo-200">{exchange.scopeLabel}</p>
        <p className="text-sm leading-relaxed">{exchange.question}</p>
      </div>
      <div className="rounded-2xl rounded-tl-md border border-slate-200 bg-white p-4 shadow-xs">
        {result.status === "loading" && <Loading isBatch={exchange.isBatch} />}
        {result.status === "error" && (
          <p role="alert" className="flex gap-2 text-sm text-rose-700"><Icon name="alert" className="mt-0.5" /> {result.message}</p>
        )}
        {result.status === "done" && (result.answer.kind === "single" ? <SingleView answer={result.answer} /> : <BatchView answer={result.answer} names={names} />)}
      </div>
    </li>
  );
}

function Intro() {
  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <Icon name="message" className="size-5" />
      </span>
      <h2 className="mt-3 text-base font-semibold">Ask about one candidate or the whole batch</h2>
      <p className="mt-1 text-sm text-slate-600">
        Every claim is labelled Documented, Uncertain or Not found, and cites the resume file and section. Quotes are checked against the resume before they are shown.
      </p>
    </div>
  );
}

interface Props {
  state: ReviewState;
  scope: string;
  onScopeChange: (scope: string) => void;
}

export function AskPanel({ state, scope, onScopeChange }: Props) {
  const [thread, setThread] = useState<Exchange[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const isAsking = thread.some((exchange) => exchange.result.status === "loading");
  const names = new Map(state.ranking.map((row) => [row.fileName, row.name]));

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [thread.length]);

  async function ask(question: string) {
    const isBatch = scope === WHOLE_BATCH;
    const candidate = state.ranking.find((row) => row.id === scope);
    const id = Date.now();
    setThread((current) => [...current, { id, question, isBatch, scopeLabel: isBatch ? "Whole batch" : candidate?.name ?? "One candidate", result: { status: "loading" } }]);
    const result = await fetchAnswer(question, isBatch ? null : scope);
    setThread((current) => current.map((exchange) => (exchange.id === id ? { ...exchange, result } : exchange)));
  }

  return (
    <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 shadow-xs">
      {thread.length > 0 && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
          <p className="text-sm font-medium text-slate-700">{thread.length} {thread.length === 1 ? "question" : "questions"} in this session</p>
          <Button variant="ghost" size="sm" disabled={isAsking} onClick={() => setThread([])}>Clear conversation</Button>
        </div>
      )}
      <div className="px-4 py-5 sm:px-6">
        {thread.length === 0 ? (
          <Intro />
        ) : (
          <ul className="mx-auto max-w-3xl space-y-6">
            {thread.map((exchange) => (
              <ExchangeView key={exchange.id} exchange={exchange} names={names} />
            ))}
          </ul>
        )}
        <div ref={end} />
      </div>
      <Composer candidates={state.ranking} scope={scope} isAsking={isAsking} showExamples={thread.length === 0} onScopeChange={onScopeChange} onAsk={ask} />
    </section>
  );
}
