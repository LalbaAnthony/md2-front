import type { z } from "zod";
import type { ErrorCode } from "../../src/types/api";

export interface ErrorFixtureBody {
  readonly error: {
    readonly code: string;
    readonly requestId: string;
  };
}

export interface ErrorFixture {
  readonly file: string;
  readonly body: ErrorFixtureBody;
  readonly code: ErrorCode;
  readonly status: number;
  readonly retryAfterSeconds: number | null;
}

export interface FixtureCheck {
  readonly file: string;
  readonly body: object;
  readonly schema: z.ZodType;
}
