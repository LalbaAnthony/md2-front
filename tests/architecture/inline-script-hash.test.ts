import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readRepositoryFile } from "../helpers/source-files";

const INLINE_SCRIPT_PATTERN = /<script>([\s\S]*?)<\/script>/g;
const CSP_HASH_PATTERN = /'(sha256-[A-Za-z0-9+/=]+)'/g;
const MAX_INLINE_SCRIPT_LINES = 10;

const inlineScripts = (): string[] =>
  Array.from(
    readRepositoryFile("index.html").text.matchAll(INLINE_SCRIPT_PATTERN),
    (match) => match[1] ?? "",
  );

const cspHashOf = (script: string): string =>
  `sha256-${createHash("sha256").update(script, "utf8").digest("base64")}`;

describe("inline appearance script of index.html", () => {
  it("is the only inline script and holds at most ten lines", () => {
    const scripts = inlineScripts();
    expect(scripts).toHaveLength(1);
    const lines = (scripts[0] ?? "").trim().split("\n");
    expect(lines.length).toBeLessThanOrEqual(MAX_INLINE_SCRIPT_LINES);
  });

  it("has the SHA-256 hash listed in every Content-Security-Policy of nginx.conf", () => {
    const expected = cspHashOf(inlineScripts()[0] ?? "");
    const listed = Array.from(
      readRepositoryFile("nginx.conf").text.matchAll(CSP_HASH_PATTERN),
      (match) => match[1],
    );
    expect(listed.length).toBeGreaterThan(0);
    expect(new Set(listed)).toEqual(new Set([expected]));
  });
});
