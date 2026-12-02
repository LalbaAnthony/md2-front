import { z } from "zod";
import type { ApiErrorBody } from "../types/api";

const retryAfterSecondsSchema = z.number().int().nonnegative().optional().catch(undefined);

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string(),
    details: z.object({ retryAfterSeconds: retryAfterSecondsSchema }).optional().catch(undefined),
    requestId: z.string().min(1).optional().catch(undefined),
  }),
});

export const parseErrorBody = (raw: unknown): ApiErrorBody | null => {
  const parsed = apiErrorBodySchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const readErrorBody = async (response: Response): Promise<ApiErrorBody | null> => {
  try {
    const raw = (await response.json()) as unknown;
    return parseErrorBody(raw);
  } catch {
    return null;
  }
};
