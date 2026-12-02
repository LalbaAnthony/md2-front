import { describe, expect, it } from "vitest";
import { decodeUtf8Text } from "../../../src/import/text";

const BOM = [0xef, 0xbb, 0xbf];

const encode = (text: string): number[] => Array.from(new TextEncoder().encode(text));

const bytes = (values: readonly number[]): Uint8Array<ArrayBuffer> => new Uint8Array(values);

describe("decodeUtf8Text", () => {
  it("decodes UTF-8 text", () => {
    expect(decodeUtf8Text(bytes(encode("# Résumé\n\n日本語 \u{1D11E}")))).toBe(
      "# Résumé\n\n日本語 \u{1D11E}",
    );
  });

  it("decodes an ArrayBuffer", () => {
    expect(decodeUtf8Text(bytes(encode("plain")).buffer)).toBe("plain");
  });

  it("decodes an empty input as empty text", () => {
    expect(decodeUtf8Text(bytes([]))).toBe("");
  });

  it("removes a leading byte order mark", () => {
    expect(decodeUtf8Text(bytes([...BOM, ...encode("# Title")]))).toBe("# Title");
  });

  it("removes only the first byte order mark", () => {
    expect(decodeUtf8Text(bytes([...BOM, ...BOM, ...encode("x")]))).toBe("﻿x");
  });

  it("keeps a byte order mark that is not leading", () => {
    expect(decodeUtf8Text(bytes([...encode("a"), ...BOM]))).toBe("a﻿");
  });

  it("decodes a lone byte order mark as empty text", () => {
    expect(decodeUtf8Text(bytes(BOM))).toBe("");
  });

  it.each([
    { name: "an invalid byte", values: [0x61, 0xff, 0x62] },
    { name: "a truncated sequence", values: [0x61, 0xc3] },
    { name: "an overlong encoding", values: [0xc0, 0xaf] },
    { name: "an encoded surrogate", values: [0xed, 0xa0, 0x80] },
    { name: "Latin-1 text", values: [0x63, 0x61, 0x66, 0xe9] },
  ])("returns null for invalid UTF-8: $name", ({ values }) => {
    expect(decodeUtf8Text(bytes(values))).toBeNull();
  });

  it("returns null for text containing NUL", () => {
    expect(decodeUtf8Text(bytes([0x61, 0x00, 0x62]))).toBeNull();
  });

  it("returns null for UTF-16 text, which contains NUL bytes", () => {
    expect(decodeUtf8Text(bytes([0xff, 0xfe, 0x61, 0x00]))).toBeNull();
    expect(decodeUtf8Text(bytes([0x61, 0x00, 0x62, 0x00]))).toBeNull();
  });
});
