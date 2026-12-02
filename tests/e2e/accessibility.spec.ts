import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { ERROR_BODIES, errorReply, mockApi } from "../helpers/e2e-api";
import {
  DROP_ZONE_TEXT,
  dragFilesOver,
  markdownFile,
  openConverter,
  openLargeDocument,
  openThroughPicker,
  repeatedLines,
  runToolbarAction,
  waitForThemeDetail,
} from "../helpers/e2e-page";
import type { AxeFinding } from "../types/e2e";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const COLOR_SCHEMES = ["light", "dark"] as const;
const STATIC_ROUTES = ["/legal", "/privacy", "/no/such/page"] as const;

const axeFindings = async (page: Page): Promise<readonly AxeFinding[]> => {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.map(String).join(" ")),
  }));
};

const expectNoViolation = async (page: Page): Promise<void> => {
  expect(await axeFindings(page)).toEqual([]);
};

const selectThemeWithLimitations = async (page: Page): Promise<void> => {
  await page.getByRole("combobox", { name: "Theme", exact: true }).selectOption({
    label: "Academic",
  });
  await waitForThemeDetail(page);
  await expect(page.getByText("Known limitations (2)")).toBeVisible();
};

test.describe("automated accessibility", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "axe runs on the Chromium projects.");

  for (const colorScheme of COLOR_SCHEMES) {
    test.describe(`in ${colorScheme} appearance`, () => {
      test.use({ colorScheme });

      test("the converter at rest", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await expectNoViolation(page);
      });

      for (const path of STATIC_ROUTES) {
        test(`${path} at rest`, async ({ page }) => {
          await mockApi(page);
          await page.goto(path);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await expectNoViolation(page);
        });
      }

      test("the URL dialog open, with an error", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await runToolbarAction(page, "Open URL");
        const dialog = page.getByRole("dialog", { name: "Open a URL" });
        await expect(dialog).toBeVisible();
        await expectNoViolation(page);

        await dialog.getByRole("textbox", { name: "URL of a Markdown file" }).fill("notes.md");
        await dialog.getByRole("button", { name: "Open", exact: true }).click();
        await expect(dialog.getByRole("alert")).toHaveText(
          "Enter a full URL, starting with https://.",
        );
        await expectNoViolation(page);
      });

      test("the syntax guide open", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await runToolbarAction(page, "Syntax");
        await expect(page.getByRole("dialog", { name: "Markdown syntax" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("the reset confirmation open", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await runToolbarAction(page, "Reset");
        await expect(page.getByRole("dialog", { name: "Reset everything?" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("the replace confirmation open", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await openThroughPicker(page, markdownFile("notes.md", "# Notes"));
        await expect(
          page.getByRole("dialog", { name: "Replace the current document?" }),
        ).toBeVisible();
        await expectNoViolation(page);
      });

      test("the known limitations disclosure open", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await selectThemeWithLimitations(page);
        await page.getByText("Known limitations (2)").click();
        await expect(
          page.getByText(
            "Hyphenation is left to the reader, the document carries no hyphenation table.",
          ),
        ).toBeVisible();
        await expectNoViolation(page);
      });

      test("the document metadata disclosure open, with a chip", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await page.getByText("Document metadata", { exact: true }).click();
        const authors = page.getByRole("textbox", { name: "Authors", exact: true });
        await authors.fill("Ada Lovelace");
        await authors.press("Enter");
        await expect(page.getByRole("button", { name: "Remove Ada Lovelace" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("the advanced disclosure open", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await page.getByText("Advanced", { exact: true }).click();
        await expect(page.getByRole("checkbox", { name: "Strict mode" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("during a conversion", async ({ page }) => {
        const api = await mockApi(page);
        const { convertButton } = await openConverter(page);
        api.holdConvert();
        await convertButton.click();
        await expect(convertButton).toHaveText("Converting...");
        await expectNoViolation(page);
      });

      test("after a success with warnings", async ({ page }) => {
        await mockApi(page);
        const { convertButton, status } = await openConverter(page);
        await selectThemeWithLimitations(page);
        const downloadPromise = page.waitForEvent("download");
        await convertButton.click();
        await downloadPromise;
        await expect(status).toContainText("See the known limitations.");
        await expectNoViolation(page);
      });

      test("after a failure with a reference", async ({ page }) => {
        await mockApi(page, { convert: errorReply(500, ERROR_BODIES.internal) });
        const { convertButton, alert } = await openConverter(page);
        await convertButton.click();
        await expect(alert.getByRole("button", { name: "Copy reference" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("after a catalogue failure", async ({ page }) => {
        await mockApi(page, { catalogue: errorReply(500, ERROR_BODIES.internal) });
        await page.goto("/");
        await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
        await expectNoViolation(page);
      });

      test("during a countdown", async ({ page }) => {
        await mockApi(page, { convert: errorReply(429, ERROR_BODIES.rateLimited) });
        const { convertButton } = await openConverter(page);
        await convertButton.click();
        await expect(convertButton).toHaveAccessibleDescription(/^Available again in \d+ s$/);
        await expectNoViolation(page);
      });

      test("with the size counter in the warning state", async ({ page }) => {
        await mockApi(page);
        const { sizeCounter } = await openConverter(page);
        await openLargeDocument(page, repeatedLines(1_850_000, "a"));
        await expect(sizeCounter).toContainText("Close to the size limit.");
        await expectNoViolation(page);
      });

      test("with the size counter over the limit", async ({ page }) => {
        await mockApi(page);
        const { sizeCounter } = await openConverter(page);
        await openLargeDocument(page, repeatedLines(1_200_000, '"'));
        await expect(sizeCounter).toContainText("Too large to convert. Remove some content.");
        await expectNoViolation(page);
      });

      test("with a file dragged over the editor", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);
        await dragFilesOver(page, [{ name: "notes.md", content: "# Notes" }]);
        await expect(page.getByText(DROP_ZONE_TEXT)).toBeVisible();
        await expectNoViolation(page);
      });
    });
  }
});
