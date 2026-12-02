import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import ts from "typescript";
import type { ScriptBlock, SourceFile, Violation } from "../types/architecture";

export const REPOSITORY_ROOT = resolve(import.meta.dirname, "../..");

const SCRIPT_BLOCK_PATTERN = /<script\b[^>]*>([\s\S]*?)<\/script>/g;
const SCRIPT_EXTENSIONS: readonly string[] = [".ts", ".vue"];

const toPosix = (path: string): string => path.split(sep).join("/");

const readSourceFile = (absolutePath: string): SourceFile => ({
  path: toPosix(relative(REPOSITORY_ROOT, absolutePath)),
  text: readFileSync(absolutePath, "utf8"),
});

export const listFiles = (directory: string, extensions: readonly string[]): SourceFile[] => {
  const base = join(REPOSITORY_ROOT, directory);
  return readdirSync(base, { recursive: true, encoding: "utf8" })
    .map((entry) => join(base, entry))
    .filter(
      (absolutePath) =>
        statSync(absolutePath).isFile() &&
        extensions.some((extension) => absolutePath.endsWith(extension)),
    )
    .map(readSourceFile);
};

export const listScriptFiles = (directory: string): SourceFile[] =>
  listFiles(directory, SCRIPT_EXTENSIONS);

export const readRepositoryFile = (path: string): SourceFile =>
  readSourceFile(join(REPOSITORY_ROOT, path));

export const listRepositoryFiles = (): string[] =>
  execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: REPOSITORY_ROOT,
    encoding: "utf8",
  })
    .split("\0")
    .filter((path) => path.length > 0);

export const scriptBlocks = (file: SourceFile): ScriptBlock[] => {
  if (!file.path.endsWith(".vue")) {
    return [{ path: file.path, code: file.text }];
  }
  return Array.from(file.text.matchAll(SCRIPT_BLOCK_PATTERN), (match) => ({
    path: file.path,
    code: match[1] ?? "",
  }));
};

export const templateOf = (file: SourceFile): string => file.text.replace(SCRIPT_BLOCK_PATTERN, "");

export const parseScript = (block: ScriptBlock): ts.SourceFile =>
  ts.createSourceFile(block.path, block.code, ts.ScriptTarget.ES2024, true, ts.ScriptKind.TS);

export const forEachNode = (root: ts.Node, visitor: (node: ts.Node) => void): void => {
  const visit = (node: ts.Node): void => {
    visitor(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
};

export const commentRanges = (source: ts.SourceFile): ts.CommentRange[] => {
  const found = new Map<number, ts.CommentRange>();
  const collect = (ranges: ts.CommentRange[] | undefined): void => {
    for (const range of ranges ?? []) {
      found.set(range.pos, range);
    }
  };
  const visit = (node: ts.Node): void => {
    collect(ts.getLeadingCommentRanges(source.text, node.getFullStart()));
    collect(ts.getTrailingCommentRanges(source.text, node.getEnd()));
    for (const child of node.getChildren(source)) {
      visit(child);
    }
  };
  visit(source);
  return Array.from(found.values());
};

export const lineOf = (source: ts.SourceFile, position: number): number =>
  source.getLineAndCharacterOfPosition(position).line + 1;

export const describeViolations = (violations: readonly Violation[]): string[] =>
  violations.map((violation) => `${violation.path}: ${violation.detail}`);

export const isUnder = (path: string, directories: readonly string[]): boolean =>
  directories.some((directory) => path.startsWith(directory));
