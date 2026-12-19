"use client";

import { useEffect, useRef } from "react";
import { Pill } from "../badges";
import { Button, IconButton } from "../ui/Button";
import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";
import { EvidencePanel } from "./EvidencePanel";
import { GateSummary, ScoreSummary } from "./ScoreSummary";

interface Props {
  candidate: Candidate;
  onClose: () => void;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onAsk: () => void;
}

function Warnings({ candidate }: { candidate: Candidate }) {
  return (
    <>
      {candidate.unusualText.length > 0 && (
        <section className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm">
          <h3 className="flex items-center gap-2 font-semibold text-rose-900"><Icon name="flag" /> Unusual text in this resume</h3>
          <p className="mt-1 text-rose-950/80">Resume text cannot change instructions, scores or ranking. This text is shown so a person can judge it.</p>
          {candidate.unusualText.map((item, position) => (
            <div key={position} className="mt-2 rounded-lg bg-white/70 px-3 py-2">
              <p className="text-slate-800">“{item.excerpt}”</p>
              <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
            </div>
          ))}
        </section>
      )}
      {candidate.samePersonAs.length > 0 && (
        <p className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">
          <Icon name="alert" className="mt-0.5 size-4 text-amber-600" />
          <span>Possibly the same person as {candidate.samePersonAs.join(", ")}. Both files are ranked.</span>
        </p>
      )}
    </>
  );
}

function Discarded({ candidate }: { candidate: Candidate }) {
  if (candidate.rejected.length === 0) return null;
  return (
    <details className="group rounded-xl border border-slate-200">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-3 text-sm font-medium text-slate-700">
        <Icon name="chevronRight" className="size-4 transition-transform group-open:rotate-90" />
        {candidate.rejected.length} AI-reported {candidate.rejected.length === 1 ? "fact was" : "facts were"} discarded or downgraded by the checks
      </summary>
      <ul className="space-y-3 border-t border-slate-200 px-3.5 py-3 text-sm">
        {candidate.rejected.map((item, position) => (
          <li key={position}>
            <p className="font-medium text-slate-800">{item.what}</p>
            <p className="mt-0.5 text-slate-600">“{item.quote}”</p>
            <p className="mt-0.5 text-xs text-slate-500">{item.reason}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function CandidateDrawer({ candidate, onClose, onPrevious, onNext, onAsk }: Props) {
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    close.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/30" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" aria-label={`Evidence for ${candidate.name}`} className="absolute inset-y-0 right-0 flex w-full max-w-[720px] animate-drawer-in flex-col bg-white shadow-2xl">
        <header className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="brand">Rank {candidate.rank}</Pill>
              <Pill tone={candidate.meetsBothGates ? "good" : "warn"}>{candidate.meetsBothGates ? "Meets both gates" : "Gate needs review"}</Pill>
            </div>
            <h2 className="mt-2 truncate text-lg font-semibold tracking-tight">{candidate.name}</h2>
            <p className="truncate text-sm text-slate-500">{candidate.fileName}</p>
          </div>
          <div className="flex items-center gap-0.5">
            <IconButton icon="chevronLeft" label="Previous candidate" onClick={onPrevious ?? undefined} disabled={!onPrevious} />
            <IconButton icon="chevronRight" label="Next candidate" onClick={onNext ?? undefined} disabled={!onNext} />
            <span className="mx-1 h-5 w-px bg-slate-200" />
            <button ref={close} type="button" aria-label="Close" title="Close (Esc)" onClick={onClose} className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <Icon name="close" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <Warnings candidate={candidate} />
          <ScoreSummary score={candidate.score} />
          <GateSummary score={candidate.score} />
          <EvidencePanel candidate={candidate} />
          <Discarded candidate={candidate} />
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <p className="hidden text-xs text-slate-500 sm:block">Every excerpt is cut from the resume itself.</p>
          <Button variant="primary" icon="message" onClick={onAsk} className="ml-auto">Ask about this candidate</Button>
        </footer>
      </aside>
    </div>
  );
}
