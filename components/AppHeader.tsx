"use client";

import { useRef } from "react";
import { Button, IconButton, buttonClass } from "./ui/Button";
import { Icon } from "./ui/Icon";
import { EVALUATION_DATE_TEXT, ROLE_NAME } from "./copy";

interface Props {
  hasResumes: boolean;
  isBusy: boolean;
  onFiles: (files: File[]) => void;
  onClear: () => void;
}

export function AppHeader({ hasResumes, isBusy, onFiles, onClear }: Props) {
  const input = useRef<HTMLInputElement>(null);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    onFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-3 px-4 sm:px-6">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Icon name="shield" className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight">Hiring Review</p>
          <p className="truncate text-xs leading-tight text-slate-500">{ROLE_NAME}</p>
        </div>
        <span className="ml-2 hidden items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 lg:inline-flex">
          <Icon name="calendar" className="size-3.5" />
          Evaluation date {EVALUATION_DATE_TEXT}
        </span>

        <div className="ml-auto flex items-center gap-2">
          {hasResumes && (
            <>
              <IconButton icon="trash" label="Clear batch" onClick={onClear} disabled={isBusy} className="hover:bg-rose-50 hover:text-rose-700" />
              <a href="/api/export" title="Export to Excel" className={buttonClass("secondary")}>
                <Icon name="download" />
                <span className="hidden sm:inline">Export to Excel</span>
                <span className="sr-only sm:hidden">Export to Excel</span>
              </a>
            </>
          )}
          <Button variant="primary" icon="upload" disabled={isBusy} onClick={() => input.current?.click()}>
            <span className="hidden sm:inline">Upload resumes</span>
            <span className="sm:hidden">Upload</span>
          </Button>
          <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" tabIndex={-1} aria-label="Upload resumes" disabled={isBusy} onChange={handleChange} />
        </div>
      </div>
    </header>
  );
}
