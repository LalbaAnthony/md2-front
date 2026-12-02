export interface PendingReplacement {
  readonly text: string;
  readonly sourceName: string;
  readonly statusName: string;
}

export type ReplacementOutcome = "replaced" | "awaiting-confirmation";
