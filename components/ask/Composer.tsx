"use client";

import { useState } from "react";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";

export const WHOLE_BATCH = "";
const MAX_LENGTH = 500;
const MIN_LENGTH = 3;

const EXAMPLES = [
  { scope: "one", text: "What did this candidate do in their current or most recent job, and when?" },
  { scope: "batch", text: "Who has at least 12 months issuing customer invoices for physical products?" },
  { scope: "batch", text: "Who names Power Query or PivotTables in their resume?" },
] as const;

interface Props {
  candidates: Candidate[];
  scope: string;
  isAsking: boolean;
  showExamples: boolean;
  onScopeChange: (scope: string) => void;
  onAsk: (question: string) => void;
}

export function Composer({ candidates, scope, isAsking, showExamples, onScopeChange, onAsk }: Props) {
  const [question, setQuestion] = useState("");
  const sorted = [...candidates].sort((a, b) => a.name.localeCompare(b.name));
  const canSend = !isAsking && question.trim().length >= MIN_LENGTH;

  function send() {
    if (!canSend) return;
    onAsk(question.trim());
    setQuestion("");
  }

  function applyExample(example: (typeof EXAMPLES)[number]) {
    setQuestion(example.text);
    if (example.scope === "batch") onScopeChange(WHOLE_BATCH);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    send();
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); send(); }} className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
      <div className="mx-auto max-w-3xl">
        {showExamples && (
          <div className="mb-3 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button key={example.text} type="button" onClick={() => applyExample(example)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50">
                <span className="font-semibold text-indigo-700">{example.scope === "one" ? "One candidate" : "Batch"}</span> · {example.text}
              </button>
            ))}
          </div>
        )}
        <div className="rounded-xl border border-slate-300 bg-white shadow-xs focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
          <label htmlFor="ask-question" className="sr-only">Question</label>
          <textarea
            id="ask-question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={MAX_LENGTH}
            placeholder="Ask a question. Press Enter to send, Shift+Enter for a new line"
            className="block w-full resize-none rounded-t-xl border-0 bg-transparent px-3.5 pt-3 text-sm placeholder:text-slate-400 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2 px-2.5 pb-2.5 pt-1">
            <label htmlFor="ask-scope" className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-slate-500">
              <Icon name={scope === WHOLE_BATCH ? "layers" : "file"} className="size-3.5" />
              <span className="shrink-0">Ask about</span>
              <select id="ask-scope" value={scope} onChange={(event) => onScopeChange(event.target.value)} className="h-8 min-w-0 max-w-[340px] flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-2 text-[13px] font-medium text-slate-800">
                <option value={WHOLE_BATCH}>The whole batch (every readable resume)</option>
                {sorted.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>{candidate.name} — {candidate.fileName}</option>
                ))}
              </select>
            </label>
            <span className="hidden text-xs tabular-nums text-slate-400 sm:inline">{question.length}/{MAX_LENGTH}</span>
            <Button type="submit" variant="primary" icon="send" disabled={!canSend}>
              {isAsking ? "Working…" : "Ask"}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">The assistant quotes resumes. It never scores, ranks or recommends candidates.</p>
      </div>
    </form>
  );
}
