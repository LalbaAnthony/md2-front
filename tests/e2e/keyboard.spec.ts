import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import { editorText, openConverter, replaceEditorText } from "../helpers/e2e-page";

test.describe("keyboard only", () => {
  test("the first visit flow runs without a pointer", async ({ page }) => {
    const api = await mockApi(page);
    const { editor, toolbar, themeSelect, formatSelect, fileNameInput, convertButton, status } =
      await openConverter(page);
    await expect(page.getByText(/^Known limitations/)).toHaveCount(0);

    await page.keyboard.press("Tab");
    await expect(page.getByRole("combobox", { name: "Appearance" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(toolbar.getByRole("button", { name: "Bold", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(editor).toBeFocused();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(themeSelect).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(formatSelect).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page
        .getByRole("group", { name: "Table of contents" })
        .getByRole("radio", { name: "Theme default (off)" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page
        .getByRole("group", { name: "Title page" })
        .getByRole("radio", { name: "Theme default (off)" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Document metadata", { exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(fileNameInput).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Advanced", { exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(convertButton).toBeFocused();

    const downloadPromise = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("document.docx");
    await expect(status).toContainText("Converted to Word document (.docx) in 412 ms.");
    expect(api.convertBodies).toHaveLength(1);
  });

  test("Tab indents inside the editor, Escape then Tab leaves it", async ({ page }) => {
    await mockApi(page);
    const { editor, themeSelect } = await openConverter(page);
    await replaceEditorText(page, "item");
    await editor.press("Home");

    await page.keyboard.press("Tab");
    await expect(editor).toBeFocused();
    await expect.poll(async () => editorText(editor)).not.toBe("item");
    await expect.poll(async () => editorText(editor)).toMatch(/^\s+item$/);

    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(themeSelect).toBeFocused();
  });
});
