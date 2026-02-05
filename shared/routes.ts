import { z } from "zod";
import {
  insertGameSchema,
  insertGuessSchema,
  type Game,
  type Guess,
  type LetterEvaluation,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  conflict: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

const letterEvaluation = z.enum(["correct", "present", "absent"]);

// Base Response types inferred from schema or defined explicitly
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

export type SubmitGuessResponse = {
  guessId: number;
  rowIndex: number;
  guess: string;
  evaluation: LetterEvaluation[];
  isComplete: boolean;
  isWin: boolean;
};

const createGameInput = z
  .object({
    solution: z
      .string()
      .trim()
      .min(1)
      .optional()
      .transform((v) => (v ? v.toLowerCase() : undefined)),
  })
  .optional();

const createGameResponse: z.ZodType<CreateGameResponse> = z.object({
  id: z.number(),
  wordLength: z.number(),
  maxGuesses: z.number(),
});

const guessItem = z.object({
  id: z.number(),
  rowIndex: z.number(),
  guess: z.string(),
  evaluation: z.array(letterEvaluation),
});

const getGameResponse: z.ZodType<GetGameResponse> = z.object({
  id: z.number(),
  wordLength: z.number(),
  maxGuesses: z.number(),
  guesses: z.array(guessItem),
  isComplete: z.boolean(),
  isWin: z.boolean(),
});

const submitGuessInput = z.object({
  guess: z.string().trim().min(1).transform((v) => v.toLowerCase()),
});

const submitGuessResponse: z.ZodType<SubmitGuessResponse> = z.object({
  guessId: z.number(),
  rowIndex: z.number(),
  guess: z.string(),
  evaluation: z.array(letterEvaluation),
  isComplete: z.boolean(),
  isWin: z.boolean(),
});

export const api = {
  wordle: {
    createGame: {
      method: "POST" as const,
      path: "/api/wordle/games",
      input: createGameInput,
      responses: {
        201: createGameResponse,
        400: errorSchemas.validation,
      },
    },
    getGame: {
      method: "GET" as const,
      path: "/api/wordle/games/:id",
      responses: {
        200: getGameResponse,
        404: errorSchemas.notFound,
      },
    },
    submitGuess: {
      method: "POST" as const,
      path: "/api/wordle/games/:id/guesses",
      input: submitGuessInput,
      responses: {
        201: submitGuessResponse,
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
        409: errorSchemas.conflict,
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url = url.replace(`:${key}`, String(value));
    }
  }
  return url;
}

export type CreateGameInput = z.infer<typeof api.wordle.createGame.input>;
export type SubmitGuessInput = z.infer<typeof api.wordle.submitGuess.input>;
export type ValidationError = z.infer<typeof errorSchemas.validation>;
export type NotFoundError = z.infer<typeof errorSchemas.notFound>;
export type ConflictError = z.infer<typeof errorSchemas.conflict>;
