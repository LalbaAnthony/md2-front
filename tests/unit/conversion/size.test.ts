import { describe, expect, it } from "vitest";
import {
  classifySize,
  formatBytes,
  measureRequestBytes,
  serializeRequestBody,
  utf8ByteLength,
} from "../../../src/conversion/size";

const LIMIT_BYTES = 2_000_000;

const bodyWith = (markdown: string): { markdown: string; theme: string; format: string } => ({
  markdown,
  theme: "default",
  format: "docx",
});

const EMPTY_BODY_BYTES = '{"markdown":"","theme":"default","format":"docx"}'.length;

const encodedLength = (text: string): number => new TextEncoder().encode(text).length;

describe("utf8ByteLength", () => {
  it("counts one byte per ASCII character", () => {
    expect(utf8ByteLength("")).toBe(0);
    expect(utf8ByteLength("Hello, world!")).toBe(13);
  });

  it.each([
    { name: "a two-byte character", text: "é", bytes: 2 },
    { name: "the last two-byte character", text: "߿", bytes: 2 },
    { name: "the first three-byte character", text: "ࠀ", bytes: 3 },
    { name: "a three-byte character", text: "€", bytes: 3 },
    { name: "a CJK character", text: "日", bytes: 3 },
    { name: "a four-byte character", text: "\u{1D11E}", bytes: 4 },
    { name: "a lone high surrogate", text: "\ud800", bytes: 3 },
    { name: "a lone high surrogate followed by ASCII", text: "\ud800a", bytes: 4 },
    { name: "a lone low surrogate", text: "\udc00", bytes: 3 },
  ])("counts $bytes bytes for $name", ({ text, bytes }) => {
    expect(utf8ByteLength(text)).toBe(bytes);
  });

  it("matches the length produced by TextEncoder on mixed text", () => {
    const text = "# Résumé\n\nPrix : 12 €, 日本語, \u{1D11E} and plain ASCII.";
    expect(utf8ByteLength(text)).toBe(encodedLength(text));
  });
});

describe("measureRequestBytes", () => {
  it("measures the serialized body", () => {
    expect(serializeRequestBody(bodyWith(""))).toBe(
      '{"markdown":"","theme":"default","format":"docx"}',
    );
    expect(measureRequestBytes(bodyWith(""))).toBe(EMPTY_BODY_BYTES);
  });

  it("counts ASCII markdown one byte per character", () => {
    expect(measureRequestBytes(bodyWith("abc"))).toBe(EMPTY_BODY_BYTES + 3);
  });

  it("counts multi-byte characters by their UTF-8 length", () => {
    expect(measureRequestBytes(bodyWith("é€\u{1D11E}"))).toBe(EMPTY_BODY_BYTES + 2 + 3 + 4);
  });

  it.each([
    { name: "a double quote", text: '"', bytes: 2 },
    { name: "a backslash", text: "\\", bytes: 2 },
    { name: "a line feed", text: "\n", bytes: 2 },
    { name: "a tab", text: "\t", bytes: 2 },
    { name: "a control character", text: "\u0001", bytes: 6 },
    { name: "a lone surrogate", text: "\ud800", bytes: 6 },
  ])("counts $name as its JSON escape of $bytes bytes", ({ text, bytes }) => {
    expect(measureRequestBytes(bodyWith(text))).toBe(EMPTY_BODY_BYTES + bytes);
  });

  it("matches the UTF-8 length of the body that would be sent", () => {
    const body = {
      ...bodyWith('# "Quoted"\n\n\tCafé \\ 日本'),
      metadata: { author: ["Zoë"] },
      options: { strict: true },
    };
    expect(measureRequestBytes(body)).toBe(encodedLength(serializeRequestBody(body)));
  });
});

describe("classifySize", () => {
  it("is normal below 90 % of the limit", () => {
    expect(classifySize(0, LIMIT_BYTES)).toBe("normal");
    expect(classifySize(1_799_999, LIMIT_BYTES)).toBe("normal");
  });

  it("warns from 90 % of the limit", () => {
    expect(classifySize(1_800_000, LIMIT_BYTES)).toBe("warning");
  });

  it("warns exactly at the limit", () => {
    expect(classifySize(LIMIT_BYTES, LIMIT_BYTES)).toBe("warning");
  });

  it("is over one byte above the limit", () => {
    expect(classifySize(LIMIT_BYTES + 1, LIMIT_BYTES)).toBe("over");
  });
});

describe("formatBytes", () => {
  it.each([
    { bytes: 0, text: "0 B" },
    { bytes: 999, text: "999 B" },
    { bytes: 1_000, text: "1 kB" },
    { bytes: 12_400, text: "12.4 kB" },
    { bytes: 12_430, text: "12.4 kB" },
    { bytes: 999_900, text: "999.9 kB" },
    { bytes: 999_950, text: "1 MB" },
    { bytes: 1_000_000, text: "1 MB" },
    { bytes: 1_234_567, text: "1.23 MB" },
    { bytes: 2_000_000, text: "2 MB" },
    { bytes: 12_345_678, text: "12.35 MB" },
    { bytes: 1_500_000_000, text: "1500 MB" },
  ])("formats $bytes bytes as $text", ({ bytes, text }) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});
