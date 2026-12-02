import type { Page, Route } from "@playwright/test";
import errorConversionTimeout from "../fixtures/api/error-conversion-timeout.json" with { type: "json" };
import errorDirectiveError from "../fixtures/api/error-directive-error.json" with { type: "json" };
import errorFormatNotFound from "../fixtures/api/error-format-not-found.json" with { type: "json" };
import errorImageError from "../fixtures/api/error-image-error.json" with { type: "json" };
import errorInternal from "../fixtures/api/error-internal.json" with { type: "json" };
import errorNestingTooDeep from "../fixtures/api/error-nesting-too-deep.json" with { type: "json" };
import errorNotAcceptable from "../fixtures/api/error-not-acceptable.json" with { type: "json" };
import errorOverloaded from "../fixtures/api/error-overloaded.json" with { type: "json" };
import errorPayloadTooLarge from "../fixtures/api/error-payload-too-large.json" with { type: "json" };
import errorRateLimited from "../fixtures/api/error-rate-limited.json" with { type: "json" };
import errorThemeExtensionError from "../fixtures/api/error-theme-extension-error.json" with { type: "json" };
import errorThemeNotFound from "../fixtures/api/error-theme-not-found.json" with { type: "json" };
import errorUnknownCode from "../fixtures/api/error-unknown-code.json" with { type: "json" };
import errorUnsupportedFeature from "../fixtures/api/error-unsupported-feature.json" with { type: "json" };
import errorUnsupportedNode from "../fixtures/api/error-unsupported-node.json" with { type: "json" };
import errorValidationError from "../fixtures/api/error-validation-error.json" with { type: "json" };
import formatList from "../fixtures/api/format-list.json" with { type: "json" };
import themeDetailAcademic from "../fixtures/api/theme-detail-academic.json" with { type: "json" };
import themeDetailCorporate from "../fixtures/api/theme-detail-corporate.json" with { type: "json" };
import themeDetailDefault from "../fixtures/api/theme-detail-default.json" with { type: "json" };
import themeDetailTechnical from "../fixtures/api/theme-detail-technical.json" with { type: "json" };
import themeList from "../fixtures/api/theme-list.json" with { type: "json" };
import type {
  ApiErrorBodyFixture,
  ApiMock,
  ApiMockOptions,
  CatalogueReply,
  ConvertReply,
  ErrorCase,
  ErrorReply,
  Gate,
  NetworkFailureReply,
  RemoteMock,
  RemoteReply,
  ThemeListFixture,
  UnexpectedReply,
} from "../types/e2e";

export const API_ORIGIN = "http://localhost:3000";
export const APP_ORIGIN = "http://localhost:4173";
export const DOCX_MEDIA_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const CONVERT_REQUEST_ID = "c0ffee00-1234-4abc-8def-0123456789ab";

const EXPOSED_HEADERS = [
  "Content-Disposition",
  "X-Request-Id",
  "X-Convert-Ms",
  "X-Output-Format",
  "X-Conversion-Warnings",
  "Retry-After",
].join(", ");

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-expose-headers": EXPOSED_HEADERS,
} as const;

const PREFLIGHT_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type",
  "access-control-max-age": "600",
} as const;

const DOCX_BODY = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00, 0x08, 0x00]);
const UNEXPECTED_BODY = "<!doctype html><title>Bad gateway</title><p>Bad gateway</p>";

const THEME_DETAILS = new Map<string, object>([
  ["default", themeDetailDefault],
  ["corporate", themeDetailCorporate],
  ["academic", themeDetailAcademic],
  ["technical", themeDetailTechnical],
]);

export const THEME_LIST: ThemeListFixture = themeList;

export const themeListWithout = (themeId: string): ThemeListFixture => ({
  themes: themeList.themes.filter((theme) => theme.id !== themeId),
});

export const SUCCESS_WITH_WARNINGS = {
  kind: "success",
  fileName: "document.docx",
  durationMs: 412,
  warnings: 2,
} as const satisfies ConvertReply;

export const READY_CATALOGUE = {
  kind: "ready",
  themes: themeList,
} as const satisfies CatalogueReply;

export const NETWORK_FAILURE = { kind: "network" } as const satisfies NetworkFailureReply;

export const unexpectedReply = (status: number): UnexpectedReply => ({
  kind: "unexpected",
  status,
});

export const errorReply = (
  status: number,
  body: ApiErrorBodyFixture,
  retryAfter: string | null = null,
): ErrorReply => ({ kind: "error", status, body, retryAfter });

export const ERROR_BODIES = {
  rateLimited: errorRateLimited,
  overloaded: errorOverloaded,
  internal: errorInternal,
  themeNotFound: errorThemeNotFound,
  formatNotFound: errorFormatNotFound,
  validationError: errorValidationError,
} as const satisfies Readonly<Record<string, ApiErrorBodyFixture>>;

export const ERROR_CASES: readonly ErrorCase[] = [
  {
    name: "VALIDATION_ERROR",
    status: 400,
    body: errorValidationError,
    message: "The service rejected the request as invalid.",
  },
  {
    name: "PAYLOAD_TOO_LARGE",
    status: 413,
    body: errorPayloadTooLarge,
    message: "The document is too large to convert. The limit is 2 MB.",
  },
  {
    name: "NESTING_TOO_DEEP",
    status: 422,
    body: errorNestingTooDeep,
    message: "The document nests lists or quotations too deeply to convert.",
  },
  {
    name: "THEME_NOT_FOUND",
    status: 404,
    body: errorThemeNotFound,
    message: "The selected theme is no longer available. Another theme has been selected.",
  },
  {
    name: "FORMAT_NOT_FOUND",
    status: 404,
    body: errorFormatNotFound,
    message: "The selected format is no longer available. Another format has been selected.",
  },
  {
    name: "NOT_ACCEPTABLE",
    status: 406,
    body: errorNotAcceptable,
    message: "The service cannot produce the requested format.",
  },
  {
    name: "UNSUPPORTED_NODE",
    status: 422,
    body: errorUnsupportedNode,
    message:
      "The document contains Markdown that cannot be converted, such as raw HTML. Remove it, or turn off strict mode.",
  },
  {
    name: "UNSUPPORTED_FEATURE",
    status: 422,
    body: errorUnsupportedFeature,
    message:
      "The document uses a construct this format cannot render exactly. Turn off strict mode to convert it with a fallback.",
  },
  {
    name: "DIRECTIVE_ERROR",
    status: 422,
    body: errorDirectiveError,
    message: "A directive is unknown or has invalid attributes. Check the syntax guide.",
  },
  {
    name: "IMAGE_ERROR",
    status: 422,
    body: errorImageError,
    message: "An image could not be included. This service does not fetch remote or local images.",
  },
  {
    name: "THEME_EXTENSION_ERROR",
    status: 422,
    body: errorThemeExtensionError,
    message: "The selected theme is misconfigured for this format. Choose another theme.",
  },
  {
    name: "CONVERSION_TIMEOUT",
    status: 504,
    body: errorConversionTimeout,
    message: "The conversion took too long. Try a shorter document.",
  },
  {
    name: "RATE_LIMITED",
    status: 429,
    body: errorRateLimited,
    message: "Conversion limit reached. You can convert again in 23 s.",
  },
  {
    name: "OVERLOADED",
    status: 503,
    body: errorOverloaded,
    message: "The service is busy. You can convert again in 5 s.",
  },
  {
    name: "INTERNAL",
    status: 500,
    body: errorInternal,
    message: "The service failed unexpectedly.",
  },
  {
    name: "an unknown code",
    status: 409,
    body: errorUnknownCode,
    message: "The service returned an error (HTTP 409).",
  },
];

const fulfillPreflight = async (route: Route): Promise<void> => {
  await route.fulfill({ status: 204, headers: PREFLIGHT_HEADERS });
};

const fulfillError = async (route: Route, reply: ErrorReply): Promise<void> => {
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    "x-request-id": reply.body.error.requestId,
  };
  if (reply.retryAfter !== null) {
    headers["retry-after"] = reply.retryAfter;
  }
  await route.fulfill({ status: reply.status, headers, json: reply.body });
};

const fulfillUnexpected = async (route: Route, reply: UnexpectedReply): Promise<void> => {
  await route.fulfill({
    status: reply.status,
    headers: CORS_HEADERS,
    contentType: "text/html",
    body: UNEXPECTED_BODY,
  });
};

const fulfillConvert = async (route: Route, reply: ConvertReply): Promise<void> => {
  switch (reply.kind) {
    case "success":
      await route.fulfill({
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "content-type": DOCX_MEDIA_TYPE,
          "content-disposition": `attachment; filename="${reply.fileName}"; filename*=UTF-8''${encodeURIComponent(reply.fileName)}`,
          "x-convert-ms": String(reply.durationMs),
          "x-output-format": "docx",
          "x-conversion-warnings": String(reply.warnings),
          "x-request-id": CONVERT_REQUEST_ID,
        },
        body: DOCX_BODY,
      });
      return;
    case "error":
      await fulfillError(route, reply);
      return;
    case "unexpected":
      await fulfillUnexpected(route, reply);
      return;
    case "network":
      await route.abort("failed");
      return;
  }
};

const fulfillCatalogue = async (
  route: Route,
  reply: CatalogueReply,
  readyBody: object,
): Promise<void> => {
  switch (reply.kind) {
    case "ready":
      await route.fulfill({ status: 200, headers: CORS_HEADERS, json: readyBody });
      return;
    case "error":
      await fulfillError(route, reply);
      return;
    case "unexpected":
      await fulfillUnexpected(route, reply);
      return;
    case "network":
      await route.abort("failed");
      return;
  }
};

const fulfillThemeDetail = async (route: Route, themeId: string): Promise<void> => {
  const detail = THEME_DETAILS.get(themeId);
  if (detail === undefined) {
    await fulfillError(route, errorReply(404, errorThemeNotFound));
    return;
  }
  await route.fulfill({ status: 200, headers: CORS_HEADERS, json: detail });
};

const createGate = (): Gate => {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  return {
    wait: promise,
    release: () => {
      resolve(undefined);
    },
  };
};

const isForeignRequest = (url: URL): boolean =>
  (url.protocol === "http:" || url.protocol === "https:") &&
  url.origin !== APP_ORIGIN &&
  url.origin !== API_ORIGIN;

const isApiRequest = (url: URL): boolean =>
  url.origin === API_ORIGIN && url.pathname.startsWith("/v1/");

const isRemoteRequest = (url: URL): boolean => url.protocol === "https:";

export const mockApi = async (
  page: Page,
  options: Partial<ApiMockOptions> = {},
): Promise<ApiMock> => {
  let convertReply: ConvertReply = options.convert ?? SUCCESS_WITH_WARNINGS;
  let catalogueReply: CatalogueReply = options.catalogue ?? READY_CATALOGUE;
  let convertGate: Promise<void> | null = null;
  let catalogueGate: Promise<void> | null = null;
  let themeListRequests = 0;
  const convertBodies: string[] = [];

  await page.route(isForeignRequest, async (route) => {
    await route.abort("blockedbyclient");
  });

  await page.route(isApiRequest, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await fulfillPreflight(route);
      return;
    }
    const path = new URL(request.url()).pathname;
    if (path === "/v1/convert" && request.method() === "POST") {
      convertBodies.push(request.postData() ?? "");
      const gate = convertGate;
      const reply = convertReply;
      if (gate !== null) {
        await gate;
      }
      await fulfillConvert(route, reply);
      return;
    }
    if (path === "/v1/themes" || path === "/v1/formats") {
      if (path === "/v1/themes") {
        themeListRequests += 1;
      }
      const gate = catalogueGate;
      const reply = catalogueReply;
      if (gate !== null) {
        await gate;
      }
      const readyBody = path === "/v1/themes" && reply.kind === "ready" ? reply.themes : formatList;
      await fulfillCatalogue(route, reply, readyBody);
      return;
    }
    if (path.startsWith("/v1/themes/")) {
      await fulfillThemeDetail(route, decodeURIComponent(path.slice("/v1/themes/".length)));
      return;
    }
    await route.fulfill({
      status: 404,
      headers: CORS_HEADERS,
      json: { error: { code: "NOT_FOUND", message: "Not found.", details: {}, requestId: "x" } },
    });
  });

  return {
    convertBodies,
    themeListRequestCount: () => themeListRequests,
    replyToConvert: (reply) => {
      convertReply = reply;
    },
    replyToCatalogue: (reply) => {
      catalogueReply = reply;
    },
    holdConvert: () => {
      const gate = createGate();
      convertGate = gate.wait;
      return () => {
        convertGate = null;
        gate.release();
      };
    },
    holdCatalogue: () => {
      const gate = createGate();
      catalogueGate = gate.wait;
      return () => {
        catalogueGate = null;
        gate.release();
      };
    },
  };
};

const fulfillRemote = async (route: Route, reply: RemoteReply): Promise<void> => {
  switch (reply.kind) {
    case "body":
      await route.fulfill({
        status: reply.status,
        headers: { "access-control-allow-origin": "*" },
        contentType: "text/plain",
        body: reply.body,
      });
      return;
    case "network":
      await route.abort("failed");
      return;
  }
};

export const mockRemote = async (page: Page, initial: RemoteReply): Promise<RemoteMock> => {
  let current: RemoteReply = initial;
  let gate: Promise<void> | null = null;
  const requestedUrls: string[] = [];

  await page.route(isRemoteRequest, async (route) => {
    requestedUrls.push(route.request().url());
    const held = gate;
    const reply = current;
    if (held !== null) {
      await held;
    }
    await fulfillRemote(route, reply);
  });

  return {
    requestedUrls,
    reply: (reply) => {
      current = reply;
    },
    hold: () => {
      const created = createGate();
      gate = created.wait;
      return () => {
        gate = null;
        created.release();
      };
    },
  };
};
