import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2, Info, Trophy } from "lucide-react";

export function StatusBanner({
  tone,
  title,
  description,
  right,
  "data-testid": dataTestId,
}: {
  tone: "neutral" | "success" | "warning" | "danger";
  title: string;
  description?: string;
  right?: React.ReactNode;
  "data-testid"?: string;
}) {
  const palette =
    tone === "success"
      ? "border-[hsl(var(--tile-correct)/0.35)] bg-[hsl(var(--tile-correct)/0.08)]"
      : tone === "warning"
        ? "border-[hsl(var(--tile-present)/0.35)] bg-[hsl(var(--tile-present)/0.08)]"
        : tone === "danger"
          ? "border-destructive/30 bg-destructive/10"
          : "border-border/70 bg-muted/50";

  const Icon =
    tone === "success" ? Trophy : tone === "warning" ? AlertCircle : tone === "danger" ? AlertCircle : Info;

  const iconColor =
    tone === "success"
      ? "text-[hsl(var(--tile-correct))]"
      : tone === "warning"
        ? "text-[hsl(var(--tile-present))]"
        : tone === "danger"
          ? "text-destructive"
          : "text-muted-foreground";

  return (
    <div
      data-testid={dataTestId}
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 sm:p-5",
        "glass soft-shadow grain-overlay",
        palette,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={cn("mt-0.5 grid h-9 w-9 place-items-center rounded-2xl border bg-card/50", palette)}>
            <Icon className={cn("h-5 w-5", iconColor)} />
          </div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">{title}</div>
            {description ? <div className="mt-1 text-sm text-muted-foreground">{description}</div> : null}
          </div>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </div>
  );
}

export function InlineResultPill({ win }: { win: boolean }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold border",
        win
          ? "border-[hsl(var(--tile-correct)/0.35)] bg-[hsl(var(--tile-correct)/0.10)] text-[hsl(var(--tile-correct))]"
          : "border-destructive/30 bg-destructive/10 text-destructive",
      )}
    >
      {win ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
      {win ? "Solved" : "Unsolved"}
    </div>
  );
}
