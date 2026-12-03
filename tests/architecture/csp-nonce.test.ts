import { describe, expect, it } from "vitest";
import { CSP_NONCE_PLACEHOLDER } from "../../src/constants";
import { readRepositoryFile } from "../helpers/source-files";

const CSP_HEADER_PATTERN = /add_header Content-Security-Policy "([^"]*)"/g;
const CSP_NONCE_META_PATTERN = /<meta property="csp-nonce"[^>]*>/g;
const INDEX_LOCATION_PATTERN = /location = \/index\.html \{([^}]*)\}/;
const STYLE_SOURCES = "style-src 'self' 'nonce-$request_id';";

const nginxConf = (): string => readRepositoryFile("nginx.conf").text;

describe("per-response style nonce", () => {
  it("is declared once in index.html, as the placeholder nginx replaces", () => {
    const html = readRepositoryFile("index.html").text;
    expect(html.match(CSP_NONCE_META_PATTERN)).toEqual([
      `<meta property="csp-nonce" nonce="${CSP_NONCE_PLACEHOLDER}" />`,
    ]);
    expect(html.split(CSP_NONCE_PLACEHOLDER)).toHaveLength(2);
  });

  it("is allowed for styles by every Content-Security-Policy of nginx.conf, all identical", () => {
    const policies = Array.from(nginxConf().matchAll(CSP_HEADER_PATTERN), (match) => match[1]);
    expect(policies.length).toBeGreaterThan(0);
    expect(new Set(policies).size).toBe(1);
    expect(policies[0]).toContain(STYLE_SOURCES);
  });

  it("is written into index.html by nginx, which sends no validator for it", () => {
    const block = INDEX_LOCATION_PATTERN.exec(nginxConf())?.[1] ?? "";
    expect(block).toContain(`sub_filter "${CSP_NONCE_PLACEHOLDER}" "$request_id";`);
    expect(block).toContain("etag off;");
    expect(block).toContain(`add_header Content-Security-Policy "`);
  });
});
