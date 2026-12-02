import { expect } from "@playwright/test";
import type { JSHandle, Locator, Page } from "@playwright/test";
import type { ConverterLocators, DroppedFile, FileFixture } from "../types/e2e";

export const LIMIT_BYTES = 2_000_000;
export const DROP_ZONE_TEXT = "Drop a Markdown file to open it.";

const APPLE_USER_AGENT = /Mac|iPhone|iPad|iPod/;
const LINE_WIDTH = 80;

export const converterLocators = (page: Page): ConverterLocators => ({
  editor: page.getByRole("textbox", { name: "Markdown document" }),
  toolbar: page.getByRole("toolbar", { name: "Editor" }),
  convertButton: page.getByRole("button", { name: /^(Convert and download|Converting\.\.\.)$/ }),
  status: page.getByRole("status"),
  alert: page.getByRole("alert").first(),
  themeSelect: page.getByRole("combobox", { name: "Theme", exact: true }),
  formatSelect: page.getByRole("combobox", { name: "Format", exact: true }),
  fileNameInput: page.getByRole("textbox", { name: "File name", exact: true }),
  sizeCounter: page.getByText(/^Size: /).first(),
  fileInput: page.locator('input[type="file"]'),
});

export const waitForThemeDetail = async (page: Page): Promise<void> => {
  await expect(
    page
      .getByRole("group", { name: "Table of contents" })
      .getByRole("radio", { name: /^Theme default \((on|off)\)$/ }),
  ).toBeVisible();
};

export const openConverter = async (page: Page): Promise<ConverterLocators> => {
  await page.goto("/");
  const locators = converterLocators(page);
  await expect(locators.themeSelect).toBeEnabled();
  await waitForThemeDetail(page);
  await expect(locators.editor).toContainText("Welcome to md2");
  return locators;
};

export const pauseClock = async (page: Page): Promise<void> => {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1_000);
};

export const usesAppleShortcuts = async (page: Page): Promise<boolean> =>
  APPLE_USER_AGENT.test(await page.evaluate(() => navigator.userAgent));

export const appModifier = async (page: Page): Promise<string> =>
  (await usesAppleShortcuts(page)) ? "Meta" : "Control";

export const editorModifier = async (page: Page): Promise<string> => {
  const editorUsesCommand = await page.evaluate(() => {
    const appleVendor = navigator.vendor.includes("Apple Computer");
    const ios =
      appleVendor && (/Mobile\/\w+/.test(navigator.userAgent) || navigator.maxTouchPoints > 2);
    return ios || navigator.platform.includes("Mac");
  });
  return editorUsesCommand ? "Meta" : "Control";
};

export const editorText = async (editor: Locator): Promise<string> =>
  (await editor.locator(".cm-line").allTextContents()).join("\n");

export const sizeText = async (page: Page): Promise<string> =>
  (await converterLocators(page).sizeCounter.textContent()) ?? "";

export const expectSampleKept = async (
  page: Page,
  sizeBefore: string,
  absentText: string,
): Promise<void> => {
  const { editor, sizeCounter } = converterLocators(page);
  await expect(editor).toContainText("# Welcome to md2");
  await expect(editor).not.toContainText(absentText);
  await expect(sizeCounter).toHaveText(sizeBefore);
};

const selectWholeDocument = async (page: Page): Promise<Locator> => {
  const { editor } = converterLocators(page);
  await editor.press(`${await editorModifier(page)}+a`);
  return editor;
};

export const replaceEditorText = async (page: Page, text: string): Promise<void> => {
  const editor = await selectWholeDocument(page);
  await page.keyboard.insertText(text);
  await expect.poll(async () => editorText(editor)).toBe(text);
};

export const clearEditor = async (page: Page): Promise<void> => {
  const { convertButton } = converterLocators(page);
  const editor = await selectWholeDocument(page);
  await editor.press("Delete");
  await expect(convertButton).toHaveAccessibleDescription("The document is empty.");
};

export const runToolbarAction = async (page: Page, label: string): Promise<void> => {
  const { toolbar } = converterLocators(page);
  const direct = toolbar.getByRole("button", { name: label, exact: true });
  if (await direct.isVisible()) {
    await direct.click();
    return;
  }
  await toolbar.getByRole("button", { name: "More actions" }).click();
  await toolbar.getByRole("listitem").getByRole("button", { name: label, exact: true }).click();
};

export const markdownFile = (name: string, content: string | Buffer): FileFixture => ({
  name,
  mimeType: "text/markdown",
  buffer: typeof content === "string" ? Buffer.from(content, "utf8") : content,
});

export const repeatedLines = (totalBytes: number, character: string): string => {
  const line = `${character.repeat(LINE_WIDTH - 1)}\n`;
  return line.repeat(Math.ceil(totalBytes / LINE_WIDTH));
};

export const openThroughPicker = async (page: Page, file: FileFixture): Promise<void> => {
  await converterLocators(page).fileInput.setInputFiles(file);
};

export const confirmReplacement = async (page: Page, name: string): Promise<void> => {
  const dialog = page.getByRole("dialog", { name: "Replace the current document?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(`The editor content will be replaced by ${name}.`);
  await dialog.getByRole("button", { name: "Replace" }).click();
  await expect(dialog).toBeHidden();
};

export const openLargeDocument = async (page: Page, content: string): Promise<void> => {
  await openThroughPicker(page, markdownFile("large.md", content));
  await confirmReplacement(page, "large.md");
};

const createDataTransfer = async (
  page: Page,
  files: readonly DroppedFile[],
): Promise<JSHandle<DataTransfer>> =>
  page.evaluateHandle((entries) => {
    const transfer = new DataTransfer();
    for (const entry of entries) {
      transfer.items.add(new File([entry.content], entry.name, { type: "text/markdown" }));
    }
    return transfer;
  }, files);

export const dragFilesOver = async (
  page: Page,
  files: readonly DroppedFile[],
): Promise<JSHandle<DataTransfer>> => {
  const { editor } = converterLocators(page);
  const dataTransfer = await createDataTransfer(page, files);
  await editor.dispatchEvent("dragenter", { dataTransfer });
  await editor.dispatchEvent("dragover", { dataTransfer });
  return dataTransfer;
};

export const dropFiles = async (page: Page, files: readonly DroppedFile[]): Promise<void> => {
  const { editor } = converterLocators(page);
  const dataTransfer = await dragFilesOver(page, files);
  await expect(page.getByText(DROP_ZONE_TEXT)).toBeVisible();
  await editor.dispatchEvent("drop", { dataTransfer });
  await expect(page.getByText(DROP_ZONE_TEXT)).toBeHidden();
};
