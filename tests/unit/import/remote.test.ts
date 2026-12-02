import { describe, expect, it, vi } from "vitest";
import { fetchRemoteText } from "../../../src/import/remote";
import {
  abortedByTimeout,
  byteStream,
  fetchUntilAborted,
  requestInitOf,
  requestUrlOf,
  stubFetch,
  stubFetchRejection,
  stubFetchResponse,
  textResponse,
  timeoutError,
} from "../../helpers/unit-http";

const URL_TO_FETCH = new URL("https://raw.githubusercontent.com/owner/repo/main/README.md");

const OPTIONS = { limitBytes: 10, timeoutMs: 1_000 } as const;

const streamResponse = (stream: ReadableStream<Uint8Array>, status = 200): Response =>
  new Response(stream, { status });

describe("fetchRemoteText", () => {
  it("returns the text and the fetched URL", async () => {
    stubFetchResponse(textResponse("# Readme", 200));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: true,
      text: "# Readme",
      fetchedUrl: URL_TO_FETCH,
    });
  });

  it("joins the chunks of a streamed body", async () => {
    stubFetchResponse(streamResponse(byteStream([[0x23, 0x20], [0xc3], [0xa9, 0x21]])));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toMatchObject({
      ok: true,
      text: "# é!",
    });
  });

  it("fetches without credentials, referrer or cache, following redirects, with a timeout", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const fetchMock = stubFetchResponse(textResponse("# Readme", 200));
    await fetchRemoteText(URL_TO_FETCH, OPTIONS);
    expect(requestUrlOf(fetchMock)).toBe(URL_TO_FETCH.href);
    expect(requestInitOf(fetchMock)).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "follow",
      cache: "no-store",
    });
    expect(requestInitOf(fetchMock).signal).toBeInstanceOf(AbortSignal);
    expect(timeoutSpy).toHaveBeenCalledWith(1_000);
  });

  it("accepts an empty body", async () => {
    stubFetchResponse(textResponse("", 200));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toMatchObject({
      ok: true,
      text: "",
    });
  });

  it("accepts a body exactly at the limit", async () => {
    stubFetchResponse(
      streamResponse(
        byteStream([
          [0x61, 0x62, 0x63, 0x64, 0x65],
          [0x66, 0x67, 0x68, 0x69, 0x6a],
        ]),
      ),
    );
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toMatchObject({
      ok: true,
      text: "abcdefghij",
    });
  });

  it("aborts the streamed read as soon as the body exceeds the limit", async () => {
    let pulls = 0;
    let cancelled = false;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(6).fill(0x61));
      },
      cancel() {
        cancelled = true;
      },
    });
    stubFetchResponse(streamResponse(endless));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "too-large" },
    });
    expect(cancelled).toBe(true);
    expect(pulls).toBeLessThanOrEqual(3);
  });

  it("refuses a body one byte above the limit", async () => {
    stubFetchResponse(textResponse("x".repeat(11), 200));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "too-large" },
    });
  });

  it("reports a status outside 2xx without reading the body", async () => {
    stubFetchResponse(textResponse("Not Found", 404));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "status", status: 404 },
    });
  });

  it.each([301, 500, 503])("reports the status %i", async (status) => {
    stubFetchResponse(textResponse("", status));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "status", status },
    });
  });

  it("reports a body that is not UTF-8 text", async () => {
    stubFetchResponse(streamResponse(byteStream([[0x89, 0x50, 0x4e, 0x47]])));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "not-text" },
    });
  });

  it("reports a body containing NUL", async () => {
    stubFetchResponse(streamResponse(byteStream([[0x61, 0x00, 0x62]])));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "not-text" },
    });
  });

  it("reports a fetch rejection as network", async () => {
    stubFetchRejection(new TypeError("Failed to fetch"));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });

  it("reports an elapsed timeout", async () => {
    stubFetch(fetchUntilAborted);
    await expect(
      fetchRemoteText(URL_TO_FETCH, { ...OPTIONS, timeoutMs: 5 }),
    ).resolves.toStrictEqual({ ok: false, failure: { kind: "timeout" } });
  });

  it("reports a timeout when the elapsed timeout rejects with AbortError, as WebKit does", async () => {
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(abortedByTimeout());
    stubFetchRejection(new DOMException("Fetch is aborted", "AbortError"));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "timeout" },
    });
  });

  it("reports an AbortError before the timeout elapsed as network", async () => {
    stubFetchRejection(new DOMException("Fetch is aborted", "AbortError"));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });

  it("reports a timeout while the body streams", async () => {
    const stalled = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(timeoutError());
      },
    });
    stubFetchResponse(streamResponse(stalled));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "timeout" },
    });
  });

  it("reports a connection lost while the body streams as network", async () => {
    const broken = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([0x61]));
        controller.error(new TypeError("Connection reset."));
      },
    });
    stubFetchResponse(streamResponse(broken));
    await expect(fetchRemoteText(URL_TO_FETCH, OPTIONS)).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });
});
