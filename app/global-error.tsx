"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f6f1e8] px-4">
        <div className="max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary">StockPing</p>
          <h2 className="mt-4 font-display text-3xl text-foreground">Something went wrong</h2>
          <p className="mt-3 text-sm text-muted">The error was captured for review. Try the action again or reload the page.</p>
          <button
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
            onClick={() => reset()}
            type="button"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
