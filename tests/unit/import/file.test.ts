import { describe, expect, it, vi } from "vitest";
import { readMarkdownFile } from "../../../src/import/file";

const LIMIT_BYTES = 16;

const textFile = (content: string, name = "notes.md"): File =>
  new File([content], name, { type: "text/markdown" });

const binaryFile = (values: readonly number[], name = "notes.md"): File =>
  new File([new Uint8Array(values)], name);

describe("readMarkdownFile", () => {
  it("reads one UTF-8 file", async () => {
    await expect(readMarkdownFile([textFile("# Résumé")], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: true,
      text: "# Résumé",
      name: "notes.md",
    });
  });

  it("accepts an empty file", async () => {
    await expect(readMarkdownFile([textFile("", "empty.md")], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: true,
      text: "",
      name: "empty.md",
    });
  });

  it("removes a leading byte order mark", async () => {
    await expect(
      readMarkdownFile([binaryFile([0xef, 0xbb, 0xbf, 0x23])], LIMIT_BYTES),
    ).resolves.toMatchObject({ ok: true, text: "#" });
  });

  it("accepts a file exactly at the limit", async () => {
    await expect(
      readMarkdownFile([textFile("x".repeat(LIMIT_BYTES))], LIMIT_BYTES),
    ).resolves.toMatchObject({ ok: true });
  });

  it("refuses several files", async () => {
    await expect(
      readMarkdownFile([textFile("a", "a.md"), textFile("b", "b.md")], LIMIT_BYTES),
    ).resolves.toStrictEqual({ ok: false, reason: "several-files" });
  });

  it("refuses an empty selection", async () => {
    await expect(readMarkdownFile([], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: false,
      reason: "several-files",
    });
  });

  it("refuses a file above the limit before reading it", async () => {
    const file = textFile("x".repeat(LIMIT_BYTES + 1));
    const readSpy = vi.spyOn(file, "arrayBuffer");
    await expect(readMarkdownFile([file], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: false,
      reason: "too-large",
    });
    expect(readSpy).not.toHaveBeenCalled();
  });

  it("refuses a file that is not UTF-8", async () => {
    await expect(readMarkdownFile([binaryFile([0x63, 0xe9])], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: false,
      reason: "not-text",
    });
  });

  it("refuses a file containing NUL", async () => {
    await expect(readMarkdownFile([binaryFile([0x61, 0x00])], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: false,
      reason: "not-text",
    });
  });

  it("refuses a file that cannot be read", async () => {
    const file = textFile("# Title");
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(new DOMException("Gone.", "NotReadableError"));
    await expect(readMarkdownFile([file], LIMIT_BYTES)).resolves.toStrictEqual({
      ok: false,
      reason: "not-text",
    });
  });
});
