import { relative, sep } from "node:path";

const TYPE_DIRECTORIES = ["src/types/", "tests/types/"];

const projectPath = (context) => relative(context.cwd, context.filename).split(sep).join("/");

const isInTypeDirectory = (path) =>
  TYPE_DIRECTORIES.some((directory) => path.startsWith(directory));

const isAmbient = (node) => {
  let current = node;
  while (current !== null && current !== undefined) {
    if (current.declare === true) {
      return true;
    }
    current = current.parent;
  }
  return false;
};

const isEmptyExport = (node) =>
  node.type === "ExportNamedDeclaration" &&
  node.declaration === null &&
  node.source === null &&
  node.specifiers.length === 0;

const isTypeOnlyStatement = (node) => {
  switch (node.type) {
    case "TSTypeAliasDeclaration":
    case "TSInterfaceDeclaration":
    case "TSModuleDeclaration":
      return true;
    case "ImportDeclaration":
      return node.importKind === "type";
    case "ExportNamedDeclaration":
      if (isEmptyExport(node)) {
        return true;
      }
      if (node.exportKind === "type") {
        return true;
      }
      return node.declaration !== null && isTypeOnlyStatement(node.declaration);
    default:
      return isAmbient(node);
  }
};

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Declare every type and interface under src/types/ or tests/types/, and keep runtime values out of them.",
    },
    schema: [],
    messages: {
      misplacedType: "Declare types and interfaces under src/types/ or tests/types/.",
      runtimeValue: "Type directories hold type declarations only, no runtime value.",
    },
  },
  create(context) {
    const path = projectPath(context);
    if (isInTypeDirectory(path)) {
      return {
        Program(program) {
          for (const statement of program.body) {
            if (!isTypeOnlyStatement(statement)) {
              context.report({ node: statement, messageId: "runtimeValue" });
            }
          }
        },
      };
    }
    const report = (node) => {
      context.report({ node, messageId: "misplacedType" });
    };
    return {
      TSTypeAliasDeclaration: report,
      TSInterfaceDeclaration: report,
    };
  },
};
