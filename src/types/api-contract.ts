export interface paths {
  "/healthz": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path?: never;
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              status: "ok";
              uptimeSeconds: number;
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/readyz": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path?: never;
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              status: "ready" | "starting";
              themesLoaded: boolean;
              formatsWarmedUp: boolean;
            };
          };
        };
        503: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              status: "ready" | "starting";
              themesLoaded: boolean;
              formatsWarmedUp: boolean;
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/themes": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path?: never;
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              themes: {
                id: string;
                label: string;
                description: string | null;
                version: string;
                origin: "builtin" | "directory";
                hash: string;
              }[];
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/themes/{id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              readonly theme: {
                id: string;
                label: string;
                description: string | null;
                version: string;
                readonly page: {
                  readonly size: {
                    width: unknown;
                    height: unknown;
                  };
                  orientation: "portrait" | "landscape";
                  readonly margin: {
                    top: unknown;
                    right: unknown;
                    bottom: unknown;
                    left: unknown;
                    header: unknown;
                    footer: unknown;
                    gutter: unknown;
                  };
                  columns: {
                    count: number;
                    space: unknown;
                    separator: boolean;
                  } | null;
                };
                readonly type: {
                  readonly body: {
                    name: string;
                    readonly fallback: string[];
                  };
                  readonly heading: {
                    name: string;
                    readonly fallback: string[];
                  };
                  readonly mono: {
                    name: string;
                    readonly fallback: string[];
                  };
                  baseSize: unknown;
                  scale: number;
                  leading: number;
                  hyphenation: boolean;
                };
                readonly color: {
                  text: string;
                  muted: string;
                  accent: string;
                  link: string;
                  linkVisited: string;
                  rule: string;
                  codeBackground: string;
                  codeForeground: string;
                  codeBorder: string | null;
                  inlineCodeBackground: string;
                  inlineCodeForeground: string;
                  quoteBar: string;
                  quoteForeground: string;
                  quoteBackground: string | null;
                  tableHeaderBackground: string;
                  tableHeaderForeground: string;
                  tableStripe: string | null;
                  tableBorder: string;
                  readonly callout: {
                    info: string;
                    warning: string;
                    danger: string;
                    success: string;
                    note: string;
                  };
                };
                readonly heading: [
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                  {
                    size: unknown;
                    bold: boolean;
                    italic: boolean;
                    color: string;
                    font: {
                      name: string;
                      readonly fallback: string[];
                    } | null;
                    transform: "none" | "uppercase" | "smallcaps";
                    letterSpacing: unknown;
                    spaceBefore: unknown;
                    spaceAfter: unknown;
                    lineHeight: number;
                    keepWithNext: boolean;
                    keepLinesTogether: boolean;
                    pageBreakBefore: boolean;
                    outlineLevel: number;
                    ruleBelow: {
                      width: unknown;
                      color: string;
                      space: unknown;
                    } | null;
                    numbered: boolean;
                    align: "left" | "center" | "right" | "justify";
                  },
                ];
                readonly paragraph: {
                  align: "left" | "center" | "right" | "justify";
                  spaceBefore: unknown;
                  spaceAfter: unknown;
                  lineHeight: number;
                  firstLineIndent: unknown | null;
                  widowControl: boolean;
                };
                readonly quote: {
                  indentLeft: unknown;
                  indentRight: unknown;
                  barWidth: unknown;
                  barColor: string;
                  italic: boolean;
                  fontSize: unknown;
                  spaceBefore: unknown;
                  spaceAfter: unknown;
                  padding: unknown;
                };
                readonly code: {
                  fontSize: unknown;
                  lineHeight: number;
                  padding: unknown;
                  showLineNumbers: boolean;
                  lineNumberColor: string;
                  showLanguageLabel: boolean;
                  wrap: boolean;
                  tabWidth: number;
                };
                readonly list: {
                  readonly bulletGlyphs: string[];
                  readonly orderedFormats: (
                    "decimal" | "lowerLetter" | "upperLetter" | "lowerRoman" | "upperRoman"
                  )[];
                  orderedSuffix: "." | ")" | "";
                  indentStep: unknown;
                  hanging: unknown;
                  spaceBetweenItems: unknown;
                  spaceAfterList: unknown;
                  readonly taskGlyphs: {
                    checked: string;
                    unchecked: string;
                  };
                };
                readonly table: {
                  headerBold: boolean;
                  repeatHeaderRow: boolean;
                  cellPaddingX: unknown;
                  cellPaddingY: unknown;
                  borderWidth: unknown;
                  borderStyle: "single" | "none" | "dashed" | "dotted";
                  horizontalRulesOnly: boolean;
                  stripes: boolean;
                  fontSize: unknown;
                  align: "left" | "center";
                  minColumnWidth: unknown;
                };
                readonly figure: {
                  align: "left" | "center";
                  maxWidthRatio: number;
                  spaceBefore: unknown;
                  spaceAfter: unknown;
                  border: {
                    width: unknown;
                    color: string;
                  } | null;
                };
                readonly caption: {
                  position: "above" | "below";
                  figurePrefix: string;
                  tablePrefix: string;
                  separator: string;
                  fontSize: unknown;
                  italic: boolean;
                  color: string;
                  align: "left" | "center" | "right" | "justify";
                };
                readonly callout: {
                  padding: unknown;
                  barWidth: unknown;
                  showLabel: boolean;
                  readonly labels: {
                    info: string;
                    warning: string;
                    danger: string;
                    success: string;
                    note: string;
                  };
                  titleBold: boolean;
                  tintedBackground: boolean;
                };
                readonly footnote: {
                  fontSize: unknown;
                  separatorWidth: unknown;
                  numberFormat: "decimal" | "lowerRoman" | "symbol";
                };
                readonly tableOfContents: {
                  enabled: boolean;
                  title: string;
                  depth: number;
                  hyperlinks: boolean;
                  showPageNumbers: boolean;
                  tabLeader: "dot" | "hyphen" | "none";
                  pageBreakAfter: boolean;
                };
                readonly chrome: {
                  header: {
                    enabled: boolean;
                    readonly slots: [
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                    ];
                    fontSize: unknown;
                    color: string;
                    rule: {
                      width: unknown;
                      color: string;
                    } | null;
                    differentFirstPage: boolean;
                    differentOddEven: boolean;
                  } | null;
                  footer: {
                    enabled: boolean;
                    readonly slots: [
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                      (
                        | {
                            kind: "text";
                            value: string;
                          }
                        | {
                            kind: "meta";
                            field: "title" | "author" | "date" | "subject";
                          }
                        | {
                            kind: "pageNumber";
                          }
                        | {
                            kind: "pageCount";
                          }
                        | {
                            kind: "chapter";
                          }
                        | {
                            kind: "empty";
                          }
                      ),
                    ];
                    fontSize: unknown;
                    color: string;
                    rule: {
                      width: unknown;
                      color: string;
                    } | null;
                    differentFirstPage: boolean;
                    differentOddEven: boolean;
                  } | null;
                  titlePage: {
                    enabled: boolean;
                    verticalAlign: "top" | "center";
                    titleSize: unknown;
                    subtitleSize: unknown;
                    showAuthor: boolean;
                    showDate: boolean;
                    dateFormat: string;
                    pageBreakAfter: boolean;
                    logo: {
                      path: string;
                      width: unknown;
                    } | null;
                  } | null;
                };
                readonly syntax: {
                  readonly keyword: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly string: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly number: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly comment: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly function: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly type: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly variable: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly operator: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly punctuation: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly constant: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly tag: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly attribute: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                  readonly plain: {
                    foreground: string;
                    bold: boolean;
                    italic: boolean;
                  };
                };
                readonly formats: {
                  [key: string]: {
                    [key: string]: unknown;
                  };
                };
              };
              metrics: {
                contentWidth: number;
                contentHeight: number;
              };
              readonly caveats: {
                [key: string]: string[];
              };
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/formats": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path?: never;
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              formats: {
                id: string;
                label: string;
                mediaType: string;
                fileExtension: string;
                productionReady: boolean;
                capabilities: {
                  pagination: boolean;
                  pageChrome: boolean;
                  titlePage: boolean;
                  tableOfContents: "resolved" | "deferredField" | "none";
                  footnotes: "native" | "endnotes" | "inline" | "none";
                  math: "native" | "raster" | "source";
                  syntaxHighlighting: boolean;
                  columns: boolean;
                  landscapeSections: boolean;
                  vectorImages: boolean;
                  maxListDepth: number;
                };
                readonly caveats: string[];
              }[];
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/formats/{id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get: {
      parameters: {
        query?: never;
        header?: never;
        path: {
          id: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": {
              format: {
                id: string;
                label: string;
                mediaType: string;
                fileExtension: string;
                productionReady: boolean;
                capabilities: {
                  pagination: boolean;
                  pageChrome: boolean;
                  titlePage: boolean;
                  tableOfContents: "resolved" | "deferredField" | "none";
                  footnotes: "native" | "endnotes" | "inline" | "none";
                  math: "native" | "raster" | "source";
                  syntaxHighlighting: boolean;
                  columns: boolean;
                  landscapeSections: boolean;
                  vectorImages: boolean;
                  maxListDepth: number;
                };
                readonly caveats: string[];
              };
              themeExtensionJsonSchema: unknown | null;
            };
          };
        };
      };
    };
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/convert": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: never;
        header?: never;
        path?: never;
        cookie?: never;
      };
      requestBody: {
        content: {
          "application/json": {
            markdown: string;
            theme?: string;
            format?: string;
            filename?: string;
            metadata?: {
              title?: string;
              subtitle?: string;
              author?: string[];
              date?: string;
              subject?: string;
              keywords?: string[];
              language?: string;
            };
            options?: {
              tableOfContents?: boolean;
              titlePage?: boolean;
              strict?: boolean;
            };
          };
        };
      };
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": string;
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/v1/convert/{themeId}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post: {
      parameters: {
        query?: {
          format?: string;
          filename?: string;
        };
        header?: never;
        path: {
          themeId: string;
        };
        cookie?: never;
      };
      requestBody?: never;
      responses: {
        200: {
          headers: {
            [name: string]: unknown;
          };
          content: {
            "application/json": string;
          };
        };
      };
    };
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: never;
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
