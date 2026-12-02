import type { ApiRequest, BlobReadResult, HttpOutcome } from "../types/api";

const TIMEOUT_ERROR_NAME = "TimeoutError";

export const sendApiRequest = async (
  baseUrl: string,
  request: ApiRequest,
): Promise<HttpOutcome> => {
  const headers = new Headers();
  if (request.body !== null) {
    headers.set("Content-Type", "application/json");
  }
  const signal = AbortSignal.timeout(request.timeoutMs);
  try {
    const response = await fetch(`${baseUrl}${request.path}`, {
      method: request.method,
      headers,
      body: request.body,
      credentials: "omit",
      cache: request.method === "POST" ? "no-store" : "default",
      signal,
    });
    return { kind: "response", response, signal };
  } catch (error) {
    const timedOut =
      signal.aborted || (error instanceof DOMException && error.name === TIMEOUT_ERROR_NAME);
    return timedOut ? { kind: "timeout" } : { kind: "network" };
  }
};

export const readBodyAsBlob = async (
  response: Response,
  signal: AbortSignal,
): Promise<BlobReadResult> => {
  try {
    return { ok: true, blob: await response.blob() };
  } catch (error) {
    const timedOut =
      signal.aborted || (error instanceof DOMException && error.name === TIMEOUT_ERROR_NAME);
    return { ok: false, timedOut };
  }
};
