export type FileImportFailure = "several-files" | "too-large" | "not-text";

export type FileImportResult =
  | { readonly ok: true; readonly text: string; readonly name: string }
  | { readonly ok: false; readonly reason: FileImportFailure };

export type UrlInputResult =
  | { readonly ok: true; readonly url: URL }
  | { readonly ok: false; readonly reason: "invalid" | "not-https" };

export type RemoteImportFailure =
  | { readonly kind: "network" }
  | { readonly kind: "timeout" }
  | { readonly kind: "status"; readonly status: number }
  | { readonly kind: "too-large" }
  | { readonly kind: "not-text" };

export type RemoteImportResult =
  | { readonly ok: true; readonly text: string; readonly fetchedUrl: URL }
  | { readonly ok: false; readonly failure: RemoteImportFailure };

export interface RemoteFetchOptions {
  readonly limitBytes: number;
  readonly timeoutMs: number;
}

export type UrlImportOutcome =
  { readonly ok: true } | { readonly ok: false; readonly message: string };
