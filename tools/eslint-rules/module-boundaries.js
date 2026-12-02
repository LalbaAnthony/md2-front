import { dirname, relative, resolve, sep } from "node:path";

const RENDERING_DIRECTORIES = ["src/components/", "src/views/"];
const RENDERING_FORBIDDEN_TARGETS = ["src/api/", "src/import/", "src/persistence/"];
const FETCH_ALLOWED_FILES = ["src/api/http.ts", "src/import/remote.ts"];
const EDITOR_DIRECTORY = "src/editor/";
const EDITOR_PACKAGE_PATTERN = /^@(?:codemirror|lezer)\//;
const STORAGE_ALLOWED_DIRECTORIES = ["src/persistence/", "src/validation/"];
const GLOBAL_OBJECTS = new Set(["window", "globalThis", "self"]);

const toProjectPath = (context, absolutePath) =>
  relative(context.cwd, absolutePath).split(sep).join("/");

const startsWithAny = (path, prefixes) => prefixes.some((prefix) => path.startsWith(prefix));

const isGlobalReference = (node, name) => {
  if (node.type === "Identifier") {
    return node.name === name;
  }
  return (
    node.type === "MemberExpression" &&
    !node.computed &&
    node.object.type === "Identifier" &&
    GLOBAL_OBJECTS.has(node.object.name) &&
    node.property.type === "Identifier" &&
    node.property.name === name
  );
};

export default {
  meta: {
    type: "problem",
    docs: { description: "Enforce the layer dependency rules of the specification, section 2.3." },
    schema: [],
    messages: {
      renderingImport:
        "Components and views go through src/stores/, never src/api/, src/import/ or src/persistence/.",
      editorPackage: "Only src/editor/ imports @codemirror/* and @lezer/*.",
      fetch: "Only src/api/http.ts and src/import/remote.ts call fetch.",
      storage: "Only src/persistence/ and src/validation/ touch localStorage.",
    },
  },
  create(context) {
    const filePath = toProjectPath(context, context.filename);
    if (!filePath.startsWith("src/")) {
      return {};
    }
    const rendering = startsWithAny(filePath, RENDERING_DIRECTORIES);
    const inEditor = filePath.startsWith(EDITOR_DIRECTORY);
    const fetchAllowed = FETCH_ALLOWED_FILES.includes(filePath);
    const storageAllowed = startsWithAny(filePath, STORAGE_ALLOWED_DIRECTORIES);

    const checkSource = (node, source) => {
      if (typeof source !== "string") {
        return;
      }
      if (!inEditor && EDITOR_PACKAGE_PATTERN.test(source)) {
        context.report({ node, messageId: "editorPackage" });
      }
      if (rendering && source.startsWith(".")) {
        const target = toProjectPath(context, resolve(dirname(context.filename), source));
        if (startsWithAny(`${target}/`, RENDERING_FORBIDDEN_TARGETS)) {
          context.report({ node, messageId: "renderingImport" });
        }
      }
    };

    return {
      ImportDeclaration(node) {
        checkSource(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") {
          checkSource(node, node.source.value);
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source !== null) {
          checkSource(node, node.source.value);
        }
      },
      ExportAllDeclaration(node) {
        checkSource(node, node.source.value);
      },
      CallExpression(node) {
        if (!fetchAllowed && isGlobalReference(node.callee, "fetch")) {
          context.report({ node, messageId: "fetch" });
        }
      },
      Identifier(node) {
        if (storageAllowed || node.name !== "localStorage") {
          return;
        }
        context.report({ node, messageId: "storage" });
      },
    };
  },
};
