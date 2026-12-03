import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { APP_ORIGIN } from "../helpers/e2e-api";
import { converterLocators, editorText, replaceEditorText } from "../helpers/e2e-page";

const INDEX_LOCATION_PATTERN = /location = \/index\.html \{([^}]*)\}/;
const SUB_FILTER_PATTERN = /sub_filter "([^"]+)" "\$request_id";/;
const CSP_HEADER_PATTERN = /add_header Content-Security-Policy "([^"]+)"/;
const REQUEST_ID_VARIABLE = "$request_id";
const DROPPED_RESPONSE_HEADERS: readonly string[] = ["content-length", "content-encoding", "etag"];
const TYPED_TEXT = "# Typed under the production policy";

const indexLocationOfNginx = (): string => {
  const conf = readFileSync(join(import.meta.dirname, "../../nginx.conf"), "utf8");
  const block = INDEX_LOCATION_PATTERN.exec(conf)?.[1];
  if (block === undefined) {
    throw new Error("nginx.conf has no location = /index.html block.");
  }
  return block;
};

const captureOf = (pattern: RegExp, text: string, what: string): string => {
  const captured = pattern.exec(text)?.[1];
  if (captured === undefined) {
    throw new Error(`The index.html location of nginx.conf has no ${what}.`);
  }
  return captured;
};

const serveLikeNginx = async (page: Page): Promise<void> => {
  const block = indexLocationOfNginx();
  const placeholder = captureOf(SUB_FILTER_PATTERN, block, "sub_filter");
  const nonce = randomBytes(16).toString("hex");
  const policy = captureOf(CSP_HEADER_PATTERN, block, "Content-Security-Policy").replaceAll(
    REQUEST_ID_VARIABLE,
    nonce,
  );
  await page.route(`${APP_ORIGIN}/**`, async (route) => {
    if (route.request().resourceType() !== "document") {
      await route.fallback();
      return;
    }
    const response = await route.fetch();
    const headers = Object.fromEntries(
      Object.entries(response.headers()).filter(
        ([name]) => !DROPPED_RESPONSE_HEADERS.includes(name),
      ),
    );
    await route.fulfill({
      status: response.status(),
      headers: { ...headers, "content-security-policy": policy },
      body: (await response.text()).replace(placeholder, nonce),
    });
  });
};

test.describe("production Content-Security-Policy", () => {
  test("the editor is styled and shows its text", async ({ page }) => {
    await serveLikeNginx(page);
    await page.goto("/");
    const { editor } = converterLocators(page);
    await expect(editor).toContainText("# Welcome to md2");

    await expect(page.locator(".cm-scroller")).toHaveCSS("display", "flex");
    await expect(editor.locator(".cm-line").first()).toBeInViewport();

    await replaceEditorText(page, TYPED_TEXT);
    expect(await editorText(editor)).toBe(TYPED_TEXT);
    await expect(editor.locator(".cm-line").first()).toBeInViewport();
  });
});
