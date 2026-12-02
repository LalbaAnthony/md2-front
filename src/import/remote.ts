import type { RemoteFetchOptions, RemoteImportResult } from "../types/import";
import { decodeUtf8Text } from "./text";

const TIMEOUT_ERROR_NAME = "TimeoutError";

const concatenate = (
  chunks: readonly Uint8Array[],
  totalBytes: number,
): Uint8Array<ArrayBuffer> => {
  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
};

const readCapped = async (
  body: ReadableStream<Uint8Array>,
  limitBytes: number,
): Promise<Uint8Array<ArrayBuffer> | null> => {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return concatenate(chunks, totalBytes);
    }
    totalBytes += value.byteLength;
    if (totalBytes > limitBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
};

export const fetchRemoteText = async (
  url: URL,
  options: RemoteFetchOptions,
): Promise<RemoteImportResult> => {
  const signal = AbortSignal.timeout(options.timeoutMs);
  try {
    const response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "follow",
      cache: "no-store",
      signal,
    });
    if (!response.ok) {
      return { ok: false, failure: { kind: "status", status: response.status } };
    }
    const bytes =
      response.body === null
        ? new Uint8Array()
        : await readCapped(response.body, options.limitBytes);
    if (bytes === null) {
      return { ok: false, failure: { kind: "too-large" } };
    }
    const text = decodeUtf8Text(bytes);
    return text === null
      ? { ok: false, failure: { kind: "not-text" } }
      : { ok: true, text, fetchedUrl: url };
  } catch (error) {
    const timedOut =
      signal.aborted || (error instanceof DOMException && error.name === TIMEOUT_ERROR_NAME);
    return { ok: false, failure: { kind: timedOut ? "timeout" : "network" } };
  }
};
