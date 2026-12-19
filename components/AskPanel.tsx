"use client";

import { useState } from "react";
import type { BatchAnswer, BatchResult, SingleAnswer } from "@/lib/qa/ask";
import type { Claim } from "@/lib/qa/claims";
import { Cited, LabelBadge } from "./badges";
import type { ReviewState } from "./types";

type Answer = SingleAnswer | BatchAnswer;
const WHOLE_BATCH = "";

const EXAMPLES = [
  { scope: "one", text: "What did this candidate do in their current or most recent job, and when?" },
  { scope: "batch", text: "Who has at least 12 months issuing customer invoices for physical products?" },
  { scope: "batch", text: "Who names Power Query or PivotTables in their resume?" },
] as const;

function ClaimList({ claims }: { claims: Claim[] }) {
  return (
    <ul className="space-y-3">
      {claims.map((claim, position) => (
        <li key={position} className="text-sm">
          <LabelBadge label={claim.label} /> <span>{claim.statement}</span>
          {claim.citation && <Cited {...claim.citation} />}
          {claim.note && <p className="mt-1 pl-3 text-xs text-amber-800">{claim.note}</p>}
        </li>
      ))}
    </ul>
  );
}

function SingleView({ answer }: { answer: SingleAnswer }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Reviewed 1 resume: {answer.fileName}</p>
      <ClaimList claims={answer.claims} />
      {answer.calculatedTenure.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">Calculated tenure (by code, evaluation date December 16, 2026)</summary>
          <ul className="mt-1 space-y-0.5 text-slate-600">
            {answer.calculatedTenure.map((line) => <li key={line}>{line.replace(/^- /, "")}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

function ResultGroup({ title, results }: { title: string; results: BatchResult[] }) {
  if (results.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold">{title} ({results.length})</h4>
      <ul className="mt-2 space-y-3">
        {results.map((result) => (
          <li key={result.fileName} className="rounded-md border border-slate-200 p-3">
            <p className="mb-2 text-sm font-medium">{result.fileName}</p>
            <ClaimList claims={result.claims} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function BatchView({ answer }: { answer: BatchAnswer }) {
  const of = (verdict: BatchResult["verdict"]) => answer.results.filter((result) => result.verdict === verdict);
  const noMatch = of("no_match");
  return (
    <div className="space-y-4">
      <p className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium">
        Reviewed {answer.reviewed} of {answer.inBatch} resumes in the batch. {answer.notAssessed.length} could not be assessed.
      </p>
      {answer.notAssessed.length > 0 && (
        <ul className="text-sm text-slate-700">
          {answer.notAssessed.map((item) => <li key={item.fileName}><span className="font-medium">{item.fileName}:</span> {item.reason}</li>)}
        </ul>
      )}
      <ResultGroup title="Documented match" results={of("match")} />
      <ResultGroup title="Uncertain: a needed fact is missing" results={of("uncertain")} />
      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-slate-700">Not found in {noMatch.length} reviewed resumes</summary>
        <p className="mt-1 text-slate-600">{noMatch.map((result) => result.fileName).join(", ")}</p>
      </details>
    </div>
  );
}

export function AskPanel({ state }: { state: ReviewState }) {
  const [scope, setScope] = useState(WHOLE_BATCH);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    setIsAsking(true);
    setError(null);
    setAnswer(null);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, resumeId: scope === WHOLE_BATCH ? null : scope }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "The question could not be answered.");
      setAnswer(body);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The question could not be answered.");
    } finally {
      setIsAsking(false);
    }
  }

  const candidates = [...state.ranking].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold">Ask about the resumes</h2>
      <p className="mt-1 text-sm text-slate-600">Every claim is labelled and cites the resume file and section. Quotes are checked against the resume before they are shown.</p>

      <form onSubmit={ask} className="mt-4 space-y-3">
        <label className="block text-sm font-medium">
          Ask about
          <select value={scope} onChange={(event) => setScope(event.target.value)} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
            <option value={WHOLE_BATCH}>The whole batch (every readable resume)</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>{candidate.name} — {candidate.fileName}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Question
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={2} maxLength={500} required className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal" placeholder="Type a question about one candidate or the whole batch" />
        </label>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button key={example.text} type="button" onClick={() => setQuestion(example.text)} className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-50">
              {example.scope === "one" ? "One candidate: " : "Batch: "}{example.text}
            </button>
          ))}
        </div>
        <button type="submit" disabled={isAsking || question.trim().length < 3} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50">
          {isAsking ? (scope === WHOLE_BATCH ? "Checking every resume…" : "Reading the resume…") : "Ask"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-rose-700" role="alert">{error}</p>}
      {answer && <div className="mt-5 border-t border-slate-200 pt-4">{answer.kind === "single" ? <SingleView answer={answer} /> : <BatchView answer={answer} />}</div>}
    </section>
  );
}
