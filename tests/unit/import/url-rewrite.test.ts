import { describe, expect, it } from "vitest";
import {
  describeFetchedUrl,
  parseImportUrl,
  rewriteToRawUrl,
} from "../../../src/import/url-rewrite";

const rewrite = (input: string): string => rewriteToRawUrl(new URL(input)).href;

describe("parseImportUrl", () => {
  it("accepts a trimmed https URL", () => {
    const result = parseImportUrl("  https://example.com/notes.md \n");
    expect(result.ok ? result.url.href : null).toBe("https://example.com/notes.md");
  });

  it.each(["", "   ", "example.com/notes.md", "notes.md", "https://", "//example.com/notes.md"])(
    "rejects %j as invalid",
    (input) => {
      expect(parseImportUrl(input)).toStrictEqual({ ok: false, reason: "invalid" });
    },
  );

  it.each([
    "http://example.com/notes.md",
    "ftp://example.com/notes.md",
    "file:///home/user/notes.md",
    "javascript:alert(1)",
    "data:text/plain,hello",
  ])("rejects %j as not https", (input) => {
    expect(parseImportUrl(input)).toStrictEqual({ ok: false, reason: "not-https" });
  });
});

describe("rewriteToRawUrl, rows of section 7.8", () => {
  it("rewrites a GitHub blob page to raw.githubusercontent.com", () => {
    expect(rewrite("https://github.com/owner/repo/blob/main/README.md")).toBe(
      "https://raw.githubusercontent.com/owner/repo/main/README.md",
    );
  });

  it("keeps the nested path of a GitHub blob page", () => {
    expect(rewrite("https://github.com/owner/repo/blob/v1.2.0/docs/guide/intro.md")).toBe(
      "https://raw.githubusercontent.com/owner/repo/v1.2.0/docs/guide/intro.md",
    );
  });

  it("rewrites a gist page to its raw content", () => {
    expect(rewrite("https://gist.github.com/user/0123456789abcdef")).toBe(
      "https://gist.githubusercontent.com/user/0123456789abcdef/raw",
    );
  });

  it("rewrites a GitLab blob page to its raw content", () => {
    expect(rewrite("https://gitlab.com/group/project/-/blob/main/README.md")).toBe(
      "https://gitlab.com/group/project/-/raw/main/README.md",
    );
  });

  it("rewrites a GitLab blob page under nested namespaces", () => {
    expect(rewrite("https://gitlab.com/group/subgroup/team/project/-/blob/main/docs/a.md")).toBe(
      "https://gitlab.com/group/subgroup/team/project/-/raw/main/docs/a.md",
    );
  });
});

describe("rewriteToRawUrl, query and fragment", () => {
  it("drops the query and the fragment of a GitHub page", () => {
    expect(rewrite("https://github.com/owner/repo/blob/main/README.md?plain=1#L10")).toBe(
      "https://raw.githubusercontent.com/owner/repo/main/README.md",
    );
  });

  it("drops the query and the fragment of a gist page", () => {
    expect(rewrite("https://gist.github.com/user/abc123?tab=files#file-notes-md")).toBe(
      "https://gist.githubusercontent.com/user/abc123/raw",
    );
  });

  it("drops the query and the fragment of a GitLab page", () => {
    expect(
      rewrite("https://gitlab.com/group/project/-/blob/main/README.md?ref_type=heads#L3"),
    ).toBe("https://gitlab.com/group/project/-/raw/main/README.md");
  });
});

describe("rewriteToRawUrl, untouched URLs", () => {
  it.each([
    "https://example.com/notes.md?version=2#top",
    "https://raw.githubusercontent.com/owner/repo/main/README.md",
    "https://www.github.com/owner/repo/blob/main/README.md",
    "https://github.com/",
    "https://github.com/owner/repo",
    "https://github.com/owner/repo/tree/main/docs",
    "https://github.com/owner/repo/blob/main",
    "https://github.com/owner/repo/blob/main/README.md/",
    "https://github.com/owner//blob/main/README.md",
    "https://gist.github.com/user",
    "https://gist.github.com/user/abc123/revisions",
    "https://gitlab.com/group/project/blob/main/README.md",
    "https://gitlab.com/project/-/blob/main/README.md",
    "https://gitlab.com/group/project/-/tree/main/docs",
    "https://gitlab.com/group/project/-/blob/main",
    "https://github.com:8443/owner/repo/blob/main/README.md",
  ])("fetches %s as typed", (input) => {
    expect(rewrite(input)).toBe(new URL(input).href);
  });

  it("returns the same URL object when nothing is rewritten", () => {
    const url = new URL("https://example.com/notes.md");
    expect(rewriteToRawUrl(url)).toBe(url);
  });
});

describe("describeFetchedUrl", () => {
  it("shows the fetched URL without its scheme", () => {
    expect(
      describeFetchedUrl(new URL("https://raw.githubusercontent.com/owner/repo/main/README.md")),
    ).toBe("raw.githubusercontent.com/owner/repo/main/README.md");
  });

  it("keeps the query string and the port, drops the fragment", () => {
    expect(describeFetchedUrl(new URL("https://example.com:8443/notes.md?v=2#top"))).toBe(
      "example.com:8443/notes.md?v=2",
    );
  });
});
