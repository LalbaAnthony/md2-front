import { expect, test } from "@playwright/test";
import {
  ERROR_BODIES,
  NETWORK_FAILURE,
  READY_CATALOGUE,
  errorReply,
  mockApi,
  unexpectedReply,
} from "../helpers/e2e-api";
import {
  appModifier,
  clearEditor,
  converterLocators,
  editorText,
  openConverter,
  openLargeDocument,
  repeatedLines,
  replaceEditorText,
} from "../helpers/e2e-page";

const WARNING_DOCUMENT_BYTES = 1_850_000;
const OVER_LIMIT_DOCUMENT_BYTES = 1_200_000;

test.describe("Convert availability", () => {
  test("is disabled while the catalogue loads", async ({ page }) => {
    const api = await mockApi(page);
    const release = api.holdCatalogue();
    await page.goto("/");
    const { convertButton, themeSelect, formatSelect } = converterLocators(page);

    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("Loading themes and formats...");
    await expect(page.getByText("Loading themes and formats...", { exact: true })).toBeVisible();
    await expect(themeSelect).toBeDisabled();
    await expect(themeSelect).toContainText("Loading themes...");
    await expect(formatSelect).toContainText("Loading formats...");

    release();
    await expect(themeSelect).toBeEnabled();
    await expect(convertButton).toBeEnabled();
    await expect(convertButton).toHaveAccessibleDescription("");
  });

  test("is disabled when the catalogue failed, until Try again succeeds", async ({ page }) => {
    const api = await mockApi(page, { catalogue: errorReply(500, ERROR_BODIES.internal) });
    await page.goto("/");
    const { convertButton, themeSelect } = converterLocators(page);

    await expect(page.getByText("Themes and formats could not be loaded.")).toBeVisible();
    await expect(page.getByText("The service failed unexpectedly.")).toBeVisible();
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("Themes and formats are unavailable.");

    api.replyToCatalogue(READY_CATALOGUE);
    await page.getByRole("button", { name: "Try again" }).click();

    await expect(themeSelect).toBeEnabled();
    await expect(convertButton).toBeEnabled();
  });

  test("a catalogue network failure shows the network message", async ({ page }) => {
    await mockApi(page, { catalogue: NETWORK_FAILURE });
    await page.goto("/");

    await expect(page.getByText("Themes and formats could not be loaded.")).toBeVisible();
    await expect(
      page.getByText("The service could not be reached. Check your connection and try again."),
    ).toBeVisible();
    await expect(converterLocators(page).convertButton).toHaveAccessibleDescription(
      "Themes and formats are unavailable.",
    );
  });

  test("a catalogue response that fails its schema is an unexpected response", async ({ page }) => {
    await mockApi(page, { catalogue: unexpectedReply(200) });
    await page.goto("/");

    await expect(page.getByText("Themes and formats could not be loaded.")).toBeVisible();
    await expect(
      page.getByText("The service returned an unexpected response (HTTP 200)."),
    ).toBeVisible();
  });

  test("is busy during a conversion while the editor and settings stay editable", async ({
    page,
  }) => {
    const api = await mockApi(page);
    const { convertButton, themeSelect } = await openConverter(page);
    const release = api.holdConvert();

    await convertButton.click();

    await expect(convertButton).toHaveText("Converting...");
    await expect(convertButton).toHaveAttribute("aria-busy", "true");
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("");
    await replaceEditorText(page, "# Edited while converting");
    await expect(themeSelect).toBeEnabled();

    const downloadPromise = page.waitForEvent("download");
    release();
    await downloadPromise;
    await expect(convertButton).toHaveText("Convert and download");
    await expect(convertButton).not.toHaveAttribute("aria-busy");
    await expect(convertButton).toBeEnabled();
    expect(api.convertBodies[0]).toContain("# Welcome to md2");
  });

  test("is disabled for an empty document", async ({ page }) => {
    await mockApi(page);
    const { convertButton } = await openConverter(page);

    await clearEditor(page);
    await expect(convertButton).toBeDisabled();
    await expect(page.getByText("The document is empty.", { exact: true })).toBeVisible();

    await converterLocators(page).editor.pressSequentially("   ");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.keyboard.type("  ");
    await expect(convertButton).toHaveAccessibleDescription("The document is empty.");
    await expect(convertButton).toBeDisabled();
  });

  test("is disabled for an invalid file name", async ({ page }) => {
    await mockApi(page);
    const { convertButton, fileNameInput } = await openConverter(page);

    await fileNameInput.fill("report/2026");

    await expect(
      page.getByText("Use only letters A to Z, digits, spaces, dots, hyphens and underscores."),
    ).toBeVisible();
    await expect(fileNameInput).toHaveAttribute("aria-invalid", "true");
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("Fix the file name.");

    await fileNameInput.fill("report 2026_v1.final");
    await expect(convertButton).toBeEnabled();
    await expect(fileNameInput).not.toHaveAttribute("aria-invalid");
  });

  test("shows the first unmet reason only", async ({ page }) => {
    await mockApi(page);
    const { convertButton, fileNameInput } = await openConverter(page);

    await fileNameInput.fill("bad/name");
    await clearEditor(page);

    await expect(convertButton).toHaveAccessibleDescription("The document is empty.");
    await expect(page.getByText("Fix the file name.", { exact: true })).toHaveCount(0);
  });

  test("Mod-Enter announces the reason when Convert is disabled and sends nothing", async ({
    page,
  }) => {
    const api = await mockApi(page);
    const { editor, status } = await openConverter(page);
    await clearEditor(page);

    await editor.press(`${await appModifier(page)}+Enter`);
    await expect(status).toHaveText("The document is empty.");

    await page.getByRole("heading", { level: 1, name: "md2" }).focus();
    await page.keyboard.press(`${await appModifier(page)}+Enter`);
    await expect(status).toHaveText("The document is empty.");
    expect(api.convertBodies).toHaveLength(0);
  });

  test("Mod-Enter converts from the editor and from elsewhere on the view", async ({ page }) => {
    const api = await mockApi(page);
    const { editor, fileNameInput } = await openConverter(page);
    const before = await editorText(editor);

    const fromEditor = page.waitForEvent("download");
    await editor.press(`${await appModifier(page)}+Enter`);
    await fromEditor;
    expect(api.convertBodies).toHaveLength(1);
    expect(await editorText(editor)).toBe(before);

    const fromField = page.waitForEvent("download");
    await fileNameInput.press(`${await appModifier(page)}+Enter`);
    await fromField;
    expect(api.convertBodies).toHaveLength(2);
  });
});

test.describe("size counter", () => {
  test("warns close to the limit and keeps Convert enabled", async ({ page }) => {
    await mockApi(page);
    const { convertButton, sizeCounter } = await openConverter(page);

    await openLargeDocument(page, repeatedLines(WARNING_DOCUMENT_BYTES, "a"));

    await expect(sizeCounter).toContainText("Close to the size limit.");
    await expect(sizeCounter).toContainText(/Size: 1\.8\d MB of 2 MB/);
    await expect(convertButton).toBeEnabled();
  });

  test("refuses a request above the limit and never sends it", async ({ page }) => {
    const api = await mockApi(page);
    const { convertButton, sizeCounter, editor, status } = await openConverter(page);

    await openLargeDocument(page, repeatedLines(OVER_LIMIT_DOCUMENT_BYTES, '"'));

    await expect(sizeCounter).toContainText("Too large to convert. Remove some content.");
    await expect(sizeCounter).toContainText(/Size: 2\.\d+ MB of 2 MB/);
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("The document is too large.");

    await editor.press(`${await appModifier(page)}+Enter`);
    await expect(status).toHaveText("The document is too large.");
    expect(api.convertBodies).toHaveLength(0);
  });
});
