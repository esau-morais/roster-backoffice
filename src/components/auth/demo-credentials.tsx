"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface DemoCredentialsProps {
  onClick: () => void;
}

/** One-click fill for the public ReqRes demo account. */
export function DemoCredentials({ onClick }: DemoCredentialsProps) {
  return (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-foreground text-[13px] leading-5 font-medium">
          Just exploring?
        </p>
        <p className="text-ink-muted font-mono text-[11px] leading-4">
          <span className="block sm:inline">eve.holt@reqres.in</span>
          <span aria-hidden="true" className="hidden sm:inline">
            {" · "}
          </span>
          <span className="block sm:inline">cityslicka</span>
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onClick}
        className="shrink-0 self-start sm:self-auto"
      >
        <Sparkles aria-hidden="true" className="text-accent size-3.5" />
        Use demo credentials
      </Button>
    </div>
  );
}
