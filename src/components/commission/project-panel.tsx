"use client";

import { useRef, type ReactNode } from "react";

export function ProjectPanel({
  label,
  close,
  children,
}: {
  label: string;
  close: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="button-link button-link-outline"
        onClick={() => panel.current?.showModal()}
      >
        {label}
      </button>
      <dialog className="commission-dialog" ref={panel} aria-label={label}>
        <form method="dialog" className="commission-dialog-close">
          <button type="submit" className="button-link button-link-outline">
            {close}
          </button>
        </form>
        {children}
      </dialog>
    </>
  );
}
