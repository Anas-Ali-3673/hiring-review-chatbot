"use client";

import { useRef, useState } from "react";
import { Button } from "./ui/Button";
import { Icon, type IconName } from "./ui/Icon";

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "file", title: "1. Read", text: "Each PDF is read first. Files that cannot be read are listed with the reason and never scored." },
  { icon: "layers", title: "2. Extract and check", text: "The AI quotes facts from the resume. Code checks every quote against the resume text." },
  { icon: "shield", title: "3. Score in code", text: "Tenure, ratings, points, gates and rank are calculated by code. The AI never sets a score." },
];

export function EmptyState({ isBusy, onFiles }: { isBusy: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setIsOver(false);
    onFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="mx-auto max-w-3xl pt-6 sm:pt-12">
      <h1 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Review a batch of resumes on evidence</h1>
      <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-600 sm:text-base">
        Every point comes from text quoted from the resume. People make every hiring decision.
      </p>

      <div
        onDragOver={(event) => { event.preventDefault(); setIsOver(true); }}
        onDragLeave={() => setIsOver(false)}
        onDrop={handleDrop}
        className={`mt-8 flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${isOver ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-white"}`}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <Icon name="upload" className="size-5" />
        </span>
        <p className="mt-4 text-base font-semibold">Drop PDF resumes here</p>
        <p className="mt-1 text-sm text-slate-500">One file or a whole folder&apos;s worth. PDF only.</p>
        <Button variant="primary" className="mt-5" disabled={isBusy} onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" tabIndex={-1} aria-label="Choose resumes" disabled={isBusy} onChange={(event) => { onFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
      </div>

      <ol className="mt-8 grid gap-3 sm:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.title} className="rounded-xl border border-slate-200 bg-white p-4">
            <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <Icon name={step.icon} />
            </span>
            <p className="mt-3 text-sm font-semibold">{step.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
