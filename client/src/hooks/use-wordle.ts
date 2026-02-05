import { useMutation, useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  CreateGameInput,
  CreateGameResponse,
  GetGameResponse,
  SubmitGuessInput,
  SubmitGuessResponse,
} from "@shared/routes";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useCreateGame() {
  return useMutation({
    mutationFn: async (input?: CreateGameInput) => {
      const validated = api.wordle.createGame.input.parse(input);
      const res = await apiRequest(
        api.wordle.createGame.method,
        api.wordle.createGame.path,
        validated ?? {},
      );

      const json = await res.json();
      const created: CreateGameResponse = parseWithLogging(
        api.wordle.createGame.responses[201],
        json,
        "wordle.createGame.201",
      );

      return created;
    },
  });
}

export function useGame(id: number | null) {
  return useQuery({
    queryKey: [api.wordle.getGame.path, id],
    enabled: typeof id === "number" && Number.isFinite(id),
    queryFn: async () => {
      const url = buildUrl(api.wordle.getGame.path, { id: id as number });
      const res = await fetch(url, { credentials: "include" });

      if (res.status === 404) return null;

      if (!res.ok) throw new Error("Failed to fetch game");

      const json = await res.json();
      return parseWithLogging(api.wordle.getGame.responses[200], json, "wordle.getGame.200");
    },
  });
}

export function useSubmitGuess() {
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: number } & SubmitGuessInput) => {
      const validated = api.wordle.submitGuess.input.parse(body);
      const url = buildUrl(api.wordle.submitGuess.path, { id });

      const res = await apiRequest(api.wordle.submitGuess.method, url, validated);

      const json = await res.json();
      const created: SubmitGuessResponse = parseWithLogging(
        api.wordle.submitGuess.responses[201],
        json,
        "wordle.submitGuess.201",
      );

      return created;
    },
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: [api.wordle.getGame.path, variables.id] });
    },
  });
}
