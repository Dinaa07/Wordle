import { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { BookOpenText, Keyboard, Sparkles } from "lucide-react";

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "relative h-10 w-10 rounded-2xl",
          "bg-gradient-to-br from-primary/20 via-accent/10 to-transparent",
          "border border-card-border/70",
          "shadow-[0_12px_30px_hsl(var(--primary)/0.12)]",
          "grid place-items-center",
        )}
      >
        <Sparkles className="h-[18px] w-[18px] text-primary" />
        <div className="pointer-events-none absolute inset-0 rounded-2xl grain-overlay" />
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight">Wordle Studio</div>
        <div className="text-[12px] text-muted-foreground">clean minimal edition</div>
      </div>
    </div>
  );
}

export function AppShell({ children }: PropsWithChildren) {
  const [location] = useLocation();
  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div
          className={cn(
            "absolute inset-0",
            "bg-[radial-gradient(1200px_700px_at_20%_0%,hsl(var(--primary)/0.12),transparent_55%),radial-gradient(900px_600px_at_90%_10%,hsl(var(--accent)/0.10),transparent_45%)]",
          )}
        />
        <div className="absolute inset-0 grain-overlay opacity-70" />
      </div>

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link href="/" className="group flex items-center gap-3">
              <BrandMark />
              <span className="sr-only">Home</span>
            </Link>

            <nav className="flex items-center gap-2">
              <Link
                href="/"
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold",
                  "transition-all duration-200 ease-out",
                  "hover:bg-muted/70 hover:shadow-sm",
                  "focus-ring",
                  location === "/" ? "bg-muted/80" : "bg-transparent",
                )}
              >
                <Keyboard className="h-4 w-4 text-muted-foreground" />
                Play
              </Link>

              <Link
                href="/about"
                className={cn(
                  "hidden sm:inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold",
                  "transition-all duration-200 ease-out",
                  "hover:bg-muted/70 hover:shadow-sm",
                  "focus-ring",
                  location === "/about" ? "bg-muted/80" : "bg-transparent",
                )}
              >
                <BookOpenText className="h-4 w-4 text-muted-foreground" />
                About
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="animate-float-in">{children}</div>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-8">
          <div>Precision guessing, beautifully rendered.</div>
          <div className="hidden sm:block">Built with React + TanStack Query.</div>
        </div>
      </footer>
    </div>
  );
}
