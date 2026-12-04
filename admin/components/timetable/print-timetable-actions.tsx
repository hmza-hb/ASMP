"use client";

import { useEffect } from "react";

export function PrintTimetableActions({ autoPrint }: { autoPrint: boolean }) {
  useEffect(() => {
    if (!autoPrint) return;
    const timer = window.setTimeout(() => window.print(), 350);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  return (
    <div className="tt-print-toolbar">
      <button type="button" onClick={() => window.print()}>
        Print / Save PDF
      </button>
      <button type="button" onClick={() => window.close()}>
        Close
      </button>
    </div>
  );
}
