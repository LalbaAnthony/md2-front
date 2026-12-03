import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const ROOT = resolve(import.meta.dirname, "..");
const PUBLIC_DIRECTORY = resolve(ROOT, "public");
const FAVICON_PATH = resolve(PUBLIC_DIRECTORY, "favicon.svg");
const STYLESHEET_PATH = resolve(ROOT, "src", "styles", "main.css");

const VIEW_BOX_SIZE = 32;
const TILE_RADIUS = 6;
const MASKABLE_GLYPH_SCALE = 0.8;
const SOCIAL_WIDTH = 1200;
const SOCIAL_HEIGHT = 630;
const SOCIAL_TAGLINE = "Convert Markdown into styled Word documents.";
const SOCIAL_HOST = "md2.dev-it.app";

const GLYPH_PATTERN = /<path d="([^"]+)" fill="(#[0-9a-f]{6})"\/>/g;
const TILE_PATTERN = /<rect\b[^>]*\bfill="(#[0-9a-f]{6})"/;

const readFavicon = () => {
  const svg = readFileSync(FAVICON_PATH, "utf8");
  const tile = TILE_PATTERN.exec(svg)?.[1];
  const glyphs = Array.from(svg.matchAll(GLYPH_PATTERN), (match) => ({
    d: match[1],
    fill: match[2],
  }));
  if (tile === undefined || glyphs.length === 0) {
    throw new Error(`${FAVICON_PATH} does not hold a filled tile and its glyph paths.`);
  }
  return { tile, glyphs };
};

const readLightToken = (stylesheet, name) => {
  const value = new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(stylesheet)?.[1];
  if (value === undefined) {
    throw new Error(`${STYLESHEET_PATH} declares no hex value for --color-${name}.`);
  }
  return value;
};

const markSvg = ({ tile, glyphs }, { size, rounded, glyphScale }) => {
  const centre = VIEW_BOX_SIZE / 2;
  const radius = rounded ? TILE_RADIUS : 0;
  const paths = glyphs.map((glyph) => `<path d="${glyph.d}" fill="${glyph.fill}"/>`).join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" style="flex:none;display:block" viewBox="0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}">`,
    `<rect width="${VIEW_BOX_SIZE}" height="${VIEW_BOX_SIZE}" rx="${radius}" fill="${tile}"/>`,
    `<g transform="translate(${centre} ${centre}) scale(${glyphScale}) translate(-${centre} -${centre})">${paths}</g>`,
    "</svg>",
  ].join("");
};

const iconPage = (svg) =>
  `<!doctype html><html><body style="margin:0;background:transparent;line-height:0">${svg}</body></html>`;

const socialPage = (mark, colors) => `<!doctype html>
<html>
<body style="margin:0">
<div style="box-sizing:border-box;width:${SOCIAL_WIDTH}px;height:${SOCIAL_HEIGHT}px;display:flex;align-items:center;gap:64px;padding:0 112px;background:${colors.surface};font-family:ui-sans-serif, system-ui, sans-serif">
${mark}
<div>
<p style="margin:0;font-size:60px;line-height:1.15;font-weight:600;color:${colors.text}">${SOCIAL_TAGLINE}</p>
<p style="margin:24px 0 0;font-size:32px;line-height:1.25;color:${colors.muted}">${SOCIAL_HOST}</p>
</div>
</div>
</body>
</html>`;

const ICONS = [
  { file: "apple-touch-icon.png", size: 180, rounded: false, glyphScale: 1 },
  { file: "icon-192.png", size: 192, rounded: true, glyphScale: 1 },
  { file: "icon-512.png", size: 512, rounded: true, glyphScale: 1 },
  { file: "icon-maskable-512.png", size: 512, rounded: false, glyphScale: MASKABLE_GLYPH_SCALE },
];

const render = async (browser, { width, height, html, file }) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    await page.setContent(html);
    const image = await page.screenshot({ type: "png", omitBackground: true });
    writeFileSync(resolve(PUBLIC_DIRECTORY, file), image);
  } finally {
    await page.close();
  }
};

const main = async () => {
  const favicon = readFavicon();
  const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
  const colors = {
    surface: readLightToken(stylesheet, "surface"),
    text: readLightToken(stylesheet, "text"),
    muted: readLightToken(stylesheet, "text-muted"),
  };
  const browser = await chromium.launch();
  try {
    for (const icon of ICONS) {
      await render(browser, {
        width: icon.size,
        height: icon.size,
        html: iconPage(markSvg(favicon, icon)),
        file: icon.file,
      });
    }
    const socialMark = markSvg(favicon, { size: 224, rounded: true, glyphScale: 1 });
    await render(browser, {
      width: SOCIAL_WIDTH,
      height: SOCIAL_HEIGHT,
      html: socialPage(socialMark, colors),
      file: "og-image.png",
    });
  } finally {
    await browser.close();
  }
};

await main();
