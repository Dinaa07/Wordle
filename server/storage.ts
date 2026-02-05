import { db } from "./db";
import { games, guesses, type Game, type Guess, type InsertGuess } from "@shared/schema";
import { and, asc, eq } from "drizzle-orm";

export interface IStorage {
  createGame(input: { solution: string; createdBy?: string | null }): Promise<Game>;
  getGame(id: number): Promise<Game | undefined>;

  getGuessesForGame(gameId: number): Promise<Guess[]>;
  countGuessesForGame(gameId: number): Promise<number>;
  createGuess(input: InsertGuess): Promise<Guess>;
}

export class DatabaseStorage implements IStorage {
  async createGame(input: {
    solution: string;
    createdBy?: string | null;
  }): Promise<Game> {
    const [created] = await db
      .insert(games)
      .values({ solution: input.solution, createdBy: input.createdBy ?? null })
      .returning();
    return created;
  }

  async getGame(id: number): Promise<Game | undefined> {
    const [game] = await db.select().from(games).where(eq(games.id, id));
    return game;
  }

  async getGuessesForGame(gameId: number): Promise<Guess[]> {
    return await db
      .select()
      .from(guesses)
      .where(eq(guesses.gameId, gameId))
      .orderBy(asc(guesses.rowIndex));
  }

  async countGuessesForGame(gameId: number): Promise<number> {
    const rows = await db
      .select({ id: guesses.id })
      .from(guesses)
      .where(eq(guesses.gameId, gameId));
    return rows.length;
  }

  async createGuess(input: InsertGuess): Promise<Guess> {
    const [created] = await db.insert(guesses).values(input).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
