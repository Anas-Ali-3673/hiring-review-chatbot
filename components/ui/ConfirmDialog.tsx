"use client";

import { useEffect, useRef } from "react";
import { Button } from "./Button";
import { Icon } from "./Icon";

interface Props {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancel.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40" onClick={onCancel} aria-hidden="true" />
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="relative w-full max-w-sm animate-rise-in rounded-2xl bg-white p-5 shadow-xl">
        <span className="flex size-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <Icon name="trash" className="size-5" />
        </span>
        <h2 id="confirm-title" className="mt-3 text-base font-semibold">{title}</h2>
        <p id="confirm-message" className="mt-1 text-sm text-slate-600">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancel} type="button" onClick={onCancel} className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium hover:bg-slate-50">
            Cancel
          </button>
          <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
