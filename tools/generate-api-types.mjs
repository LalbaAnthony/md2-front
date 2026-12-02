import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import openapiTS, { astToString } from "openapi-typescript";
import prettier from "prettier";
import ts from "typescript";

const PRODUCTION_CONTRACT_URL = "https://md2-api.dev-it.app/openapi.json";
const OUTPUT_PATH = resolve(import.meta.dirname, "..", "src", "types", "api-contract.ts");
const FETCH_TIMEOUT_MS = 30_000;
const LOCAL_REFERENCE_PREFIX = "#/";

const parseArguments = (argv) => {
  const options = { source: PRODUCTION_CONTRACT_URL, check: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--check") {
      options.check = true;
    } else if (argument === "--source") {
      const source = argv[index + 1];
      if (source === undefined) {
        throw new Error("--source expects a URL.");
      }
      options.source = source;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }
  return options;
};

const fetchContract = async (source) => {
  const response = await fetch(source, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${source} answered HTTP ${response.status}.`);
  }
  return response.json();
};

const decodePointerSegment = (segment) => segment.replaceAll("~1", "/").replaceAll("~0", "~");

const encodePointerSegment = (segment) => segment.replaceAll("~", "~0").replaceAll("/", "~1");

const resolvesLocally = (root, reference) => {
  if (!reference.startsWith(LOCAL_REFERENCE_PREFIX)) {
    return true;
  }
  let node = root;
  for (const segment of reference.slice(LOCAL_REFERENCE_PREFIX.length).split("/")) {
    const key = decodePointerSegment(segment);
    if (node === null || typeof node !== "object" || !Object.hasOwn(node, key)) {
      return false;
    }
    node = node[key];
  }
  return true;
};

const replaceDanglingReferences = (root) => {
  const replaced = [];
  const visit = (node, path) => {
    if (Array.isArray(node)) {
      return node.map((entry, index) => visit(entry, `${path}/${index}`));
    }
    if (node === null || typeof node !== "object") {
      return node;
    }
    if (typeof node.$ref === "string" && !resolvesLocally(root, node.$ref)) {
      replaced.push(`${path} -> ${node.$ref}`);
      return {};
    }
    return Object.fromEntries(
      Object.entries(node).map(([key, child]) => [
        key,
        visit(child, `${path}/${encodePointerSegment(key)}`),
      ]),
    );
  };
  return { document: visit(root, "#"), replaced };
};

const removeComments = (source) => {
  const sourceFile = ts.createSourceFile(
    "api-contract.ts",
    source,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TS,
  );
  return ts.createPrinter({ removeComments: true }).printFile(sourceFile);
};

const formatSource = async (source) => {
  const configuration = (await prettier.resolveConfig(OUTPUT_PATH)) ?? {};
  return prettier.format(source, { ...configuration, filepath: OUTPUT_PATH });
};

const generate = async (source) => {
  const contract = await fetchContract(source);
  const { document, replaced } = replaceDanglingReferences(contract);
  for (const entry of replaced) {
    process.stderr.write(`Dangling $ref replaced by an unconstrained schema: ${entry}\n`);
  }
  const ast = await openapiTS(document);
  return formatSource(removeComments(astToString(ast)));
};

const readCommitted = () => {
  try {
    return readFileSync(OUTPUT_PATH, "utf8");
  } catch {
    return null;
  }
};

const main = async () => {
  const options = parseArguments(process.argv.slice(2));
  const generated = await generate(options.source);
  if (!options.check) {
    writeFileSync(OUTPUT_PATH, generated);
    process.stdout.write(`Wrote ${OUTPUT_PATH} from ${options.source}.\n`);
    return;
  }
  if (readCommitted() !== generated) {
    process.stderr.write(
      `src/types/api-contract.ts differs from the contract served at ${options.source}. Run npm run api:types and adapt the code.\n`,
    );
    process.exit(1);
  }
  process.stdout.write("src/types/api-contract.ts matches the served contract.\n");
};

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
