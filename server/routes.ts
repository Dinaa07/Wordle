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

function pickRandomSolution(): string {
  const words = [
    "crane", "slate", "flick", "piano", "cider", "sugar", "shard", "globe", 
    "proud", "crown", "track", "point", "stare", "audio", "house", "light",
    "sound", "water", "dream", "night", "clear", "flame", "smoke", "plant",
    "bread", "fruit", "juice", "match", "clock", "watch", "smart", "quick",
    "brave", "grace", "trust", "peace", "world", "earth", "space", "star",
    "cloud", "rain", "storm", "wind", "frost", "beach", "ocean", "river",
    "stone", "mount", "green", "white", "black", "small", "large", "sweet",
    "sharp", "round", "clean", "fresh", "happy", "smile", "laugh", "dance",
    "speak", "write", "learn", "teach", "build", "craft", "heart", "power",
    "faith", "glory", "truth", "alive", "alone", "brief", "broad", "chase",
    "check", "chief", "child", "close", "count", "court", "cover", "craft",
    "cross", "daily", "death", "depth", "dirty", "drive", "dusty", "early",
    "entry", "equal", "error", "event", "exact", "exist", "extra", "final",
    "floor", "focus", "force", "frame", "front", "glass", "grand", "great",
    "group", "guard", "guess", "guide", "habit", "heavy", "human", "ideal",
    "inner", "joint", "judge", "label", "layer", "level", "local", "logic",
    "loose", "lower", "lucky", "magic", "major", "metal", "minor", "model",
    "money", "month", "moral", "motor", "mount", "mouse", "mouth", "movie",
    "music", "noise", "north", "novel", "nurse", "occur", "ocean", "offer",
    "order", "other", "outer", "owner", "paint", "paper", "party", "patch",
    "phone", "photo", "piece", "pilot", "pitch", "place", "plain", "plane",
    "plant", "plate", "point", "pound", "press", "price", "pride", "prime",
    "print", "prior", "prize", "proof", "proud", "prove", "queen", "quick",
    "quiet", "quite", "radio", "raise", "range", "rapid", "ratio", "reach",
    "ready", "reply", "right", "river", "rough", "round", "route", "royal",
    "rural", "scale", "scene", "scope", "score", "sense", "serve", "shade",
    "shape", "share", "sharp", "sheet", "shelf", "shell", "shift", "shirt",
    "shock", "shoot", "short", "shown", "sight", "since", "skill", "sleep",
    "slide", "small", "smart", "smile", "smoke", "solid", "solve", "sorry",
    "sound", "south", "space", "spare", "speak", "speed", "spend", "spent",
    "split", "sport", "staff", "stage", "stake", "stand", "start", "state",
    "steam", "steel", "stick", "still", "stock", "stone", "stood", "store",
    "storm", "story", "strip", "study", "style", "sugar", "suite", "super",
    "sweet", "table", "taken", "taste", "teach", "teeth", "thank", "theme",
    "there", "thick", "thing", "think", "third", "those", "three", "throw",
    "tight", "times", "tired", "title", "today", "topic", "total", "touch",
    "tough", "tower", "track", "trade", "train", "treat", "trend", "trial",
    "tribe", "trick", "tried", "truck", "trust", "truth", "twice", "under",
    "union", "unity", "until", "upper", "upset", "urban", "usage", "usual",
    "valid", "value", "video", "virus", "visit", "vital", "voice", "waste",
    "watch", "water", "wheel", "where", "which", "while", "white", "whole",
    "whose", "woman", "world", "worry", "worth", "would", "write", "wrong",
    "wrote", "yield", "young", "youth"
  ];
  return words[Math.floor(Math.random() * words.length)];
}

async function seedDatabase(): Promise<void> {
  // Keep seed minimal: ensure at least one game exists for quick manual testing.
  // We avoid creating many rows to keep behavior predictable.
  try {
    const existing = await storage.getGame(1);
    if (!existing) {
      await storage.createGame({ solution: pickRandomSolution() });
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

      let solution = providedSolution ? normalizeWord(providedSolution) : pickRandomSolution();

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
