import { cn } from "@/lib/utils";
import type { LetterEvaluation } from "@shared/schema";
import { Delete, CornerDownLeft } from "lucide-react";

type KeyEval = Record<string, LetterEvaluation | undefined>;

const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

function evalRank(v: LetterEvaluation | undefined): number {
  if (v === "correct") return 3;
  if (v === "present") return 2;
  if (v === "absent") return 1;
  return 0;
}

function keyClass(v: LetterEvaluation | undefined) {
  if (v === "correct") return "bg-[hsl(var(--tile-correct))] text-white border-transparent";
  if (v === "present") return "bg-[hsl(var(--tile-present))] text-white border-transparent";
  if (v === "absent") return "bg-[hsl(var(--tile-absent))] text-white border-transparent";
  return "bg-muted/70 text-foreground border-border/60 hover:bg-muted";
}

export function mergeKeyEvals(prev: KeyEval, next: KeyEval): KeyEval {
  const merged: KeyEval = { ...prev };
  for (const [k, v] of Object.entries(next)) {
    const existing = merged[k];
    if (evalRank(v) > evalRank(existing)) merged[k] = v;
  }
  return merged;
}

export function OnscreenKeyboard({
  evals,
  disabled,
  onKey,
  onBackspace,
  onEnter,
}: {
  evals: KeyEval;
  disabled?: boolean;
  onKey: (letter: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
}) {
  return (
    <div className={cn("w-full max-w-[560px] mx-auto", disabled ? "opacity-70" : "")} aria-label="Onscreen keyboard">
      <div className="grid gap-2">
        {rows.map((row, idx) => (
          <div key={row} className={cn("flex justify-center gap-1.5 sm:gap-2", idx === 2 ? "px-1" : "")}>
            {idx === 2 && (
              <button
                type="button"
                onClick={onEnter}
                disabled={disabled}
                className={cn(
                  "h-11 sm:h-12 px-3.5 sm:px-4 rounded-2xl border",
                  "bg-gradient-to-b from-card to-muted/40",
                  "text-foreground font-semibold text-sm",
                  "shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm",
                  "transition-all duration-200 ease-out",
                  "focus-ring",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none",
                )}
                aria-label="Enter"
              >
                <span className="hidden sm:inline-flex items-center gap-2">
                  Enter <CornerDownLeft className="h-4 w-4 text-muted-foreground" />
                </span>
                <span className="sm:hidden">↵</span>
              </button>
            )}

            {row.split("").map((letter) => (
              <button
                key={letter}
                type="button"
                data-testid={`key-${letter}`}
                onClick={() => onKey(letter)}
                disabled={disabled}
                className={cn(
                  "h-11 w-9 sm:h-12 sm:w-11 rounded-2xl border",
                  "text-[12px] sm:text-[13px] font-bold uppercase tracking-wide",
                  "shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm",
                  "transition-all duration-200 ease-out",
                  "focus-ring",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none",
                  keyClass(evals[letter]),
                )}
                aria-label={`Key ${letter}`}
              >
                {letter}
              </button>
            ))}

            {idx === 2 && (
              <button
                type="button"
                onClick={onBackspace}
                disabled={disabled}
                className={cn(
                  "h-11 sm:h-12 px-3.5 sm:px-4 rounded-2xl border",
                  "bg-gradient-to-b from-card to-muted/40",
                  "text-foreground font-semibold text-sm",
                  "shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm",
                  "transition-all duration-200 ease-out",
                  "focus-ring",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none",
                )}
                aria-label="Backspace"
              >
                <span className="inline-flex items-center gap-2">
                  <Delete className="h-4 w-4 text-muted-foreground" />
                  <span className="hidden sm:inline">Delete</span>
                </span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
