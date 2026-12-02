import { describe, expect, it, vi } from "vitest";
import { readBodyAsBlob, sendApiRequest } from "../../../src/api/http";
import {
  abortedByTimeout,
  fetchUntilAborted,
  requestHeaderOf,
  requestInitOf,
  requestUrlOf,
  stubFetch,
  stubFetchRejection,
  stubFetchResponse,
  textResponse,
  timeoutError,
} from "../../helpers/unit-http";

const BASE_URL = "http://localhost:3000";

const GET_REQUEST = { path: "/v1/themes", method: "GET", body: null, timeoutMs: 1_000 } as const;

const POST_REQUEST = {
  path: "/v1/convert",
  method: "POST",
  body: '{"markdown":"# Title"}',
  timeoutMs: 1_000,
} as const;

describe("sendApiRequest", () => {
  it("returns the response of fetch", async () => {
    const response = textResponse("{}", 200);
    stubFetchResponse(response);
    const outcome = await sendApiRequest(BASE_URL, GET_REQUEST);
    expect(outcome.kind === "response" ? outcome.response : null).toBe(response);
  });

  it("returns a response outside 2xx as a response", async () => {
    stubFetchResponse(textResponse("", 503));
    const outcome = await sendApiRequest(BASE_URL, GET_REQUEST);
    expect(outcome.kind === "response" ? outcome.response.status : null).toBe(503);
  });

  it("joins the base URL and the path", async () => {
    const fetchMock = stubFetchResponse(textResponse("{}", 200));
    await sendApiRequest(BASE_URL, GET_REQUEST);
    expect(requestUrlOf(fetchMock)).toBe("http://localhost:3000/v1/themes");
  });

  it("sends a GET without credentials, without body and without Content-Type", async () => {
    const fetchMock = stubFetchResponse(textResponse("{}", 200));
    await sendApiRequest(BASE_URL, GET_REQUEST);
    const init = requestInitOf(fetchMock);
    expect(init).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "default",
      body: null,
    });
    expect(requestHeaderOf(init, "Content-Type")).toBeNull();
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends a POST with its JSON body, Content-Type, credentials omit and cache no-store", async () => {
    const fetchMock = stubFetchResponse(textResponse("", 200));
    await sendApiRequest(BASE_URL, POST_REQUEST);
    const init = requestInitOf(fetchMock);
    expect(init).toMatchObject({
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      body: '{"markdown":"# Title"}',
    });
    expect(requestHeaderOf(init, "Content-Type")).toBe("application/json");
  });

  it("sends no custom request header", async () => {
    const fetchMock = stubFetchResponse(textResponse("", 200));
    await sendApiRequest(BASE_URL, POST_REQUEST);
    const names = Array.from(new Headers(requestInitOf(fetchMock).headers).keys());
    expect(names.map((name) => name.toLowerCase())).toStrictEqual(["content-type"]);
  });

  it("arms the timeout with the timeout of the request", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    stubFetchResponse(textResponse("", 200));
    await sendApiRequest(BASE_URL, { ...GET_REQUEST, timeoutMs: 1_234 });
    expect(timeoutSpy).toHaveBeenCalledWith(1_234);
  });

  it("classifies an elapsed timeout as timeout", async () => {
    stubFetch(fetchUntilAborted);
    await expect(sendApiRequest(BASE_URL, { ...GET_REQUEST, timeoutMs: 5 })).resolves.toStrictEqual(
      { kind: "timeout" },
    );
  });

  it("classifies a fetch rejection as network", async () => {
    stubFetchRejection(new TypeError("Failed to fetch"));
    await expect(sendApiRequest(BASE_URL, GET_REQUEST)).resolves.toStrictEqual({ kind: "network" });
  });

  it("classifies an abort that is not a timeout as network", async () => {
    stubFetchRejection(new DOMException("The user aborted a request.", "AbortError"));
    await expect(sendApiRequest(BASE_URL, GET_REQUEST)).resolves.toStrictEqual({ kind: "network" });
  });

  it("classifies an elapsed timeout rejected with AbortError as timeout, as WebKit does", async () => {
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(abortedByTimeout());
    stubFetchRejection(new DOMException("Fetch is aborted", "AbortError"));
    await expect(sendApiRequest(BASE_URL, GET_REQUEST)).resolves.toStrictEqual({ kind: "timeout" });
  });

  it("hands the timeout signal over with the response", async () => {
    stubFetchResponse(textResponse("", 200));
    const outcome = await sendApiRequest(BASE_URL, GET_REQUEST);
    expect(outcome.kind === "response" ? outcome.signal : null).toBeInstanceOf(AbortSignal);
  });
});

describe("readBodyAsBlob", () => {
  const pendingSignal = (): AbortSignal => new AbortController().signal;

  it("reads the body as a Blob", async () => {
    const result = await readBodyAsBlob(textResponse("binary", 200), pendingSignal());
    expect(result.ok ? await result.blob.text() : null).toBe("binary");
  });

  it("reports a timeout while reading the body", async () => {
    const response = textResponse("binary", 200);
    vi.spyOn(response, "blob").mockRejectedValue(timeoutError());
    await expect(readBodyAsBlob(response, pendingSignal())).resolves.toStrictEqual({
      ok: false,
      timedOut: true,
    });
  });

  it("reports a timeout when the signal fired, whatever the error name", async () => {
    const response = textResponse("binary", 200);
    vi.spyOn(response, "blob").mockRejectedValue(
      new DOMException("Fetch is aborted", "AbortError"),
    );
    await expect(readBodyAsBlob(response, abortedByTimeout())).resolves.toStrictEqual({
      ok: false,
      timedOut: true,
    });
  });

  it("reports another failure while reading the body", async () => {
    const response = textResponse("binary", 200);
    vi.spyOn(response, "blob").mockRejectedValue(new TypeError("Network connection lost."));
    await expect(readBodyAsBlob(response, pendingSignal())).resolves.toStrictEqual({
      ok: false,
      timedOut: false,
    });
  });
});
