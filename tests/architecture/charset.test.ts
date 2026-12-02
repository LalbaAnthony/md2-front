import { readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { listRepositoryFiles, REPOSITORY_ROOT } from "../helpers/source-files";

const FORBIDDEN_PATTERN =
  /[\p{Emoji_Presentation}\u{1F1E6}-\u{1F1FF}\u{2013}\u{2014}]|\u{FE0F}|\u{200D}\p{Emoji}/u;
const BINARY_EXTENSIONS: readonly string[] = [".png", ".jpg", ".ico", ".docx", ".woff2"];
const MAX_INSPECTED_BYTES = 4_000_000;

const isInspectable = (path: string): boolean =>
  !BINARY_EXTENSIONS.includes(extname(path).toLowerCase()) &&
  statSync(join(REPOSITORY_ROOT, path)).size <= MAX_INSPECTED_BYTES;

describe("repository character set", () => {
  it("has no emoji, en dash or em dash in any tracked or pending file", () => {
    const offenders = listRepositoryFiles()
      .filter(isInspectable)
      .filter((path) => FORBIDDEN_PATTERN.test(readFileSync(join(REPOSITORY_ROOT, path), "utf8")));
    expect(offenders).toEqual([]);
  });
});
