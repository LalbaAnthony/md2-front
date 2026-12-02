import { expect, test } from "@playwright/test";
import {
  ERROR_BODIES,
  ERROR_CASES,
  NETWORK_FAILURE,
  READY_CATALOGUE,
  SUCCESS_WITH_WARNINGS,
  errorReply,
  mockApi,
  themeListWithout,
  unexpectedReply,
} from "../helpers/e2e-api";
import { openConverter, waitForThemeDetail } from "../helpers/e2e-page";

test.describe("conversion failures", () => {
  for (const errorCase of ERROR_CASES) {
    test(`${errorCase.name} shows its message and the reference`, async ({ page }) => {
      await mockApi(page, { convert: errorReply(errorCase.status, errorCase.body) });
      const { convertButton, alert, status } = await openConverter(page);

      await convertButton.click();

      await expect(alert).toContainText(errorCase.message);
      await expect(alert).toContainText(`Reference: ${errorCase.body.error.requestId}`);
      await expect(alert.getByRole("button", { name: "Copy reference" })).toBeVisible();
      await expect(alert).not.toContainText(errorCase.body.error.message);
      await expect(status).toBeEmpty();
    });
  }

  test("a network failure shows its message without reference", async ({ page }) => {
    await mockApi(page, { convert: NETWORK_FAILURE });
    const { convertButton, alert } = await openConverter(page);

    await convertButton.click();

    await expect(alert).toHaveText(
      "The service could not be reached. Check your connection and try again.",
    );
    await expect(alert.getByRole("button", { name: "Copy reference" })).toHaveCount(0);
  });

  test("an unexpected response shows its status without reference", async ({ page }) => {
    await mockApi(page, { convert: unexpectedReply(502) });
    const { convertButton, alert } = await openConverter(page);

    await convertButton.click();

    await expect(alert).toHaveText("The service returned an unexpected response (HTTP 502).");
    await expect(alert.getByRole("button", { name: "Copy reference" })).toHaveCount(0);
  });

  test("a conversion that outlives the client timeout shows the timeout message", async ({
    page,
  }) => {
    await page.clock.install();
    const api = await mockApi(page);
    const { convertButton, alert } = await openConverter(page);
    api.holdConvert();

    await convertButton.click();
    await expect(convertButton).toHaveText("Converting...");
    await page.clock.fastForward("01:00");

    await expect(alert).toHaveText("The service did not answer in time. Try again.");
    await expect(convertButton).toHaveText("Convert and download");
    expect(api.convertBodies).toHaveLength(1);
  });

  test("Copy reference copies the request identifier and confirms it", async ({
    page,
    context,
    browserName,
  }) => {
    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    }
    await mockApi(page, { convert: errorReply(500, ERROR_BODIES.internal) });
    const { convertButton, alert } = await openConverter(page);

    await convertButton.click();
    await alert.getByRole("button", { name: "Copy reference" }).click();

    await expect(alert.getByRole("button", { name: "Copied" })).toBeVisible();
    if (browserName === "chromium") {
      expect(await page.evaluate(async () => navigator.clipboard.readText())).toBe(
        ERROR_BODIES.internal.error.requestId,
      );
    }
    await expect(alert.getByRole("button", { name: "Copy reference" })).toBeVisible();
  });

  test("the next Convert clears the failure", async ({ page }) => {
    const api = await mockApi(page, { convert: errorReply(500, ERROR_BODIES.internal) });
    const { convertButton, alert, status } = await openConverter(page);

    await convertButton.click();
    await expect(alert).toContainText("The service failed unexpectedly.");

    api.replyToConvert(SUCCESS_WITH_WARNINGS);
    const downloadPromise = page.waitForEvent("download");
    await convertButton.click();
    await downloadPromise;

    await expect(alert).toBeEmpty();
    await expect(status).toContainText("Converted to Word document (.docx) in 412 ms.");
  });

  test("THEME_NOT_FOUND reloads the catalogue and selects another theme", async ({ page }) => {
    const api = await mockApi(page, { convert: errorReply(404, ERROR_BODIES.themeNotFound) });
    const { convertButton, alert, themeSelect } = await openConverter(page);
    await themeSelect.selectOption({ label: "Corporate" });
    await waitForThemeDetail(page);
    api.replyToCatalogue({ kind: "ready", themes: themeListWithout("corporate") });

    await convertButton.click();

    await expect(alert).toContainText(
      "The selected theme is no longer available. Another theme has been selected.",
    );
    await expect(themeSelect).toHaveValue("default");
    await expect(themeSelect.getByRole("option", { name: "Corporate" })).toHaveCount(0);
    expect(api.themeListRequestCount()).toBe(2);
  });

  test("FORMAT_NOT_FOUND reloads the catalogue", async ({ page }) => {
    const api = await mockApi(page, { convert: errorReply(404, ERROR_BODIES.formatNotFound) });
    const { convertButton, alert, formatSelect } = await openConverter(page);

    await convertButton.click();

    await expect(alert).toContainText(
      "The selected format is no longer available. Another format has been selected.",
    );
    await expect.poll(() => api.themeListRequestCount()).toBe(2);
    await expect(formatSelect).toHaveValue("docx");
  });

  test("a successful catalogue reload clears the failure", async ({ page }) => {
    const api = await mockApi(page, { convert: errorReply(404, ERROR_BODIES.themeNotFound) });
    const { convertButton, alert, themeSelect } = await openConverter(page);
    api.replyToCatalogue(errorReply(500, ERROR_BODIES.internal));

    await convertButton.click();
    await expect(alert).toContainText("The selected theme is no longer available.");
    await expect(page.getByText("Themes and formats could not be loaded.")).toBeVisible();

    api.replyToCatalogue(READY_CATALOGUE);
    await page.getByRole("button", { name: "Try again" }).click();

    await expect(themeSelect).toBeEnabled();
    await expect(alert).toBeEmpty();
    await expect(page.getByText("Themes and formats could not be loaded.")).toBeHidden();
  });
});
