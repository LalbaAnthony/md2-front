export type SizeState = "normal" | "warning" | "over";

export interface InfoStatus {
  readonly kind: "info";
  readonly text: string;
}

export interface SuccessStatus {
  readonly kind: "success";
  readonly summary: string;
  readonly warningSentence: string | null;
  readonly limitationsAvailable: boolean;
}

export interface FailureStatus {
  readonly kind: "failure";
  readonly text: string;
  readonly requestId: string | null;
}

export type StatusMessage = InfoStatus | SuccessStatus | FailureStatus;

export interface ConvertAvailability {
  readonly enabled: boolean;
  readonly busy: boolean;
  readonly reason: string | null;
}

export interface SuccessSummaryInput {
  readonly formatLabel: string;
  readonly fileExtension: string;
  readonly durationMs: number | null;
  readonly warningCount: number | null;
}

export interface SizeCounterProps {
  readonly bytes: number;
  readonly limitBytes: number;
}

export interface ConvertActionProps {
  readonly availability: ConvertAvailability;
}

export interface ConvertActionEmits {
  (event: "convert"): void;
}

export interface ConversionStatusProps {
  readonly status: StatusMessage | null;
}

export interface ConversionStatusEmits {
  (event: "show-limitations"): void;
}
