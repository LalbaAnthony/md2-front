import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import { converterLocators, openConverter, waitForThemeDetail } from "../helpers/e2e-page";

test.describe("first visit", () => {
  test("shows the sample document and the default settings", async ({ page }) => {
    await mockApi(page);
    const { editor, themeSelect, formatSelect, fileNameInput, convertButton, sizeCounter } =
      await openConverter(page);

    await expect(page).toHaveTitle("md2");
    await expect(page.getByRole("heading", { level: 1, name: "md2" })).toBeVisible();
    await expect(editor).toContainText("title: Welcome to md2");
    await expect(editor).toContainText("# Welcome to md2");
    await expect(editor).toContainText("## Text");
    await expect(themeSelect).toHaveValue("default");
    await expect(
      page.getByText(
        "Sober A4 layout, 11 pt sans serif body, no title page and no table of contents.",
      ),
    ).toBeVisible();
    await expect(formatSelect).toHaveValue("docx");
    await expect(formatSelect.getByRole("option", { selected: true })).toHaveText(
      "Word document (.docx)",
    );
    await expect(
      page
        .getByRole("group", { name: "Table of contents" })
        .getByRole("radio", { name: "Theme default (off)" }),
    ).toBeChecked();
    await expect(
      page
        .getByRole("group", { name: "Title page" })
        .getByRole("radio", { name: "Theme default (off)" }),
    ).toBeChecked();
    await page.getByText("Advanced", { exact: true }).click();
    await expect(page.getByRole("checkbox", { name: "Strict mode" })).not.toBeChecked();
    await expect(fileNameInput).toHaveValue("");
    await expect(fileNameInput).toHaveAttribute("placeholder", "document");
    await expect(page.getByText(".docx", { exact: true })).toBeVisible();
    await expect(sizeCounter).toHaveText(/^Size: \d+(\.\d)? kB of 2 MB\s*$/);
    await expect(convertButton).toBeEnabled();
    await expect(convertButton).toHaveAccessibleDescription("");
  });

  test("converts the sample and downloads the file named by the API", async ({ page }) => {
    const api = await mockApi(page);
    const { convertButton, status } = await openConverter(page);

    const downloadPromise = page.waitForEvent("download");
    await convertButton.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("document.docx");
    await expect(status).toContainText("Converted to Word document (.docx) in 412 ms.");
    await expect(status).toContainText(
      "2 warnings: some constructs were converted with a fallback.",
    );
    await expect(convertButton).toHaveText("Convert and download");
    expect(api.convertBodies).toHaveLength(1);
    const body = api.convertBodies[0] ?? "";
    expect(body).toContain('"theme":"default"');
    expect(body).toContain('"format":"docx"');
    expect(body).toContain('"strict":false');
    expect(body).toContain("# Welcome to md2");
    expect(body).not.toContain('"filename"');
    expect(body).not.toContain('"metadata"');
    expect(body).not.toContain('"tableOfContents"');
    expect(body).not.toContain('"titlePage"');
  });

  test("uses the singular sentence for a single warning and none without warning", async ({
    page,
  }) => {
    const api = await mockApi(page, {
      convert: { kind: "success", fileName: "document.docx", durationMs: 98, warnings: 1 },
    });
    const { convertButton, status } = await openConverter(page);

    const firstDownload = page.waitForEvent("download");
    await convertButton.click();
    await firstDownload;
    await expect(status).toContainText("Converted to Word document (.docx) in 98 ms.");
    await expect(status).toContainText("1 warning: a construct was converted with a fallback.");

    api.replyToConvert({ kind: "success", fileName: "document.docx", durationMs: 75, warnings: 0 });
    const secondDownload = page.waitForEvent("download");
    await convertButton.click();
    await secondDownload;
    await expect(status).toHaveText("Converted to Word document (.docx) in 75 ms.");
  });

  test("sends the chosen settings and links the warnings to the known limitations", async ({
    page,
  }) => {
    const api = await mockApi(page, {
      convert: { kind: "success", fileName: "report.docx", durationMs: 412, warnings: 2 },
    });
    const { themeSelect, fileNameInput, convertButton, status } = await openConverter(page);

    await themeSelect.selectOption({ label: "Academic" });
    await waitForThemeDetail(page);
    await expect(
      page
        .getByRole("group", { name: "Table of contents" })
        .getByRole("radio", { name: "Theme default (on)" }),
    ).toBeChecked();
    await page
      .getByRole("group", { name: "Title page" })
      .getByRole("radio", { name: "On", exact: true })
      .check();
    await page.getByText("Document metadata", { exact: true }).click();
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("  Quarterly report  ");
    const authors = page.getByRole("textbox", { name: "Authors", exact: true });
    await authors.fill("Ada Lovelace");
    await authors.press("Enter");
    await expect(page.getByRole("button", { name: "Remove Ada Lovelace" })).toBeVisible();
    await fileNameInput.fill(" report ");
    await page.getByText("Advanced", { exact: true }).click();
    await page.getByRole("checkbox", { name: "Strict mode" }).check();

    const downloadPromise = page.waitForEvent("download");
    await convertButton.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("report.docx");
    const body = api.convertBodies[0] ?? "";
    expect(body).toContain('"theme":"academic"');
    expect(body).toContain('"filename":"report"');
    expect(body).toContain('"title":"Quarterly report"');
    expect(body).toContain('"author":["Ada Lovelace"]');
    expect(body).toContain('"titlePage":true');
    expect(body).toContain('"strict":true');
    expect(body).not.toContain('"tableOfContents"');
    expect(body).not.toContain('"subtitle"');

    await expect(status).toContainText("See the known limitations.");
    await status.getByRole("link", { name: "the known limitations" }).click();
    const limitations = page.getByText("Known limitations (2)");
    await expect(limitations).toBeFocused();
    await expect(
      page.getByText(
        "Hyphenation is left to the reader, the document carries no hyphenation table.",
      ),
    ).toBeVisible();
  });

  test("does not call any API other than the mocked one", async ({ page }) => {
    const foreignRequests: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.origin !== "http://localhost:4173" && url.origin !== "http://localhost:3000") {
        foreignRequests.push(request.url());
      }
    });
    await mockApi(page);
    const { convertButton } = await openConverter(page);
    const downloadPromise = page.waitForEvent("download");
    await convertButton.click();
    await downloadPromise;
    await expect(converterLocators(page).status).toContainText("Converted to");
    expect(foreignRequests.filter((url) => !url.startsWith("blob:"))).toEqual([]);
  });
});
