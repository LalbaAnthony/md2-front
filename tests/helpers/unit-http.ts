import { vi } from "vitest";
import type { Mock } from "vitest";

export const jsonResponse = (
  body: object,
  status: number,
  headers: Readonly<Record<string, string>> = {},
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

export const textResponse = (
  text: string,
  status: number,
  headers: Readonly<Record<string, string>> = {},
): Response => new Response(text, { status, headers });

export const stubFetch = (implementation: typeof fetch): Mock<typeof fetch> => {
  const fetchMock = vi.fn<typeof fetch>(implementation);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

export const stubFetchResponse = (response: Response): Mock<typeof fetch> =>
  stubFetch(() => Promise.resolve(response));

export const stubFetchRejection = (error: Error): Mock<typeof fetch> =>
  stubFetch(() => Promise.reject(error));

export const fetchUntilAborted: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    const signal = init?.signal;
    if (signal === undefined || signal === null) {
      reject(new TypeError("The request carries no abort signal."));
      return;
    }
    const rejectWithReason = (): void => {
      reject(
        signal.reason instanceof DOMException ? signal.reason : new TypeError("Aborted request."),
      );
    };
    if (signal.aborted) {
      rejectWithReason();
      return;
    }
    signal.addEventListener("abort", rejectWithReason, { once: true });
  });

export const timeoutError = (): DOMException =>
  new DOMException("The operation timed out.", "TimeoutError");

export const abortedByTimeout = (): AbortSignal => {
  const controller = new AbortController();
  controller.abort(timeoutError());
  return controller.signal;
};

export const requestInitOf = (fetchMock: Mock<typeof fetch>, callIndex = 0): RequestInit => {
  const init = fetchMock.mock.calls[callIndex]?.[1];
  if (init === undefined) {
    throw new Error("fetch was not called with a RequestInit.");
  }
  return init;
};

export const requestUrlOf = (fetchMock: Mock<typeof fetch>, callIndex = 0): string => {
  const input = fetchMock.mock.calls[callIndex]?.[0];
  if (input === undefined) {
    throw new Error("fetch was not called.");
  }
  return input instanceof Request ? input.url : String(input);
};

export const requestHeaderOf = (init: RequestInit, name: string): string | null =>
  new Headers(init.headers).get(name);

export const byteStream = (chunks: readonly (readonly number[])[]): ReadableStream<Uint8Array> =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new Uint8Array(chunk));
      }
      controller.close();
    },
  });
