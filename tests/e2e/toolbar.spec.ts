import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import {
  appModifier,
  clearEditor,
  editorModifier,
  editorText,
  openConverter,
  replaceEditorText,
  runToolbarAction,
} from "../helpers/e2e-page";
import type { ToolbarCase } from "../types/e2e";

const FORMATTING_ORDER = [
  "Bold",
  "Italic",
  "Inline code",
  "Link",
  "Heading",
  "List",
  "Numbered list",
  "Code block",
  "Table",
  "Callout",
  "Page break",
  "Table of contents",
] as const;

const DOCUMENT_ACTIONS = ["Open file", "Open URL", "Syntax", "Reset"] as const;

const TOOLBAR_CASES: readonly ToolbarCase[] = [
  { label: "Bold", typed: "x", expected: "**x**" },
  { label: "Italic", typed: "x", expected: "_x_" },
  { label: "Inline code", typed: "x", expected: "`x`" },
  { label: "Link", typed: "x", expected: "[](x)" },
  { label: "Heading", typed: "x", expected: "## x" },
  { label: "List", typed: "x", expected: "- x" },
  { label: "Numbered list", typed: "x", expected: "1. x" },
  { label: "Code block", typed: "x", expected: "```\nx\n```" },
  {
    label: "Table",
    typed: "x",
    expected: [
      "| x | Column 2 | Column 3 |",
      "| -------- | -------- | -------- |",
      "| Cell     | Cell     | Cell     |",
      "| Cell     | Cell     | Cell     |",
    ].join("\n"),
  },
  { label: "Callout", typed: "x", expected: ':::callout{type=info title="Title"}\nx\n:::' },
  { label: "Page break", typed: null, expected: "::pagebreak" },
  { label: "Table of contents", typed: null, expected: "::toc" },
];

const SHORTCUT_SUFFIX = /\s*(Ctrl|Cmd)\+[A-Z]\s*$/;

test.describe("toolbar", () => {
  for (const toolbarCase of TOOLBAR_CASES) {
    test(`${toolbarCase.label} inserts its Markdown in an empty document`, async ({ page }) => {
      await mockApi(page);
      const { editor } = await openConverter(page);
      await clearEditor(page);

      await runToolbarAction(page, toolbarCase.label);
      await expect(editor).toBeFocused();
      if (toolbarCase.typed !== null) {
        await page.keyboard.type(toolbarCase.typed);
      }

      await expect.poll(async () => editorText(editor)).toBe(toolbarCase.expected);
    });
  }

  test("Bold wraps the selection and unwraps it on a second press", async ({ page }) => {
    await mockApi(page);
    const { editor } = await openConverter(page);
    await clearEditor(page);
    await editor.pressSequentially("word");
    await editor.press(`${await editorModifier(page)}+a`);

    await runToolbarAction(page, "Bold");
    await expect.poll(async () => editorText(editor)).toBe("**word**");

    await runToolbarAction(page, "Bold");
    await expect.poll(async () => editorText(editor)).toBe("word");
  });

  test("Heading toggles its prefix on every selected line", async ({ page }) => {
    await mockApi(page);
    const { editor } = await openConverter(page);
    await replaceEditorText(page, "one\ntwo");
    await editor.press(`${await editorModifier(page)}+a`);

    await runToolbarAction(page, "Heading");
    await expect.poll(async () => editorText(editor)).toBe("## one\n## two");

    await runToolbarAction(page, "Heading");
    await expect.poll(async () => editorText(editor)).toBe("one\ntwo");
  });

  test("the editor shortcuts format the selection and stay undoable", async ({ page }) => {
    await mockApi(page);
    const { editor } = await openConverter(page);
    const modifier = await editorModifier(page);
    await replaceEditorText(page, "word");
    await editor.press(`${modifier}+a`);

    await editor.press(`${modifier}+b`);
    await expect.poll(async () => editorText(editor)).toBe("**word**");
    await editor.press(`${modifier}+z`);
    await expect.poll(async () => editorText(editor)).toBe("word");

    await editor.press(`${modifier}+a`);
    await editor.press(`${modifier}+i`);
    await expect.poll(async () => editorText(editor)).toBe("_word_");
    await editor.press(`${modifier}+k`);
    await expect.poll(async () => editorText(editor)).toBe("_[word](https://)_");
  });

  test("arrow keys, Home and End move between the buttons with a single tab stop", async ({
    page,
  }) => {
    await mockApi(page);
    const { toolbar } = await openConverter(page);
    const bold = toolbar.getByRole("button", { name: "Bold", exact: true });
    const italic = toolbar.getByRole("button", { name: "Italic", exact: true });
    const reset = toolbar.getByRole("button", { name: "Reset", exact: true });

    await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1);
    await bold.focus();
    await page.keyboard.press("ArrowRight");
    await expect(italic).toBeFocused();
    await page.keyboard.press("End");
    await expect(reset).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(bold).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(reset).toBeFocused();
    await page.keyboard.press("Home");
    await expect(bold).toBeFocused();
    await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1);
    await expect(bold).toHaveAttribute("tabindex", "0");
  });

  test("an icon-only button shows its name and shortcut on hover and focus, Escape hides it", async ({
    page,
  }) => {
    await mockApi(page);
    const { toolbar } = await openConverter(page);
    const shortcut = (await appModifier(page)) === "Meta" ? "Cmd+B" : "Ctrl+B";
    const bold = toolbar.getByRole("button", { name: "Bold", exact: true });
    const tooltip = page.getByRole("tooltip");

    await bold.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("Bold");
    await expect(tooltip).toContainText(shortcut);
    await expect(bold).toHaveAccessibleDescription(shortcut);

    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();

    await bold.focus();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
    await expect(bold).toBeFocused();
  });

  test("Syntax opens the guide, which closes back onto its button", async ({
    page,
    context,
    browserName,
  }) => {
    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    }
    await mockApi(page);
    const { toolbar } = await openConverter(page);

    await runToolbarAction(page, "Syntax");
    const dialog = page.getByRole("dialog", { name: "Markdown syntax" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Front matter" })).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Keyboard" })).toBeAttached();
    await expect(dialog).toContainText("Escape, then Tab");

    const copy = dialog.getByRole("button", { name: "Copy", exact: true }).first();
    await copy.click();
    await expect(dialog.getByRole("button", { name: "Copied", exact: true })).toBeVisible();

    await dialog.getByRole("button", { name: "Close" }).last().click();
    await expect(dialog).toBeHidden();
    await expect(toolbar.getByRole("button", { name: "Syntax", exact: true })).toBeFocused();
  });
});

test.describe("toolbar overflow at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the formatting actions that do not fit move into More actions, in order", async ({
    page,
  }) => {
    await mockApi(page);
    const { toolbar } = await openConverter(page);
    const more = toolbar.getByRole("button", { name: "More actions" });

    await expect(more).toBeVisible();
    for (const label of DOCUMENT_ACTIONS) {
      await expect(toolbar.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await expect(toolbar.getByRole("button", { name: "Bold", exact: true })).toBeVisible();

    await more.click();
    const menuItems = toolbar.getByRole("listitem").getByRole("button");
    await expect(menuItems.first()).toBeFocused();
    const menuNames = (await menuItems.allInnerTexts()).map((text) =>
      text.replace(SHORTCUT_SUFFIX, "").trim(),
    );
    const expectedHidden = FORMATTING_ORDER.slice(FORMATTING_ORDER.length - menuNames.length);
    expect(menuNames.length).toBeGreaterThan(0);
    expect(menuNames).toEqual(expectedHidden);

    await page.keyboard.press("Escape");
    await expect(menuItems.first()).toBeHidden();
    for (const label of FORMATTING_ORDER.slice(0, FORMATTING_ORDER.length - menuNames.length)) {
      await expect(toolbar.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
  });

  test("a menu action runs and closes the menu", async ({ page }) => {
    await mockApi(page);
    const { toolbar, editor } = await openConverter(page);
    await clearEditor(page);

    await toolbar.getByRole("button", { name: "More actions" }).click();
    const item = toolbar
      .getByRole("listitem")
      .getByRole("button", { name: "Table of contents", exact: true });
    await item.click();

    await expect(item).toBeHidden();
    await expect.poll(async () => editorText(editor)).toBe("::toc");
    await expect(editor).toBeFocused();
  });

  test("nothing scrolls horizontally", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("toolbar at 320 px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("keeps the document actions visible and nothing scrolls horizontally", async ({ page }) => {
    await mockApi(page);
    const { toolbar } = await openConverter(page);

    for (const label of DOCUMENT_ACTIONS) {
      await expect(toolbar.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
