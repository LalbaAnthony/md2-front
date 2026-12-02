import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import {
  DROP_ZONE_TEXT,
  LIMIT_BYTES,
  clearEditor,
  confirmReplacement,
  converterLocators,
  dragFilesOver,
  dropFiles,
  editorModifier,
  editorText,
  expectSampleKept,
  markdownFile,
  openConverter,
  openThroughPicker,
  runToolbarAction,
  sizeText,
} from "../helpers/e2e-page";

const NOTES_BODY = "Opened from a local file.";
const NOTES = `# Notes\n\n${NOTES_BODY}`;
const REPLACE_DIALOG = "Replace the current document?";

test.describe("opening a local file with the picker", () => {
  test("Open file opens the picker, then replaces the document after confirmation", async ({
    page,
  }) => {
    await mockApi(page);
    const { editor, status, fileNameInput, fileInput } = await openConverter(page);
    await expect(fileInput).toHaveAttribute(
      "accept",
      ".md,.markdown,.mdown,.txt,text/markdown,text/plain",
    );

    const chooserPromise = page.waitForEvent("filechooser");
    await runToolbarAction(page, "Open file");
    const chooser = await chooserPromise;
    expect(chooser.isMultiple()).toBe(false);
    await chooser.setFiles(markdownFile("notes.md", NOTES));
    await confirmReplacement(page, "notes.md");

    await expect.poll(async () => editorText(editor)).toBe(NOTES);
    await expect(editor).toBeFocused();
    await expect(status).toHaveText("Opened notes.md.");
    await expect(fileNameInput).toHaveValue("");

    await page.keyboard.press(`${await editorModifier(page)}+z`);
    await expect(editor).toContainText("# Welcome to md2");
  });

  test("cancelling the replacement leaves the document as it was", async ({ page }) => {
    await mockApi(page);
    const { status } = await openConverter(page);
    const sizeBefore = await sizeText(page);

    await openThroughPicker(page, markdownFile("notes.md", NOTES));
    const dialog = page.getByRole("dialog", { name: REPLACE_DIALOG });
    await expect(dialog).toContainText("The editor content will be replaced by notes.md.");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await expect(dialog).toBeHidden();
    await expectSampleKept(page, sizeBefore, NOTES_BODY);
    await expect(status).toBeEmpty();
  });

  test("Escape cancels the replacement", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);
    const sizeBefore = await sizeText(page);

    await openThroughPicker(page, markdownFile("notes.md", NOTES));
    const dialog = page.getByRole("dialog", { name: REPLACE_DIALOG });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expectSampleKept(page, sizeBefore, NOTES_BODY);
  });

  test("an empty editor is replaced without confirmation", async ({ page }) => {
    await mockApi(page);
    const { editor, status } = await openConverter(page);
    await clearEditor(page);

    await openThroughPicker(page, markdownFile("notes.md", NOTES));

    await expect.poll(async () => editorText(editor)).toBe(NOTES);
    await expect(page.getByRole("dialog", { name: REPLACE_DIALOG })).toBeHidden();
    await expect(status).toHaveText("Opened notes.md.");
  });

  test("an empty file is accepted", async ({ page }) => {
    await mockApi(page);
    const { convertButton, status } = await openConverter(page);

    await openThroughPicker(page, markdownFile("empty.md", ""));
    await confirmReplacement(page, "empty.md");

    await expect(status).toHaveText("Opened empty.md.");
    await expect(convertButton).toHaveAccessibleDescription("The document is empty.");
  });

  test("a leading byte order mark is removed", async ({ page }) => {
    await mockApi(page);
    const { editor } = await openConverter(page);

    await openThroughPicker(
      page,
      markdownFile("bom.md", Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(NOTES)])),
    );
    await confirmReplacement(page, "bom.md");

    await expect.poll(async () => editorText(editor)).toBe(NOTES);
  });

  test("a file above the size limit is refused", async ({ page }) => {
    await mockApi(page);
    const { alert } = await openConverter(page);
    const sizeBefore = await sizeText(page);

    await openThroughPicker(page, markdownFile("huge.md", Buffer.alloc(LIMIT_BYTES + 1, 0x61)));

    await expect(alert).toHaveText("This file is too large to convert (limit 2 MB).");
    await expect(page.getByRole("dialog", { name: REPLACE_DIALOG })).toBeHidden();
    await expectSampleKept(page, sizeBefore, "a".repeat(40));
  });

  test("a file that is not UTF-8 text is refused", async ({ page }) => {
    await mockApi(page);
    const { alert } = await openConverter(page);
    const sizeBefore = await sizeText(page);

    await openThroughPicker(page, markdownFile("latin1.md", Buffer.from([0x63, 0x61, 0x66, 0xe9])));

    await expect(alert).toHaveText("This file is not UTF-8 text.");
    await expectSampleKept(page, sizeBefore, "caf�");
  });

  test("a file containing a NUL character is refused", async ({ page }) => {
    await mockApi(page);
    const { alert } = await openConverter(page);

    await openThroughPicker(page, markdownFile("binary.md", "text\u0000more"));

    await expect(alert).toHaveText("This file is not UTF-8 text.");
  });
});

test.describe("opening a local file with drag and drop", () => {
  test.skip(({ isMobile }) => isMobile, "Drag and drop runs on the desktop projects.");

  test("dropping a file shows the drop zone, then replaces the document after confirmation", async ({
    page,
  }) => {
    await mockApi(page);
    const { editor, status } = await openConverter(page);

    await dropFiles(page, [{ name: "notes.md", content: NOTES }]);
    await confirmReplacement(page, "notes.md");

    await expect.poll(async () => editorText(editor)).toBe(NOTES);
    await expect(status).toHaveText("Opened notes.md.");
  });

  test("cancelling a dropped file leaves the document as it was", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);
    const sizeBefore = await sizeText(page);

    await dropFiles(page, [{ name: "notes.md", content: NOTES }]);
    const dialog = page.getByRole("dialog", { name: REPLACE_DIALOG });
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await expect(dialog).toBeHidden();
    await expectSampleKept(page, sizeBefore, NOTES_BODY);
  });

  test("a file dropped into an empty editor is opened once", async ({ page }) => {
    await mockApi(page);
    const { editor, status } = await openConverter(page);
    await clearEditor(page);

    await dropFiles(page, [{ name: "notes.md", content: NOTES }]);

    await expect(status).toHaveText("Opened notes.md.");
    await expect.poll(async () => editorText(editor)).toBe(NOTES);
  });

  test("dropping several files is refused", async ({ page }) => {
    await mockApi(page);
    const { alert } = await openConverter(page);
    const sizeBefore = await sizeText(page);

    await dropFiles(page, [
      { name: "one.md", content: "# One" },
      { name: "two.md", content: "# Two" },
    ]);

    await expect(alert).toHaveText("Drop one file at a time.");
    await expect(page.getByRole("dialog", { name: REPLACE_DIALOG })).toBeHidden();
    await expectSampleKept(page, sizeBefore, "# One");
  });

  test("the drop zone disappears when the file leaves the editor", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);
    const { editor } = converterLocators(page);

    const dataTransfer = await dragFilesOver(page, [{ name: "notes.md", content: NOTES }]);
    await expect(page.getByText(DROP_ZONE_TEXT)).toBeVisible();
    await editor.dispatchEvent("dragleave", { dataTransfer });

    await expect(page.getByText(DROP_ZONE_TEXT)).toBeHidden();
  });
});
