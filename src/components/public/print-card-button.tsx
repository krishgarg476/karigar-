"use client";

export function PrintCardButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="editorial-link"
      onClick={() => window.print()}
    >
      {label}
    </button>
  );
}
