import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { NETWORK_FAILURE, mockApi, mockRemote } from "../helpers/e2e-api";
import {
  LIMIT_BYTES,
  confirmReplacement,
  editorText,
  expectSampleKept,
  openConverter,
  runToolbarAction,
  sizeText,
} from "../helpers/e2e-page";
import type { RemoteFailureCase, UrlRewriteCase } from "../types/e2e";

const README = "# Remote readme\n\nFetched from a URL.";
const OK_REPLY = { kind: "body", status: 200, body: README } as const;
const BACKDROP_X = 4;
const BACKDROP_Y = 4;

const REWRITE_CASES: readonly UrlRewriteCase[] = [
  {
    name: "a GitHub blob page",
    typed: "https://github.com/owner/repo/blob/main/README.md?plain=1#usage",
    fetched: "https://raw.githubusercontent.com/owner/repo/main/README.md",
    opened: "raw.githubusercontent.com/owner/repo/main/README.md",
  },
  {
    name: "a gist page",
    typed: "https://gist.github.com/someone/0123abcd",
    fetched: "https://gist.githubusercontent.com/someone/0123abcd/raw",
    opened: "gist.githubusercontent.com/someone/0123abcd/raw",
  },
  {
    name: "a GitLab blob page in a nested namespace",
    typed: "https://gitlab.com/group/subgroup/project/-/blob/main/docs/guide.md#top",
    fetched: "https://gitlab.com/group/subgroup/project/-/raw/main/docs/guide.md",
    opened: "gitlab.com/group/subgroup/project/-/raw/main/docs/guide.md",
  },
  {
    name: "any other URL",
    typed: "  https://example.com/notes.md  ",
    fetched: "https://example.com/notes.md",
    opened: "example.com/notes.md",
  },
];

const FAILURE_CASES: readonly RemoteFailureCase[] = [
  {
    name: "a rejected fetch",
    reply: NETWORK_FAILURE,
    message:
      "The file could not be fetched. The server may not allow downloads from other websites, or it is unreachable.",
  },
  {
    name: "a status outside 2xx",
    reply: { kind: "body", status: 404, body: "Not found" },
    message: "The server answered with an error (HTTP 404).",
  },
  {
    name: "a body above the size limit",
    reply: { kind: "body", status: 200, body: Buffer.alloc(LIMIT_BYTES + 1, 0x61) },
    message: "This file is too large to convert (limit 2 MB).",
  },
  {
    name: "a body that is not UTF-8 text",
    reply: { kind: "body", status: 200, body: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]) },
    message: "This URL does not point to a text file.",
  },
];

const openUrlDialog = async (page: Page) => {
  await runToolbarAction(page, "Open URL");
  const dialog = page.getByRole("dialog", { name: "Open a URL" });
  await expect(dialog).toBeVisible();
  return {
    dialog,
    field: dialog.getByRole("textbox", { name: "URL of a Markdown file" }),
    openButton: dialog.getByRole("button", { name: /^(Open|Opening\.\.\.)$/ }),
    error: dialog.getByRole("alert"),
  };
};

test.describe("opening a URL", () => {
  for (const rewrite of REWRITE_CASES) {
    test(`${rewrite.name} is fetched from ${rewrite.fetched}`, async ({ page }) => {
      await mockApi(page);
      const remote = await mockRemote(page, OK_REPLY);
      const { editor, status } = await openConverter(page);
      const { dialog, field, openButton } = await openUrlDialog(page);

      await expect(field).toBeFocused();
      await field.fill(rewrite.typed);
      await openButton.click();

      await expect(dialog).toBeHidden();
      await confirmReplacement(page, rewrite.opened);
      await expect.poll(async () => editorText(editor)).toBe(README);
      await expect(status).toHaveText(`Opened ${rewrite.opened}.`);
      expect(remote.requestedUrls).toEqual([rewrite.fetched]);
    });
  }

  test("a value that is not a URL is refused before any request", async ({ page }) => {
    await mockApi(page);
    const remote = await mockRemote(page, OK_REPLY);
    await openConverter(page);
    const { dialog, field, openButton, error } = await openUrlDialog(page);

    await field.fill("notes.md");
    await openButton.click();

    await expect(error).toHaveText("Enter a full URL, starting with https://.");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription("Enter a full URL, starting with https://.");
    await expect(dialog).toBeVisible();
    expect(remote.requestedUrls).toEqual([]);
  });

  test("an http URL is refused before any request", async ({ page }) => {
    await mockApi(page);
    const remote = await mockRemote(page, OK_REPLY);
    await openConverter(page);
    const { field, error } = await openUrlDialog(page);

    await field.fill("http://example.com/notes.md");
    await field.press("Enter");

    await expect(error).toHaveText("Only https URLs can be opened.");
    expect(remote.requestedUrls).toEqual([]);
  });

  for (const failure of FAILURE_CASES) {
    test(`${failure.name} is reported in the dialog, which stays open`, async ({ page }) => {
      await mockApi(page);
      await mockRemote(page, failure.reply);
      await openConverter(page);
      const sizeBefore = await sizeText(page);
      const { dialog, field, openButton, error } = await openUrlDialog(page);

      await field.fill("https://example.com/notes.md");
      await openButton.click();

      await expect(error).toHaveText(failure.message);
      await expect(dialog).toBeVisible();
      await expect(openButton).toHaveText("Open");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expectSampleKept(page, sizeBefore, "Fetched from a URL.");
    });
  }

  test("a server that does not answer in time is reported in the dialog", async ({ page }) => {
    await page.clock.install();
    await mockApi(page);
    const remote = await mockRemote(page, OK_REPLY);
    await openConverter(page);
    const { dialog, field, openButton, error } = await openUrlDialog(page);
    remote.hold();

    await field.fill("https://example.com/slow.md");
    await openButton.click();
    await expect(openButton).toHaveText("Opening...");
    await expect(openButton).toHaveAttribute("aria-busy", "true");
    await page.clock.fastForward(15_000);

    await expect(error).toHaveText("The server did not answer in time.");
    await expect(dialog).toBeVisible();
    await expect(openButton).toHaveText("Open");
  });

  test("Cancel closes the dialog and returns focus to Open URL", async ({ page }) => {
    await mockApi(page);
    const remote = await mockRemote(page, OK_REPLY);
    const { toolbar } = await openConverter(page);
    const { dialog, field } = await openUrlDialog(page);

    await field.fill("https://example.com/notes.md");
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await expect(dialog).toBeHidden();
    await expect(toolbar.getByRole("button", { name: "Open URL" })).toBeFocused();
    expect(remote.requestedUrls).toEqual([]);
  });

  test("the close control and Escape close the dialog", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);

    const first = await openUrlDialog(page);
    await first.dialog.getByRole("button", { name: "Close" }).click();
    await expect(first.dialog).toBeHidden();

    const second = await openUrlDialog(page);
    await expect(second.field).toHaveValue("");
    await page.keyboard.press("Escape");
    await expect(second.dialog).toBeHidden();
  });

  test("a click on the backdrop closes the dialog, a drag from the field to it does not", async ({
    page,
  }) => {
    await mockApi(page);
    const { toolbar } = await openConverter(page);
    const { dialog, field } = await openUrlDialog(page);

    await field.fill("https://example.com/notes.md");
    const fieldBox = await field.boundingBox();
    if (fieldBox === null) {
      throw new Error("The URL field has no box.");
    }
    await page.mouse.move(fieldBox.x + fieldBox.width / 2, fieldBox.y + fieldBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(BACKDROP_X, BACKDROP_Y);
    await page.mouse.up();
    await expect(dialog).toBeVisible();

    await page.mouse.click(BACKDROP_X, BACKDROP_Y);
    await expect(dialog).toBeHidden();
    await expect(toolbar.getByRole("button", { name: "Open URL" })).toBeFocused();
  });
});
