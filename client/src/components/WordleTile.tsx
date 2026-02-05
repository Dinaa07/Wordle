import { cn } from "@/lib/utils";
import type { LetterEvaluation } from "@shared/schema";

export type TileState = LetterEvaluation | "empty" | "active" | "filled";

export function WordleTile({
  letter,
  state,
  index,
  revealDelayMs = 0,
  "data-testid": dataTestId,
}: {
  letter?: string;
  state: TileState;
  index?: number;
  revealDelayMs?: number;
  "data-testid"?: string;
}) {
  const base =
    "relative grid place-items-center select-none rounded-2xl border text-[18px] sm:text-[20px] font-extrabold tracking-[0.08em] uppercase";

  const size = "h-12 w-12 sm:h-14 sm:w-14 md:h-[58px] md:w-[58px]";

  const palette =
    state === "correct"
      ? "bg-[hsl(var(--tile-correct))] text-white border-[hsl(var(--tile-correct))] shadow-[0_18px_35px_hsl(var(--tile-correct)/0.22)]"
      : state === "present"
        ? "bg-[hsl(var(--tile-present))] text-white border-[hsl(var(--tile-present))] shadow-[0_18px_35px_hsl(var(--tile-present)/0.18)]"
        : state === "absent"
          ? "bg-[hsl(var(--tile-absent))] text-white border-[hsl(var(--tile-absent))] shadow-[0_18px_35px_hsl(var(--tile-absent)/0.14)]"
          : state === "active"
            ? "bg-card text-foreground border-[hsl(var(--ring)/0.5)] shadow-[0_0_0_4px_hsl(var(--ring)/0.12)]"
            : state === "filled"
              ? "bg-card text-foreground border-[hsl(var(--tile-border))] shadow-[0_10px_25px_hsl(222_40%_10%/0.08)]"
              : "bg-[hsl(var(--tile-empty))] text-foreground/70 border-[hsl(var(--tile-border)/0.65)]";

  return (
    <div
      data-testid={dataTestId}
      className={cn(
        base,
        size,
        palette,
        "transition-all duration-300 ease-out",
        "will-change-transform",
        state === "active" ? "animate-[floatIn_420ms_cubic-bezier(.2,.8,.2,1)_both]" : "",
      )}
      style={{
        animationDelay: revealDelayMs ? `${revealDelayMs}ms` : undefined,
      }}
      aria-label={typeof index === "number" ? `Letter ${index + 1}` : "Letter"}
    >
      <span className={cn("relative z-10", letter ? "" : "opacity-30")}>{letter ?? ""}</span>
      <div className="pointer-events-none absolute inset-0 rounded-2xl grain-overlay opacity-60" />
    </div>
  );
}
