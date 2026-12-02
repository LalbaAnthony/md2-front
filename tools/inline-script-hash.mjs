import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";

const INLINE_SCRIPT_PATTERN = /<script>([\s\S]*?)<\/script>/gu;

export const extractInlineScripts = (html) =>
  Array.from(html.matchAll(INLINE_SCRIPT_PATTERN), (match) => match[1] ?? "");

export const cspHashOf = (scriptText) =>
  `sha256-${createHash("sha256").update(scriptText, "utf8").digest("base64")}`;

const main = () => {
  const [, , htmlPath = "index.html"] = process.argv;
  for (const script of extractInlineScripts(readFileSync(htmlPath, "utf8"))) {
    process.stdout.write(`'${cspHashOf(script)}'\n`);
  }
};

if (process.argv[1] !== undefined && import.meta.filename === process.argv[1]) {
  main();
}
