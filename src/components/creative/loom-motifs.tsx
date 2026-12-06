export function BlockMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 2c2.9 4.7 6 7.7 14 14-8 6.3-11.1 9.3-14 14C13 25.3 10 22.3 2 16 10 9.7 13 6.7 16 2Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M16 25c-1.5-3.7-4.3-6.6-9-9 4.7-2.4 7.5-5.3 9-9 1.5 3.7 4.3 6.6 9 9-4.7 2.4-7.5 5.3-9 9Z"
        fill="currentColor"
      />
      <path
        d="M16 12.4 19.6 16 16 19.6 12.4 16Z"
        fill="var(--canvas, #f5f0e6)"
      />
    </svg>
  );
}

export function LoomThread() {
  return (
    <svg
      className="loom-thread"
      viewBox="0 0 990 100"
      width="990"
      height="100"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1 70c101 0 147-32 227-31 88 1 107 42 176 42 107 0 147-72 194-72 40 0 26 53-5 57-27 3-29-37 16-44 60-9 108 55 192 56 75 1 107-30 188-30"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path d="M974 48l8-10 8 10-8 10z" fill="currentColor" />
    </svg>
  );
}
