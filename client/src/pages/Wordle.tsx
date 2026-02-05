import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { WordleTile, type TileState } from "@/components/WordleTile";
import { OnscreenKeyboard, mergeKeyEvals } from "@/components/OnscreenKeyboard";
import { StatusBanner, InlineResultPill } from "@/components/StatusBanner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useCreateGame, useGame, useSubmitGuess } from "@/hooks/use-wordle";
import { cn } from "@/lib/utils";
import type { LetterEvaluation } from "@shared/schema";
import { ArrowRight, RefreshCw } from "lucide-react";

function lettersOnly(s: string) {
  return s.replace(/[^a-zA-Z]/g, "");
}

function evaluationToRank(v: LetterEvaluation | undefined) {
  if (v === "correct") return 3;
  if (v === "present") return 2;
  if (v === "absent") return 1;
  return 0;
}

function buildKeyboardEvals(
  guesses: Array<{ guess: string; evaluation: LetterEvaluation[] }>,
): Record<string, LetterEvaluation | undefined> {
  let map: Record<string, LetterEvaluation | undefined> = {};
  for (const g of guesses) {
    for (let i = 0; i < g.guess.length; i++) {
      const letter = g.guess[i]?.toLowerCase();
      const ev = g.evaluation[i];
      if (!letter || !ev) continue;
      const existing = map[letter];
      if (evaluationToRank(ev) > evaluationToRank(existing)) map[letter] = ev;
    }
  }
  return map;
}

export default function Wordle() {
  const { toast } = useToast();
  const createGame = useCreateGame();
  const submitGuess = useSubmitGuess();

  const [gameId, setGameId] = useState<number | null>(null);

  const { data: game, isLoading: gameLoading, error: gameError } = useGame(gameId);

  const wordLength = game?.wordLength ?? createGame.data?.wordLength ?? 5;
  const maxGuesses = game?.maxGuesses ?? createGame.data?.maxGuesses ?? 6;

  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isComplete = Boolean(game?.isComplete);
  const isWin = Boolean(game?.isWin);
  const remaining = useMemo(() => {
    const count = game?.guesses?.length ?? 0;
    return Math.max(0, maxGuesses - count);
  }, [game?.guesses?.length, maxGuesses]);

  // Create a new game on first load
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (gameId !== null) return;
      try {
        const created = await createGame.mutateAsync(undefined);
        if (!mounted) return;
        setGameId(created.id);
      } catch (e: any) {
        toast({
          title: "Could not start a new game",
          description: e?.message ?? "Unknown error",
          variant: "destructive",
        });
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  // Keep input focused when game is active
  useEffect(() => {
    if (!isComplete) inputRef.current?.focus();
  }, [isComplete, gameId]);

  const keyboardEvals = useMemo(() => buildKeyboardEvals(game?.guesses ?? []), [game?.guesses]);

  const activeRowIndex = (game?.guesses?.length ?? 0);
  const canType = !isComplete && !!game && !submitGuess.isPending;

  function resetDraft() {
    setDraft("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  async function handleNewGame() {
    try {
      const created = await createGame.mutateAsync(undefined);
      setGameId(created.id);
      setDraft("");
      toast({
        title: "New game",
        description: "Fresh grid. Fresh chances.",
      });
    } catch (e: any) {
      toast({
        title: "Could not create game",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
    }
  }

  async function handleSubmit() {
    if (!gameId || !game) return;

    const trimmed = lettersOnly(draft).slice(0, wordLength).toLowerCase();
    if (trimmed.length !== wordLength) {
      toast({
        title: "Not enough letters",
        description: `Enter exactly ${wordLength} letters.`,
        variant: "destructive",
      });
      return;
    }

    try {
      await submitGuess.mutateAsync({ id: gameId, guess: trimmed });
      resetDraft();
    } catch (e: any) {
      toast({
        title: "Guess rejected",
        description: e?.message ?? "Try another word.",
        variant: "destructive",
      });
    }
  }

  function onPhysicalKeyDown(e: React.KeyboardEvent) {
    if (!canType) return;

    if (e.key === "Enter") {
      e.preventDefault();
      void handleSubmit();
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      setDraft((d) => d.slice(0, -1));
      return;
    }
  }

  function pushLetter(letter: string) {
    if (!canType) return;
    setDraft((d) => {
      const next = lettersOnly(d + letter).toLowerCase();
      return next.slice(0, wordLength);
    });
  }

  function backspace() {
    if (!canType) return;
    setDraft((d) => d.slice(0, -1));
  }

  function enter() {
    if (!canType) return;
    void handleSubmit();
  }

  const gridRows = useMemo(() => {
    const rows: Array<Array<{ letter?: string; state: TileState; revealDelayMs?: number }>> = [];

    const guesses = game?.guesses ?? [];
    for (let r = 0; r < maxGuesses; r++) {
      const guessItem = guesses.find((g) => g.rowIndex === r) ?? guesses[r];
      const isActive = r === activeRowIndex && !isComplete;

      const row: Array<{ letter?: string; state: TileState; revealDelayMs?: number }> = [];
      for (let c = 0; c < wordLength; c++) {
        const letter =
          guessItem?.guess?.[c]?.toUpperCase() ??
          (isActive ? (draft?.[c]?.toUpperCase() ?? "") : "");

        if (guessItem) {
          const evalState = guessItem.evaluation?.[c] ?? "absent";
          row.push({ letter, state: evalState, revealDelayMs: 80 * c });
        } else if (isActive) {
          const filled = Boolean(draft?.[c]);
          row.push({ letter, state: filled ? "filled" : "active" });
        } else {
          row.push({ letter: "", state: "empty" });
        }
      }

      rows.push(row);
    }

    return rows;
  }, [game?.guesses, maxGuesses, wordLength, activeRowIndex, isComplete, draft]);

  const statusTone = isComplete ? (isWin ? "success" : "danger") : "neutral";
  const statusTitle = isComplete ? (isWin ? "You solved it." : "Game over.") : "Make a guess.";
  const statusDesc = isComplete
    ? isWin
      ? "Start a new game when you're ready."
      : "No more guesses left — try again with a fresh board."
    : `Enter ${wordLength} letters, then press Enter.`;

  const showLoading = createGame.isPending || (gameLoading && gameId !== null);
  const showError = Boolean(gameError);

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="grid gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl">Wordle</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Precision feedback. Minimal distractions. Maximum satisfaction.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                data-testid="button-new-game"
                onClick={() => void handleNewGame()}
                disabled={createGame.isPending}
                className={cn(
                  "rounded-2xl px-4 py-2.5 font-semibold",
                  "bg-gradient-to-b from-primary to-primary/85 text-primary-foreground",
                  "shadow-[0_18px_40px_hsl(var(--primary)/0.25)]",
                  "hover:shadow-[0_24px_55px_hsl(var(--primary)/0.32)] hover:-translate-y-0.5",
                  "active:translate-y-0 active:shadow-[0_14px_30px_hsl(var(--primary)/0.24)]",
                  "transition-all duration-200 ease-out",
                )}
              >
                <span className="inline-flex items-center gap-2">
                  <RefreshCw className={cn("h-4 w-4", createGame.isPending ? "animate-spin" : "")} />
                  New Game
                </span>
              </Button>

              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      // ensure focus returns to main input afterwards
                      setTimeout(() => inputRef.current?.focus(), 0);
                    }}
                    className="rounded-2xl"
                  >
                    How to play
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">How it works</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 text-sm text-muted-foreground">
                    <p>
                      Each guess colors the tiles:
                      <span className="ml-2 inline-flex items-center gap-2">
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-[hsl(var(--tile-correct))]" /> correct,
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-[hsl(var(--tile-present))]" /> present,
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-[hsl(var(--tile-absent))]" /> absent.
                      </span>
                    </p>
                    <p>
                      Type on your keyboard, or tap the on-screen keyboard. Press Enter to submit, Delete to remove.
                    </p>
                  </div>
                  <DialogFooter>
                    <Button
                      onClick={() => {
                        setTimeout(() => inputRef.current?.focus(), 0);
                      }}
                      className="rounded-2xl"
                    >
                      Got it
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <StatusBanner
            data-testid="status-game"
            tone={statusTone}
            title={statusTitle}
            description={showError ? "We couldn't load the current game state." : statusDesc}
            right={isComplete ? <InlineResultPill win={isWin} /> : null}
          />

          <Card className="relative overflow-hidden rounded-3xl border-card-border/70 bg-card/70 p-5 sm:p-6 lg:p-7 soft-shadow grain-overlay">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold">Board</div>
                <div className="text-sm text-muted-foreground" data-testid="text-remaining">
                  {remaining} remaining
                </div>
              </div>

              <div
                data-testid="grid-wordle"
                className={cn(
                  "mx-auto grid w-full max-w-[420px] gap-2 sm:gap-2.5",
                  "justify-items-center",
                )}
                style={{
                  gridTemplateRows: `repeat(${maxGuesses}, minmax(0, 1fr))`,
                }}
              >
                {gridRows.map((row, r) => (
                  <div key={r} className="grid gap-2 sm:gap-2.5" style={{ gridTemplateColumns: `repeat(${wordLength}, minmax(0, 1fr))` }}>
                    {row.map((tile, c) => (
                      <WordleTile
                        key={`${r}-${c}`}
                        data-testid={`tile-row-${r}-col-${c}`}
                        letter={tile.letter}
                        state={tile.state}
                        index={c}
                        revealDelayMs={tile.revealDelayMs}
                      />
                    ))}
                  </div>
                ))}
              </div>

              <div className="mt-2 grid gap-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-muted-foreground">
                    Tip: Focus stays on the input—so you can play fast.
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Word length: <span className="font-semibold text-foreground">{wordLength}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Input
                    ref={inputRef}
                    data-testid="input-guess"
                    value={draft.toUpperCase()}
                    disabled={!canType}
                    onChange={(e) => {
                      const next = lettersOnly(e.target.value).toLowerCase().slice(0, wordLength);
                      setDraft(next);
                    }}
                    onKeyDown={onPhysicalKeyDown}
                    placeholder={canType ? "Type your guess…" : isComplete ? "Game complete" : "Loading…"}
                    className={cn(
                      "h-12 rounded-2xl",
                      "bg-background/60 border-2 border-border/70",
                      "focus:border-ring focus:ring-4 focus:ring-ring/10",
                      "transition-all duration-200",
                    )}
                    autoCapitalize="none"
                    autoCorrect="off"
                    inputMode="text"
                  />

                  <Button
                    data-testid="button-submit-guess"
                    onClick={() => void handleSubmit()}
                    disabled={!canType || draft.length !== wordLength}
                    className={cn(
                      "h-12 rounded-2xl px-5 font-semibold",
                      "bg-gradient-to-b from-accent to-accent/85 text-accent-foreground",
                      "shadow-[0_16px_38px_hsl(var(--accent)/0.22)]",
                      "hover:shadow-[0_22px_50px_hsl(var(--accent)/0.28)] hover:-translate-y-0.5",
                      "active:translate-y-0 active:shadow-[0_12px_28px_hsl(var(--accent)/0.20)]",
                      "transition-all duration-200 ease-out",
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      Submit <ArrowRight className="h-4 w-4" />
                    </span>
                  </Button>
                </div>

                {showLoading ? (
                  <div className="mt-2 rounded-2xl border border-border/60 bg-muted/40 p-4">
                    <div className="h-4 w-40 rounded-full shimmer" />
                    <div className="mt-3 h-3 w-72 rounded-full shimmer" />
                  </div>
                ) : null}

                {showError ? (
                  <div className="mt-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                    {(gameError as any)?.message ?? "Failed to load game."}
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        </div>

        <div className="grid gap-5 lg:sticky lg:top-24">
          <Card className="rounded-3xl border-card-border/70 bg-card/70 p-5 sm:p-6 soft-shadow grain-overlay">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Keyboard</div>
              <div className="text-xs text-muted-foreground">
                Best-known letter states
              </div>
            </div>

            <div className="mt-4">
              <OnscreenKeyboard
                evals={keyboardEvals}
                disabled={!canType}
                onKey={(l) => pushLetter(l)}
                onBackspace={() => backspace()}
                onEnter={() => enter()}
              />
            </div>
          </Card>

          <Card className="rounded-3xl border-card-border/70 bg-card/70 p-5 sm:p-6 soft-shadow grain-overlay">
            <div className="text-sm font-semibold">Details</div>
            <div className="mt-3 grid gap-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-muted/35 p-3">
                <div className="text-muted-foreground">Guesses used</div>
                <div className="font-semibold">{game?.guesses?.length ?? 0} / {maxGuesses}</div>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-muted/35 p-3">
                <div className="text-muted-foreground">Status</div>
                <div className="font-semibold">{isComplete ? (isWin ? "Win" : "Lose") : "In progress"}</div>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-muted/35 p-3">
                <div className="text-muted-foreground">Game ID</div>
                <div className="font-mono text-xs">{gameId ?? "—"}</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
