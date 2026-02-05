import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Keyboard, ShieldCheck, Sparkles } from "lucide-react";

export default function About() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl">About</h1>
          <p className="mt-2 text-muted-foreground">
            A Wordle-style interface built for clarity: minimal surface noise, rich feedback, and satisfying motion.
          </p>
        </div>

        <Card className="rounded-3xl border-card-border/70 bg-card/70 p-6 sm:p-8 soft-shadow grain-overlay">
          <div className="grid gap-6">
            <div className="grid gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-primary" />
                Design notes
              </div>
              <p className="text-sm text-muted-foreground">
                Tiles use restrained depth + tactile transitions. The keyboard applies “best known” letter state so you
                can steer your next guess without thinking.
              </p>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Keyboard className="h-4 w-4 text-muted-foreground" />
                  Inputs
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Type, tap the on-screen keyboard, or use Enter/Delete. The API always receives lowercase.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  Validation
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  All API responses are validated with Zod. Errors surface with toasts for quick debugging.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
