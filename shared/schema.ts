import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================
// TABLES
// ============================

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  solution: text("solution").notNull(),
  createdBy: text("created_by"),
});

export const guesses = pgTable("guesses", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull(),
  rowIndex: integer("row_index").notNull(),
  guess: text("guess").notNull(),
});

// ============================
// ZOD SCHEMAS
// ============================

export const insertGameSchema = createInsertSchema(games).omit({ id: true });
export const insertGuessSchema = createInsertSchema(guesses).omit({ id: true });

// ============================
// TYPES (DB)
// ============================

export type Game = typeof games.$inferSelect;
export type InsertGame = z.infer<typeof insertGameSchema>;

export type Guess = typeof guesses.$inferSelect;
export type InsertGuess = z.infer<typeof insertGuessSchema>;

// ============================
// EXPLICIT API CONTRACT TYPES
// ============================

export type CreateGameRequest = {
  solution?: string;
};

export type CreateGameResponse = {
  id: number;
  wordLength: number;
  maxGuesses: number;
};

export type GetGameResponse = {
  id: number;
  wordLength: number;
  maxGuesses: number;
  guesses: Array<{
    id: number;
    rowIndex: number;
    guess: string;
    evaluation: LetterEvaluation[];
  }>;
  isComplete: boolean;
  isWin: boolean;
};

export type SubmitGuessRequest = {
  guess: string;
};

export type SubmitGuessResponse = {
  guessId: number;
  rowIndex: number;
  guess: string;
  evaluation: LetterEvaluation[];
  isComplete: boolean;
  isWin: boolean;
};

export type LetterEvaluation = "correct" | "present" | "absent";

export type ApiErrorResponse = {
  message: string;
  field?: string;
};
