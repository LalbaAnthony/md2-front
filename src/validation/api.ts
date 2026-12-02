import { z } from "zod";
import type { FormatListBody, ThemeDetail, ThemeListBody } from "../types/api";

const ALIGNMENTS = ["left", "center", "right", "justify"] as const;

const hexColor = z.string();
const dimension = z.unknown();

const fontSchema = z.object({
  name: z.string(),
  fallback: z.array(z.string()),
});

const ruleSchema = z.object({
  width: dimension,
  color: hexColor,
});

const headingLevelSchema = z.object({
  size: dimension,
  bold: z.boolean(),
  italic: z.boolean(),
  color: hexColor,
  font: fontSchema.nullable(),
  transform: z.enum(["none", "uppercase", "smallcaps"]),
  letterSpacing: dimension,
  spaceBefore: dimension,
  spaceAfter: dimension,
  lineHeight: z.number(),
  keepWithNext: z.boolean(),
  keepLinesTogether: z.boolean(),
  pageBreakBefore: z.boolean(),
  outlineLevel: z.number(),
  ruleBelow: z
    .object({
      width: dimension,
      color: hexColor,
      space: dimension,
    })
    .nullable(),
  numbered: z.boolean(),
  align: z.enum(ALIGNMENTS),
});

const chromeSlotSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), value: z.string() }),
  z.object({ kind: z.literal("meta"), field: z.enum(["title", "author", "date", "subject"]) }),
  z.object({ kind: z.literal("pageNumber") }),
  z.object({ kind: z.literal("pageCount") }),
  z.object({ kind: z.literal("chapter") }),
  z.object({ kind: z.literal("empty") }),
]);

const chromeBandSchema = z
  .object({
    enabled: z.boolean(),
    slots: z.tuple([chromeSlotSchema, chromeSlotSchema, chromeSlotSchema]),
    fontSize: dimension,
    color: hexColor,
    rule: ruleSchema.nullable(),
    differentFirstPage: z.boolean(),
    differentOddEven: z.boolean(),
  })
  .nullable();

const syntaxTokenSchema = z.object({
  foreground: hexColor,
  bold: z.boolean(),
  italic: z.boolean(),
});

const calloutColorsSchema = z.object({
  info: z.string(),
  warning: z.string(),
  danger: z.string(),
  success: z.string(),
  note: z.string(),
});

const themeSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().nullable(),
  version: z.string(),
  page: z.object({
    size: z.object({ width: dimension, height: dimension }),
    orientation: z.enum(["portrait", "landscape"]),
    margin: z.object({
      top: dimension,
      right: dimension,
      bottom: dimension,
      left: dimension,
      header: dimension,
      footer: dimension,
      gutter: dimension,
    }),
    columns: z
      .object({
        count: z.number(),
        space: dimension,
        separator: z.boolean(),
      })
      .nullable(),
  }),
  type: z.object({
    body: fontSchema,
    heading: fontSchema,
    mono: fontSchema,
    baseSize: dimension,
    scale: z.number(),
    leading: z.number(),
    hyphenation: z.boolean(),
  }),
  color: z.object({
    text: hexColor,
    muted: hexColor,
    accent: hexColor,
    link: hexColor,
    linkVisited: hexColor,
    rule: hexColor,
    codeBackground: hexColor,
    codeForeground: hexColor,
    codeBorder: hexColor.nullable(),
    inlineCodeBackground: hexColor,
    inlineCodeForeground: hexColor,
    quoteBar: hexColor,
    quoteForeground: hexColor,
    quoteBackground: hexColor.nullable(),
    tableHeaderBackground: hexColor,
    tableHeaderForeground: hexColor,
    tableStripe: hexColor.nullable(),
    tableBorder: hexColor,
    callout: calloutColorsSchema,
  }),
  heading: z.tuple([
    headingLevelSchema,
    headingLevelSchema,
    headingLevelSchema,
    headingLevelSchema,
    headingLevelSchema,
    headingLevelSchema,
  ]),
  paragraph: z.object({
    align: z.enum(ALIGNMENTS),
    spaceBefore: dimension,
    spaceAfter: dimension,
    lineHeight: z.number(),
    firstLineIndent: dimension,
    widowControl: z.boolean(),
  }),
  quote: z.object({
    indentLeft: dimension,
    indentRight: dimension,
    barWidth: dimension,
    barColor: hexColor,
    italic: z.boolean(),
    fontSize: dimension,
    spaceBefore: dimension,
    spaceAfter: dimension,
    padding: dimension,
  }),
  code: z.object({
    fontSize: dimension,
    lineHeight: z.number(),
    padding: dimension,
    showLineNumbers: z.boolean(),
    lineNumberColor: hexColor,
    showLanguageLabel: z.boolean(),
    wrap: z.boolean(),
    tabWidth: z.number(),
  }),
  list: z.object({
    bulletGlyphs: z.array(z.string()),
    orderedFormats: z.array(
      z.enum(["decimal", "lowerLetter", "upperLetter", "lowerRoman", "upperRoman"]),
    ),
    orderedSuffix: z.enum([".", ")", ""]),
    indentStep: dimension,
    hanging: dimension,
    spaceBetweenItems: dimension,
    spaceAfterList: dimension,
    taskGlyphs: z.object({
      checked: z.string(),
      unchecked: z.string(),
    }),
  }),
  table: z.object({
    headerBold: z.boolean(),
    repeatHeaderRow: z.boolean(),
    cellPaddingX: dimension,
    cellPaddingY: dimension,
    borderWidth: dimension,
    borderStyle: z.enum(["single", "none", "dashed", "dotted"]),
    horizontalRulesOnly: z.boolean(),
    stripes: z.boolean(),
    fontSize: dimension,
    align: z.enum(["left", "center"]),
    minColumnWidth: dimension,
  }),
  figure: z.object({
    align: z.enum(["left", "center"]),
    maxWidthRatio: z.number(),
    spaceBefore: dimension,
    spaceAfter: dimension,
    border: ruleSchema.nullable(),
  }),
  caption: z.object({
    position: z.enum(["above", "below"]),
    figurePrefix: z.string(),
    tablePrefix: z.string(),
    separator: z.string(),
    fontSize: dimension,
    italic: z.boolean(),
    color: hexColor,
    align: z.enum(ALIGNMENTS),
  }),
  callout: z.object({
    padding: dimension,
    barWidth: dimension,
    showLabel: z.boolean(),
    labels: calloutColorsSchema,
    titleBold: z.boolean(),
    tintedBackground: z.boolean(),
  }),
  footnote: z.object({
    fontSize: dimension,
    separatorWidth: dimension,
    numberFormat: z.enum(["decimal", "lowerRoman", "symbol"]),
  }),
  tableOfContents: z.object({
    enabled: z.boolean(),
    title: z.string(),
    depth: z.number(),
    hyperlinks: z.boolean(),
    showPageNumbers: z.boolean(),
    tabLeader: z.enum(["dot", "hyphen", "none"]),
    pageBreakAfter: z.boolean(),
  }),
  chrome: z.object({
    header: chromeBandSchema,
    footer: chromeBandSchema,
    titlePage: z
      .object({
        enabled: z.boolean(),
        verticalAlign: z.enum(["top", "center"]),
        titleSize: dimension,
        subtitleSize: dimension,
        showAuthor: z.boolean(),
        showDate: z.boolean(),
        dateFormat: z.string(),
        pageBreakAfter: z.boolean(),
        logo: z
          .object({
            path: z.string(),
            width: dimension,
          })
          .nullable(),
      })
      .nullable(),
  }),
  syntax: z.object({
    keyword: syntaxTokenSchema,
    string: syntaxTokenSchema,
    number: syntaxTokenSchema,
    comment: syntaxTokenSchema,
    function: syntaxTokenSchema,
    type: syntaxTokenSchema,
    variable: syntaxTokenSchema,
    operator: syntaxTokenSchema,
    punctuation: syntaxTokenSchema,
    constant: syntaxTokenSchema,
    tag: syntaxTokenSchema,
    attribute: syntaxTokenSchema,
    plain: syntaxTokenSchema,
  }),
  formats: z.record(z.string(), z.record(z.string(), z.unknown())),
});

export const themeListSchema = z.object({
  themes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      description: z.string().nullable(),
      version: z.string(),
      origin: z.enum(["builtin", "directory"]),
      hash: z.string(),
    }),
  ),
});

export const themeDetailSchema = z.object({
  theme: themeSchema,
  metrics: z.object({
    contentWidth: z.number(),
    contentHeight: z.number(),
  }),
  caveats: z.record(z.string(), z.array(z.string())),
});

export const formatListSchema = z.object({
  formats: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      mediaType: z.string(),
      fileExtension: z.string(),
      productionReady: z.boolean(),
      capabilities: z.object({
        pagination: z.boolean(),
        pageChrome: z.boolean(),
        titlePage: z.boolean(),
        tableOfContents: z.enum(["resolved", "deferredField", "none"]),
        footnotes: z.enum(["native", "endnotes", "inline", "none"]),
        math: z.enum(["native", "raster", "source"]),
        syntaxHighlighting: z.boolean(),
        columns: z.boolean(),
        landscapeSections: z.boolean(),
        vectorImages: z.boolean(),
        maxListDepth: z.number(),
      }),
      caveats: z.array(z.string()),
    }),
  ),
});

const readJson = async (response: Response): Promise<{ parsed: true; raw: unknown } | null> => {
  try {
    const raw = (await response.json()) as unknown;
    return { parsed: true, raw };
  } catch {
    return null;
  }
};

export const parseThemeList = (raw: unknown): ThemeListBody | null => {
  const parsed = themeListSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const parseThemeDetail = (raw: unknown): ThemeDetail | null => {
  const parsed = themeDetailSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const parseFormatList = (raw: unknown): FormatListBody | null => {
  const parsed = formatListSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const readThemeList = async (response: Response): Promise<ThemeListBody | null> => {
  const body = await readJson(response);
  return body === null ? null : parseThemeList(body.raw);
};

export const readThemeDetail = async (response: Response): Promise<ThemeDetail | null> => {
  const body = await readJson(response);
  return body === null ? null : parseThemeDetail(body.raw);
};

export const readFormatList = async (response: Response): Promise<FormatListBody | null> => {
  const body = await readJson(response);
  return body === null ? null : parseFormatList(body.raw);
};
