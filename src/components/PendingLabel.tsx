"use client";

import { useLinkStatus } from "next/link";

// Goes inside a Link: swaps its label for a spinner while that page loads.
export function PendingLabel({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  if (!pending) return children;
  return (
    <span className="spinner" role="status">
      <span className="sr-only">Loading</span>
    </span>
  );
}
