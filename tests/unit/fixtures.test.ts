import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatListSchema, themeDetailSchema, themeListSchema } from "../../src/validation/api";
import { apiErrorBodySchema } from "../../src/validation/error-body";
import { ERROR_FIXTURES } from "../helpers/unit-fixtures";
import type { FixtureCheck } from "../types/unit";
import formatList from "../fixtures/api/format-list.json";
import themeDetailAcademic from "../fixtures/api/theme-detail-academic.json";
import themeDetailCorporate from "../fixtures/api/theme-detail-corporate.json";
import themeDetailDefault from "../fixtures/api/theme-detail-default.json";
import themeDetailTechnical from "../fixtures/api/theme-detail-technical.json";
import themeList from "../fixtures/api/theme-list.json";

const FIXTURE_DIRECTORY = join(import.meta.dirname, "..", "fixtures", "api");

const FIXTURE_CHECKS: readonly FixtureCheck[] = [
  { file: "theme-list.json", body: themeList, schema: themeListSchema },
  { file: "theme-detail-default.json", body: themeDetailDefault, schema: themeDetailSchema },
  { file: "theme-detail-corporate.json", body: themeDetailCorporate, schema: themeDetailSchema },
  { file: "theme-detail-academic.json", body: themeDetailAcademic, schema: themeDetailSchema },
  { file: "theme-detail-technical.json", body: themeDetailTechnical, schema: themeDetailSchema },
  { file: "format-list.json", body: formatList, schema: formatListSchema },
  ...ERROR_FIXTURES.map((fixture) => ({
    file: fixture.file,
    body: fixture.body,
    schema: apiErrorBodySchema,
  })),
];

describe("API fixtures", () => {
  it.each(FIXTURE_CHECKS)("$file validates against its Zod schema", ({ body, schema }) => {
    const parsed = schema.safeParse(body);
    expect(parsed.error?.issues ?? []).toStrictEqual([]);
  });

  it("validates every fixture of the fixture directory", () => {
    const files = readdirSync(FIXTURE_DIRECTORY).filter((file) => file.endsWith(".json"));
    expect(FIXTURE_CHECKS.map((check) => check.file).sort()).toStrictEqual(files.sort());
  });
});
