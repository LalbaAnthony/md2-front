import { afterEach, describe, expect, it } from "vitest";
import { CSP_NONCE_PLACEHOLDER } from "../../../src/constants";
import { parseCspNonce, readCspNonce } from "../../../src/validation/csp-nonce";
import { appendCspNonceMeta } from "../../helpers/unit-dom";

const NGINX_REQUEST_ID = "4f2a9c1be07d43e58a6b0c9d1e2f3a4b";
const BASE64_NONCE = "rT3x/Kq+8wZ1mN0pQ7sV2A==";

afterEach(() => {
  document.head.replaceChildren();
});

describe("parseCspNonce", () => {
  it.each([NGINX_REQUEST_ID, BASE64_NONCE, "abc_DEF-123"])("keeps the nonce %s", (nonce) => {
    expect(parseCspNonce(nonce)).toBe(nonce);
  });

  it("rejects the placeholder nginx did not replace", () => {
    expect(parseCspNonce(CSP_NONCE_PLACEHOLDER)).toBeNull();
  });

  it.each(["", "two words", "nonce'quote", "a=b", "x;y"])("rejects %j", (nonce) => {
    expect(parseCspNonce(nonce)).toBeNull();
  });

  it.each([undefined, null, 42])("rejects the non-string %j", (raw) => {
    expect(parseCspNonce(raw)).toBeNull();
  });
});

describe("readCspNonce", () => {
  it("reads the nonce property of the csp-nonce meta element", () => {
    appendCspNonceMeta(NGINX_REQUEST_ID);
    expect(readCspNonce(document)).toBe(NGINX_REQUEST_ID);
  });

  it("returns null when the document has no csp-nonce meta element", () => {
    expect(readCspNonce(document)).toBeNull();
  });

  it("returns null in development, where the placeholder stays", () => {
    appendCspNonceMeta(CSP_NONCE_PLACEHOLDER);
    expect(readCspNonce(document)).toBeNull();
  });
});
