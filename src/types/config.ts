export interface AppConfig {
  readonly apiBaseUrl: string;
  readonly maxRequestBytes: number;
  readonly appCommit: string;
  readonly appVersion: string;
}

export type ConfigReadResult =
  | { readonly ok: true; readonly config: AppConfig }
  | { readonly ok: false; readonly issues: readonly string[] };
