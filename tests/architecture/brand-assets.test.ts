import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../../public/manifest.json";
import { BRAND_MARK_DIGIT_PATH, BRAND_MARK_LETTER_PATH } from "../../src/constants";
import { readRepositoryFile, REPOSITORY_ROOT } from "../helpers/source-files";

const PNG_SIGNATURE = "89504e470d0a1a0a";
const SIZES_PATTERN = /^(\d+)x(\d+)$/;
const GLYPH_PATTERN = /<path d="([^"]+)" fill="(#[0-9a-f]{6})"\/>/g;
const TILE_FILL_PATTERN = /<rect\b[^>]*\bfill="(#[0-9a-f]{6})"/;
const LINKED_PATH_PATTERN = /<link rel="(?:icon|apple-touch-icon|manifest)" href="\/([^"]+)"/g;
const SOCIAL_IMAGE_PATTERN = /property="og:image" content="https:\/\/md2\.dev-it\.app\/([^"]+)"/;

const favicon = readRepositoryFile("public/favicon.svg").text;
const indexHtml = readRepositoryFile("index.html").text;
const stylesheet = readRepositoryFile("src/styles/main.css").text;

const lightToken = (name: string): string | undefined =>
  new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(stylesheet)?.[1];

const pngSize = (publicPath: string): { width: number; height: number } => {
  const bytes = readFileSync(join(REPOSITORY_ROOT, "public", publicPath));
  expect(bytes.subarray(0, 8).toString("hex")).toBe(PNG_SIGNATURE);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

const metaContent = (property: string): string | undefined =>
  new RegExp(`property="${property}" content="([^"]+)"`).exec(indexHtml)?.[1];

describe("brand assets (ADR 0004)", () => {
  it("draws the brand mark with the glyphs of the favicon", () => {
    const glyphs = Array.from(favicon.matchAll(GLYPH_PATTERN), (match) => match[1]);
    expect(glyphs).toEqual([BRAND_MARK_LETTER_PATH, BRAND_MARK_DIGIT_PATH]);
  });

  it("colours the favicon with the light brand tokens", () => {
    const fills = Array.from(favicon.matchAll(GLYPH_PATTERN), (match) => match[2]);
    expect(TILE_FILL_PATTERN.exec(favicon)?.[1]).toBe(lightToken("brand-tile"));
    expect(fills).toEqual([lightToken("brand-letter"), lightToken("brand-digit")]);
  });

  it("links from index.html only files that exist in public/", () => {
    const linked = Array.from(indexHtml.matchAll(LINKED_PATH_PATTERN), (match) => match[1]);
    expect(linked).toEqual(["favicon.svg", "apple-touch-icon.png", "manifest.json"]);
    for (const path of linked) {
      expect(readRepositoryFile(join("public", path ?? "")).text.length).toBeGreaterThan(0);
    }
  });

  it("ships a 180 px apple touch icon", () => {
    expect(pngSize("apple-touch-icon.png")).toEqual({ width: 180, height: 180 });
  });

  it("lists manifest icons whose PNG matches the declared size", () => {
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      const sizes = SIZES_PATTERN.exec(icon.sizes);
      expect(icon.type).toBe("image/png");
      expect(pngSize(icon.src.replace(/^\//, ""))).toEqual({
        width: Number(sizes?.[1]),
        height: Number(sizes?.[2]),
      });
    }
  });

  it("declares the size of the social preview image it ships", () => {
    const image = SOCIAL_IMAGE_PATTERN.exec(indexHtml)?.[1];
    expect(image).toBe("og-image.png");
    expect(pngSize(image ?? "")).toEqual({
      width: Number(metaContent("og:image:width")),
      height: Number(metaContent("og:image:height")),
    });
  });
});
