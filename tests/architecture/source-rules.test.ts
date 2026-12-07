import { dirname, join, normalize, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  commentRanges,
  describeViolations,
  forEachNode,
  isUnder,
  lineOf,
  listFiles,
  listScriptFiles,
  parseScript,
  readRepositoryFile,
  scriptBlocks,
  templateOf,
} from "../helpers/source-files";
import type { SourceFile, Violation } from "../types/architecture";

const TYPE_DIRECTORIES: readonly string[] = ["src/types/", "tests/types/"];
const RENDERING_DIRECTORIES: readonly string[] = ["src/components/", "src/views/"];
const RENDERING_FORBIDDEN_TARGETS: readonly string[] = [
  "src/api/",
  "src/import/",
  "src/persistence/",
];
const FETCH_ALLOWED_FILES: readonly string[] = ["src/api/http.ts", "src/import/remote.ts"];
const STORAGE_ALLOWED_DIRECTORIES: readonly string[] = ["src/persistence/", "src/validation/"];
const EDITOR_PACKAGE_PATTERN = /^@(?:codemirror|lezer)\//;
const HTML_INJECTION_PATTERN =
  /\bv-html\b|\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bdocument\.write\b/;
const ABSOLUTE_URL_PATTERN = /https?:\/\/[a-z0-9][^\s"'`)\]]*/gi;
const ALLOWED_ABSOLUTE_URLS: readonly string[] = [
  "https://github.com/LalbaAnthony/md2-front",
  "https://github.com/LalbaAnthony/md2-api",
  "https://anthonylalba.com/",
];
const CONTENT_URL_FILES: readonly string[] = [
  "src/content/sample.md",
  "src/content/syntax-guide.ts",
];
const CONTENT_URLS: readonly string[] = ["https://commonmark.org"];
const ARBITRARY_TAILWIND_PATTERN = /(?:^|[\s"'`])(?:[\w:-]+-\[[^\]\s]*\]|\[&[^\]\s]*\]:)/;

const sourceScripts = listScriptFiles("src");
const testScripts = listScriptFiles("tests");
const allScripts: readonly SourceFile[] = [...sourceScripts, ...testScripts];

const parsedBlocks = (
  files: readonly SourceFile[],
): { file: SourceFile; source: ts.SourceFile }[] =>
  files.flatMap((file) =>
    scriptBlocks(file).map((block) => ({ file, source: parseScript(block) })),
  );

const moduleSpecifiers = (source: ts.SourceFile): ts.StringLiteral[] => {
  const specifiers: ts.StringLiteral[] = [];
  forEachNode(source, (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier);
    }
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0]);
    }
  });
  return specifiers;
};

const isTypeOnlyStatement = (statement: ts.Statement): boolean => {
  if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) {
    return true;
  }
  if (ts.isModuleDeclaration(statement)) {
    return true;
  }
  if (ts.isImportDeclaration(statement)) {
    return statement.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword;
  }
  if (ts.isExportDeclaration(statement)) {
    const emptyExport =
      statement.moduleSpecifier === undefined &&
      statement.exportClause !== undefined &&
      ts.isNamedExports(statement.exportClause) &&
      statement.exportClause.elements.length === 0;
    return statement.isTypeOnly || emptyExport;
  }
  return false;
};

const isGlobalFetch = (expression: ts.Expression): boolean => {
  if (ts.isIdentifier(expression)) {
    return expression.text === "fetch";
  }
  return (
    ts.isPropertyAccessExpression(expression) &&
    expression.name.text === "fetch" &&
    ts.isIdentifier(expression.expression) &&
    ["window", "globalThis", "self"].includes(expression.expression.text)
  );
};

const resolveRelative = (fromPath: string, specifier: string): string =>
  normalize(join(dirname(fromPath), specifier))
    .split(sep)
    .join("/");

describe("source tree rules of the specification, section 13.5", () => {
  it("has no comment under src/ and tests/, templates and index.html included", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(allScripts)) {
      for (const range of commentRanges(source)) {
        violations.push({
          path: file.path,
          detail: `comment at line ${String(lineOf(source, range.pos))}`,
        });
      }
    }
    for (const file of [
      ...sourceScripts.filter((entry) => entry.path.endsWith(".vue")),
      readRepositoryFile("index.html"),
    ]) {
      if (templateOf(file).includes("<!--")) {
        violations.push({ path: file.path, detail: "HTML comment" });
      }
    }
    for (const file of listFiles("src", [".css"])) {
      if (file.text.includes("/*")) {
        violations.push({ path: file.path, detail: "CSS comment" });
      }
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("declares types and interfaces only under src/types/ and tests/types/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(allScripts)) {
      if (isUnder(file.path, TYPE_DIRECTORIES)) {
        continue;
      }
      forEachNode(source, (node) => {
        if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
          violations.push({ path: file.path, detail: `declares ${node.name.text}` });
        }
      });
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("keeps runtime values out of src/types/ and tests/types/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(allScripts)) {
      if (!isUnder(file.path, TYPE_DIRECTORIES)) {
        continue;
      }
      for (const statement of source.statements) {
        if (!isTypeOnlyStatement(statement)) {
          violations.push({
            path: file.path,
            detail: `runtime statement at line ${String(lineOf(source, statement.getStart()))}`,
          });
        }
      }
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("has no type assertion outside src/validation/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(allScripts)) {
      if (file.path.startsWith("src/validation/")) {
        continue;
      }
      forEachNode(source, (node) => {
        const assertion =
          ts.isTypeAssertionExpression(node) ||
          (ts.isAsExpression(node) && node.type.getText(source) !== "const");
        if (assertion) {
          violations.push({
            path: file.path,
            detail: `type assertion at line ${String(lineOf(source, node.getStart()))}`,
          });
        }
      });
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("calls fetch only from src/api/http.ts and src/import/remote.ts", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(sourceScripts)) {
      if (FETCH_ALLOWED_FILES.includes(file.path)) {
        continue;
      }
      forEachNode(source, (node) => {
        if (ts.isCallExpression(node) && isGlobalFetch(node.expression)) {
          violations.push({ path: file.path, detail: "calls fetch" });
        }
      });
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("imports @codemirror/* and @lezer/* only from src/editor/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(sourceScripts)) {
      if (file.path.startsWith("src/editor/")) {
        continue;
      }
      for (const specifier of moduleSpecifiers(source)) {
        if (EDITOR_PACKAGE_PATTERN.test(specifier.text)) {
          violations.push({ path: file.path, detail: `imports ${specifier.text}` });
        }
      }
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("touches localStorage only from src/persistence/ and src/validation/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(sourceScripts)) {
      if (isUnder(file.path, STORAGE_ALLOWED_DIRECTORIES)) {
        continue;
      }
      forEachNode(source, (node) => {
        if (ts.isIdentifier(node) && node.text === "localStorage") {
          violations.push({ path: file.path, detail: "uses localStorage" });
        }
      });
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("never renders HTML from a string", () => {
    const offenders = sourceScripts
      .filter((file) => HTML_INJECTION_PATTERN.test(file.text))
      .map((file) => file.path);
    expect(offenders).toEqual([]);
  });

  it("keeps components and views away from src/api/, src/import/ and src/persistence/", () => {
    const violations: Violation[] = [];
    for (const { file, source } of parsedBlocks(sourceScripts)) {
      if (!isUnder(file.path, RENDERING_DIRECTORIES)) {
        continue;
      }
      for (const specifier of moduleSpecifiers(source)) {
        if (!specifier.text.startsWith(".")) {
          continue;
        }
        const target = `${resolveRelative(file.path, specifier.text)}/`;
        if (isUnder(target, RENDERING_FORBIDDEN_TARGETS)) {
          violations.push({ path: file.path, detail: `imports ${specifier.text}` });
        }
      }
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("names no third-party origin in src/ except the two repository links", () => {
    const violations: Violation[] = [];
    for (const file of listFiles("src", [".ts", ".vue", ".md", ".css"])) {
      for (const match of file.text.matchAll(ABSOLUTE_URL_PATTERN)) {
        const url = match[0];
        const allowedInContent =
          CONTENT_URL_FILES.includes(file.path) && CONTENT_URLS.includes(url);
        if (!ALLOWED_ABSOLUTE_URLS.includes(url) && !allowedInContent) {
          violations.push({ path: file.path, detail: url });
        }
      }
    }
    expect(describeViolations(violations)).toEqual([]);
  });

  it("uses no arbitrary Tailwind value in components and views", () => {
    const offenders = sourceScripts
      .filter((file) => file.path.endsWith(".vue"))
      .filter((file) => file.text.split("\n").some((line) => ARBITRARY_TAILWIND_PATTERN.test(line)))
      .map((file) => file.path);
    expect(offenders).toEqual([]);
  });
});
