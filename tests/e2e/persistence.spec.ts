import { expect, test } from "@playwright/test";
import { mockApi, themeListWithout } from "../helpers/e2e-api";
import {
  converterLocators,
  editorText,
  openConverter,
  replaceEditorText,
  runToolbarAction,
  waitForThemeDetail,
} from "../helpers/e2e-page";

const EDITED = "# Saved draft\n\nThis text survives a reload.";
const AUTOSAVE_SETTLE_MS = 800;

test.describe("autosave, restore and reset", () => {
  test("a reload restores the document and every setting", async ({ page }) => {
    await mockApi(page);
    const { themeSelect, fileNameInput } = await openConverter(page);

    await replaceEditorText(page, EDITED);
    await themeSelect.selectOption({ label: "Technical" });
    await waitForThemeDetail(page);
    await page
      .getByRole("group", { name: "Table of contents" })
      .getByRole("radio", { name: "On", exact: true })
      .check();
    await page
      .getByRole("group", { name: "Title page" })
      .getByRole("radio", { name: "Off", exact: true })
      .check();
    await page.getByText("Document metadata", { exact: true }).click();
    await page.getByRole("textbox", { name: "Subtitle", exact: true }).fill("Second edition");
    const keywords = page.getByRole("textbox", { name: "Keywords", exact: true });
    await keywords.fill("markdown");
    await keywords.press("Enter");
    await page.getByRole("textbox", { name: "Language", exact: true }).fill("fr-FR");
    await fileNameInput.fill("draft");
    await page.getByText("Advanced", { exact: true }).click();
    await page.getByRole("checkbox", { name: "Strict mode" }).check();
    await page.waitForTimeout(AUTOSAVE_SETTLE_MS);

    await page.reload();
    const restored = converterLocators(page);
    await expect(restored.themeSelect).toBeEnabled();

    await expect.poll(async () => editorText(restored.editor)).toBe(EDITED);
    await expect(restored.themeSelect).toHaveValue("technical");
    await expect(
      page
        .getByRole("group", { name: "Table of contents" })
        .getByRole("radio", { name: "On", exact: true }),
    ).toBeChecked();
    await expect(
      page
        .getByRole("group", { name: "Title page" })
        .getByRole("radio", { name: "Off", exact: true }),
    ).toBeChecked();
    await page.getByText("Document metadata", { exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Subtitle", exact: true })).toHaveValue(
      "Second edition",
    );
    await expect(page.getByRole("button", { name: "Remove markdown" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Language", exact: true })).toHaveValue("fr-FR");
    await expect(restored.fileNameInput).toHaveValue("draft");
    await page.getByText("Advanced", { exact: true }).click();
    await expect(page.getByRole("checkbox", { name: "Strict mode" })).toBeChecked();
    await expect(restored.status).toBeEmpty();
  });

  test("a restored theme that is no longer listed falls back to the default", async ({ page }) => {
    const api = await mockApi(page);
    const { themeSelect } = await openConverter(page);
    await themeSelect.selectOption({ label: "Corporate" });
    await waitForThemeDetail(page);
    await page.waitForTimeout(AUTOSAVE_SETTLE_MS);

    api.replyToCatalogue({ kind: "ready", themes: themeListWithout("corporate") });
    await page.reload();
    const restored = converterLocators(page);

    await expect(restored.themeSelect).toBeEnabled();
    await expect(restored.themeSelect).toHaveValue("default");
    await expect(restored.status).toHaveText(
      /^The theme corporate saved in this browser is no longer available\. Default is selected\.$/i,
    );
  });

  test("reset restores the first visit state and keeps the appearance", async ({ page }) => {
    await mockApi(page);
    const { editor, themeSelect, fileNameInput, toolbar } = await openConverter(page);
    const appearance = page.getByRole("combobox", { name: "Appearance" });
    await appearance.selectOption({ label: "Dark" });
    await replaceEditorText(page, EDITED);
    await themeSelect.selectOption({ label: "Academic" });
    await fileNameInput.fill("draft");

    await runToolbarAction(page, "Reset");
    const dialog = page.getByRole("dialog", { name: "Reset everything?" });
    await expect(dialog).toContainText(
      "The editor returns to the sample document and every setting to its default. Your current text will be replaced.",
    );
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Reset" }).click();

    await expect(dialog).toBeHidden();
    await expect(editor).toContainText("# Welcome to md2");
    await expect(themeSelect).toHaveValue("default");
    await expect(fileNameInput).toHaveValue("");
    await expect(appearance).toHaveValue("dark");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(toolbar.getByRole("button", { name: "Reset" })).toBeFocused();

    await page.reload();
    const restored = converterLocators(page);
    await expect(restored.themeSelect).toBeEnabled();
    await expect(restored.editor).toContainText("# Welcome to md2");
    await expect(restored.themeSelect).toHaveValue("default");
    await expect(restored.fileNameInput).toHaveValue("");
    await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveValue("dark");
  });

  test("cancelling the reset changes nothing", async ({ page }) => {
    await mockApi(page);
    const { editor, themeSelect } = await openConverter(page);
    await replaceEditorText(page, EDITED);
    await themeSelect.selectOption({ label: "Academic" });

    await runToolbarAction(page, "Reset");
    const dialog = page.getByRole("dialog", { name: "Reset everything?" });
    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect.poll(async () => editorText(editor)).toBe(EDITED);
    await expect(themeSelect).toHaveValue("academic");
  });
});
