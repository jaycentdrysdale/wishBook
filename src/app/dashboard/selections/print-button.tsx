"use client";

import { Printer } from "lucide-react";

export function PrintButton({ disabled }: { disabled?: boolean }) {
  return (
    <button type="button" className="btn-primary shrink-0 print:hidden" disabled={disabled} onClick={() => window.print()}>
      <Printer className="h-4 w-4" /> Print
    </button>
  );
}
