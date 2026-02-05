import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import { storage } from "./storage";
import type { LetterEvaluation } from "@shared/schema";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;

function normalizeWord(value: string): string {
  return value.trim().toLowerCase();
}

function isAlphaWord(value: string): boolean {
  return /^[a-zA-Z]+$/.test(value);
}

function evaluateGuess(solution: string, guess: string): LetterEvaluation[] {
  const sol = solution.split("");
  const g = guess.split("");
  const result: LetterEvaluation[] = Array(g.length).fill("absent");

  const remaining: Record<string, number> = {};
  for (let i = 0; i < sol.length; i++) {
    if (g[i] === sol[i]) {
      result[i] = "correct";
    } else {
      const ch = sol[i];
      remaining[ch] = (remaining[ch] ?? 0) + 1;
    }
  }

  for (let i = 0; i < sol.length; i++) {
    if (result[i] === "correct") continue;
    const ch = g[i];
    const count = remaining[ch] ?? 0;
    if (count > 0) {
      result[i] = "present";
      remaining[ch] = count - 1;
    }
  }

  return result;
}

function computeGameStatus(solution: string, guessList: string[]): {
  isWin: boolean;
  isComplete: boolean;
} {
  const isWin = guessList.some((g) => g === solution);
  const isComplete = isWin || guessList.length >= MAX_GUESSES;
  return { isWin, isComplete };
}

function pickDailySolution(): string {
  const words = [
    "crane",
    "slate",
    "flick",
    "piano",
    "cider",
    "sugar",
    "shard",
    "globe",
    "proud",
    "crown",
  ];
  const dayIndex = Math.floor(Date.now() / 86400000);
  return words[dayIndex % words.length];
}

async function seedDatabase(): Promise<void> {
  // Keep seed minimal: ensure at least one game exists for quick manual testing.
  // We avoid creating many rows to keep behavior predictable.
  try {
    const existing = await storage.getGame(1);
    if (!existing) {
      await storage.createGame({ solution: pickDailySolution() });
    }
  } catch {
    // ignore; tables may not exist yet during first boot
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  await seedDatabase();

  app.post(api.wordle.createGame.path, async (req, res) => {
    try {
      const input = api.wordle.createGame.input.parse(req.body);
      const providedSolution = input?.solution;

      let solution = providedSolution ? normalizeWord(providedSolution) : pickDailySolution();

      if (solution.length !== WORD_LENGTH) {
        return res.status(400).json({
          message: `Solution must be ${WORD_LENGTH} letters`,
          field: "solution",
        });
      }
      if (!isAlphaWord(solution)) {
        return res.status(400).json({
          message: "Solution must contain only letters",
          field: "solution",
        });
      }

      const game = await storage.createGame({ solution });

      return res.status(201).json({
        id: game.id,
        wordLength: WORD_LENGTH,
        maxGuesses: MAX_GUESSES,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid request",
          field: err.errors[0]?.path?.[0] ? String(err.errors[0].path[0]) : undefined,
        });
      }
      throw err;
    }
  });

  app.get(api.wordle.getGame.path, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(404).json({ message: "Game not found" });
    }

    const game = await storage.getGame(id);
    if (!game) {
      return res.status(404).json({ message: "Game not found" });
    }

    const gs = await storage.getGuessesForGame(game.id);
    const guessStrings = gs.map((g) => normalizeWord(g.guess));
    const status = computeGameStatus(normalizeWord(game.solution), guessStrings);

    return res.json({
      id: game.id,
      wordLength: WORD_LENGTH,
      maxGuesses: MAX_GUESSES,
      guesses: gs.map((g) => ({
        id: g.id,
        rowIndex: g.rowIndex,
        guess: normalizeWord(g.guess),
        evaluation: evaluateGuess(normalizeWord(game.solution), normalizeWord(g.guess)),
      })),
      isComplete: status.isComplete,
      isWin: status.isWin,
    });
  });

  app.post(api.wordle.submitGuess.path, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(404).json({ message: "Game not found" });
    }

    const game = await storage.getGame(id);
    if (!game) {
      return res.status(404).json({ message: "Game not found" });
    }

    try {
      const input = api.wordle.submitGuess.input.parse(req.body);
      const guess = normalizeWord(input.guess);

      if (guess.length !== WORD_LENGTH) {
        return res.status(400).json({
          message: `Guess must be ${WORD_LENGTH} letters`,
          field: "guess",
        });
      }
      if (!isAlphaWord(guess)) {
        return res.status(400).json({
          message: "Guess must contain only letters",
          field: "guess",
        });
      }

      const existingGuesses = await storage.getGuessesForGame(game.id);
      const status = computeGameStatus(normalizeWord(game.solution), existingGuesses.map((g) => normalizeWord(g.guess)));

      if (status.isComplete) {
        return res.status(409).json({ message: "Game is already complete" });
      }

      const rowIndex = existingGuesses.length;
      const created = await storage.createGuess({
        gameId: game.id,
        rowIndex,
        guess,
      });

      const evaluation = evaluateGuess(normalizeWord(game.solution), guess);
      const newGuessList = [...existingGuesses.map((g) => normalizeWord(g.guess)), guess];
      const nextStatus = computeGameStatus(normalizeWord(game.solution), newGuessList);

      return res.status(201).json({
        guessId: created.id,
        rowIndex,
        guess,
        evaluation,
        isComplete: nextStatus.isComplete,
        isWin: nextStatus.isWin,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid request",
          field: err.errors[0]?.path?.[0] ? String(err.errors[0].path[0]) : undefined,
        });
      }
      throw err;
    }
  });

  return httpServer;
}
