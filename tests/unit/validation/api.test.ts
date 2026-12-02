import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import type { FormatListBody, ThemeDetail, ThemeListBody } from "../../../src/types/api";
import {
  parseFormatList,
  parseThemeDetail,
  parseThemeList,
  readFormatList,
  readThemeDetail,
  readThemeList,
} from "../../../src/validation/api";
import type {
  formatListSchema,
  themeDetailSchema,
  themeListSchema,
} from "../../../src/validation/api";
import { jsonResponse, textResponse } from "../../helpers/unit-http";
import formatList from "../../fixtures/api/format-list.json";
import themeDetailAcademic from "../../fixtures/api/theme-detail-academic.json";
import themeDetailCorporate from "../../fixtures/api/theme-detail-corporate.json";
import themeDetailDefault from "../../fixtures/api/theme-detail-default.json";
import themeDetailTechnical from "../../fixtures/api/theme-detail-technical.json";
import themeList from "../../fixtures/api/theme-list.json";

const THEME_DETAILS = [
  { name: "default", body: themeDetailDefault },
  { name: "corporate", body: themeDetailCorporate },
  { name: "academic", body: themeDetailAcademic },
  { name: "technical", body: themeDetailTechnical },
] as const;

const firstTheme = themeList.themes[0];
const firstFormat = formatList.formats[0];
const corporateTheme = themeDetailCorporate.theme;

describe("validation/api type mirror", () => {
  it("mirrors the generated theme list type in both directions", () => {
    expectTypeOf<z.output<typeof themeListSchema>>().toExtend<ThemeListBody>();
    expectTypeOf<ThemeListBody>().toExtend<z.output<typeof themeListSchema>>();
  });

  it("mirrors the generated theme detail type in both directions", () => {
    expectTypeOf<z.output<typeof themeDetailSchema>>().toExtend<ThemeDetail>();
    expectTypeOf<ThemeDetail>().toExtend<z.output<typeof themeDetailSchema>>();
  });

  it("mirrors the generated format list type in both directions", () => {
    expectTypeOf<z.output<typeof formatListSchema>>().toExtend<FormatListBody>();
    expectTypeOf<FormatListBody>().toExtend<z.output<typeof formatListSchema>>();
  });

  it("compares real types, never any", () => {
    expectTypeOf<z.output<typeof themeListSchema>>().not.toBeAny();
    expectTypeOf<z.output<typeof themeDetailSchema>>().not.toBeAny();
    expectTypeOf<z.output<typeof formatListSchema>>().not.toBeAny();
    expectTypeOf<ThemeListBody>().not.toBeAny();
    expectTypeOf<ThemeDetail>().not.toBeAny();
    expectTypeOf<FormatListBody>().not.toBeAny();
  });
});

describe("parseThemeList", () => {
  it("accepts the theme list fixture", () => {
    expect(parseThemeList(themeList)).toStrictEqual(themeList);
  });

  it("ignores a field the API added after the types were generated", () => {
    expect(parseThemeList({ ...themeList, total: 4 })).toStrictEqual(themeList);
  });

  it("rejects a theme with an unknown origin", () => {
    expect(parseThemeList({ themes: [{ ...firstTheme, origin: "remote" }] })).toBeNull();
  });

  it("rejects a theme without a hash", () => {
    expect(
      parseThemeList({
        themes: [
          {
            id: "default",
            label: "Default",
            description: null,
            version: "1.0.0",
            origin: "builtin",
          },
        ],
      }),
    ).toBeNull();
  });

  it("rejects a body that is not an object", () => {
    expect(parseThemeList("themes")).toBeNull();
  });
});

describe("parseThemeDetail", () => {
  it.each(THEME_DETAILS)("accepts the $name theme detail fixture", ({ body }) => {
    expect(parseThemeDetail(body)).toStrictEqual(body);
  });

  it("rejects a theme with five heading levels instead of six", () => {
    expect(
      parseThemeDetail({
        ...themeDetailDefault,
        theme: {
          ...themeDetailDefault.theme,
          heading: themeDetailDefault.theme.heading.slice(0, 5),
        },
      }),
    ).toBeNull();
  });

  it("rejects a chrome slot of an unknown kind", () => {
    expect(
      parseThemeDetail({
        ...themeDetailCorporate,
        theme: {
          ...corporateTheme,
          chrome: {
            ...corporateTheme.chrome,
            header: {
              ...corporateTheme.chrome.header,
              slots: [{ kind: "logo" }, { kind: "empty" }, { kind: "empty" }],
            },
          },
        },
      }),
    ).toBeNull();
  });

  it("rejects caveats that are not lists of strings", () => {
    expect(parseThemeDetail({ ...themeDetailDefault, caveats: { docx: "none" } })).toBeNull();
  });

  it("rejects a detail without metrics", () => {
    expect(
      parseThemeDetail({ theme: themeDetailDefault.theme, caveats: themeDetailDefault.caveats }),
    ).toBeNull();
  });
});

describe("parseFormatList", () => {
  it("accepts the format list fixture", () => {
    expect(parseFormatList(formatList)).toStrictEqual(formatList);
  });

  it("rejects a format with an unknown math capability", () => {
    expect(
      parseFormatList({
        formats: [
          { ...firstFormat, capabilities: { ...firstFormat?.capabilities, math: "mathml" } },
        ],
      }),
    ).toBeNull();
  });

  it("rejects a format whose productionReady flag is not a boolean", () => {
    expect(parseFormatList({ formats: [{ ...firstFormat, productionReady: "yes" }] })).toBeNull();
  });
});

describe("response readers", () => {
  it("reads a theme list from a JSON response", async () => {
    await expect(readThemeList(jsonResponse(themeList, 200))).resolves.toStrictEqual(themeList);
  });

  it("reads a theme detail from a JSON response", async () => {
    await expect(readThemeDetail(jsonResponse(themeDetailAcademic, 200))).resolves.toStrictEqual(
      themeDetailAcademic,
    );
  });

  it("reads a format list from a JSON response", async () => {
    await expect(readFormatList(jsonResponse(formatList, 200))).resolves.toStrictEqual(formatList);
  });

  it("returns null for a theme list body that fails its schema", async () => {
    await expect(readThemeList(jsonResponse({ themes: "none" }, 200))).resolves.toBeNull();
  });

  it("returns null for a theme detail body that fails its schema", async () => {
    await expect(readThemeDetail(jsonResponse(themeList, 200))).resolves.toBeNull();
  });

  it("returns null for a format list body that fails its schema", async () => {
    await expect(readFormatList(jsonResponse(themeList, 200))).resolves.toBeNull();
  });

  it("returns null for a theme list body that is not JSON", async () => {
    await expect(readThemeList(textResponse("<html></html>", 200))).resolves.toBeNull();
  });

  it("returns null for a theme detail body that is not JSON", async () => {
    await expect(readThemeDetail(textResponse("<html></html>", 200))).resolves.toBeNull();
  });

  it("returns null for a format list body that is not JSON", async () => {
    await expect(readFormatList(textResponse("<html></html>", 200))).resolves.toBeNull();
  });
});
