import type { Locator } from "@playwright/test";
import type themeList from "../fixtures/api/theme-list.json";

export type ThemeListFixture = typeof themeList;

export type ThemeSummaryFixture = ThemeListFixture["themes"][number];

export interface ApiErrorBodyFixture {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: object;
    readonly requestId: string;
  };
}

export interface ErrorReply {
  readonly kind: "error";
  readonly status: number;
  readonly body: ApiErrorBodyFixture;
  readonly retryAfter: string | null;
}

export interface UnexpectedReply {
  readonly kind: "unexpected";
  readonly status: number;
}

export interface NetworkFailureReply {
  readonly kind: "network";
}

export interface ConvertSuccessReply {
  readonly kind: "success";
  readonly fileName: string;
  readonly durationMs: number;
  readonly warnings: number;
}

export type ConvertReply = ConvertSuccessReply | ErrorReply | UnexpectedReply | NetworkFailureReply;

export interface CatalogueReadyReply {
  readonly kind: "ready";
  readonly themes: ThemeListFixture;
}

export type CatalogueReply =
  CatalogueReadyReply | ErrorReply | UnexpectedReply | NetworkFailureReply;

export interface Gate {
  readonly wait: Promise<void>;
  readonly release: () => void;
}

export interface ApiMockOptions {
  readonly convert: ConvertReply;
  readonly catalogue: CatalogueReply;
}

export interface ApiMock {
  readonly convertBodies: readonly string[];
  readonly themeListRequestCount: () => number;
  readonly replyToConvert: (reply: ConvertReply) => void;
  readonly replyToCatalogue: (reply: CatalogueReply) => void;
  readonly holdConvert: () => () => void;
  readonly holdCatalogue: () => () => void;
}

export interface RemoteBodyReply {
  readonly kind: "body";
  readonly status: number;
  readonly body: string | Buffer;
}

export type RemoteReply = RemoteBodyReply | NetworkFailureReply;

export interface RemoteMock {
  readonly requestedUrls: readonly string[];
  readonly reply: (reply: RemoteReply) => void;
  readonly hold: () => () => void;
}

export interface ErrorCase {
  readonly name: string;
  readonly status: number;
  readonly body: ApiErrorBodyFixture;
  readonly message: string;
}

export interface FileFixture {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

export interface DroppedFile {
  readonly name: string;
  readonly content: string;
}

export interface ToolbarCase {
  readonly label: string;
  readonly typed: string | null;
  readonly expected: string;
}

export interface UrlRewriteCase {
  readonly name: string;
  readonly typed: string;
  readonly fetched: string;
  readonly opened: string;
}

export interface RemoteFailureCase {
  readonly name: string;
  readonly reply: RemoteReply;
  readonly message: string;
}

export interface RouteCase {
  readonly path: string;
  readonly heading: string;
  readonly title: string;
}

export interface ConverterLocators {
  readonly editor: Locator;
  readonly toolbar: Locator;
  readonly convertButton: Locator;
  readonly status: Locator;
  readonly alert: Locator;
  readonly themeSelect: Locator;
  readonly formatSelect: Locator;
  readonly fileNameInput: Locator;
  readonly sizeCounter: Locator;
  readonly fileInput: Locator;
}

export interface AxeFinding {
  readonly id: string;
  readonly targets: readonly string[];
}
