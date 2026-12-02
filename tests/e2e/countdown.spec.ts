import { expect, test } from "@playwright/test";
import { ERROR_BODIES, READY_CATALOGUE, errorReply, mockApi } from "../helpers/e2e-api";
import { converterLocators, openConverter, pauseClock } from "../helpers/e2e-page";

test.describe("retry countdown", () => {
  test("429 counts down, re-enables Convert at zero and never retries", async ({ page }) => {
    await page.clock.install();
    const api = await mockApi(page, { convert: errorReply(429, ERROR_BODIES.rateLimited) });
    const { convertButton, alert } = await openConverter(page);
    await pauseClock(page);

    await convertButton.click();

    await expect(alert).toContainText("Conversion limit reached. You can convert again in 23 s.");
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("Available again in 23 s");
    await expect(page.getByText("Available again in 23 s", { exact: true })).toBeVisible();

    await page.clock.fastForward(10_000);
    await expect(convertButton).toHaveAccessibleDescription("Available again in 13 s");
    await expect(convertButton).toBeDisabled();

    await page.clock.fastForward(13_000);
    await expect(convertButton).toBeEnabled();
    await expect(convertButton).toHaveAccessibleDescription("");
    await expect(page.getByText(/^Available again in/)).toHaveCount(0);

    await page.clock.fastForward(60_000);
    expect(api.convertBodies).toHaveLength(1);
  });

  test("503 counts down from the Retry-After header, then converts on demand", async ({ page }) => {
    await page.clock.install();
    const api = await mockApi(page, { convert: errorReply(503, ERROR_BODIES.overloaded, "7") });
    const { convertButton, alert } = await openConverter(page);
    await pauseClock(page);

    await convertButton.click();

    await expect(alert).toContainText("The service is busy. You can convert again in 7 s.");
    await expect(alert).toContainText(`Reference: ${ERROR_BODIES.overloaded.error.requestId}`);
    await expect(convertButton).toHaveAccessibleDescription("Available again in 7 s");

    await page.clock.fastForward(7_000);
    await expect(convertButton).toBeEnabled();
    expect(api.convertBodies).toHaveLength(1);

    api.replyToConvert({ kind: "success", fileName: "document.docx", durationMs: 50, warnings: 0 });
    await page.clock.resume();
    const downloadPromise = page.waitForEvent("download");
    await convertButton.click();
    await downloadPromise;
    expect(api.convertBodies).toHaveLength(2);
  });

  test("a catalogue 503 counts down on Try again and Convert stays unavailable", async ({
    page,
  }) => {
    await page.clock.install();
    const api = await mockApi(page, { catalogue: errorReply(503, ERROR_BODIES.overloaded) });
    const releaseCatalogue = api.holdCatalogue();
    await page.goto("/");
    const { convertButton, themeSelect } = converterLocators(page);
    await expect(convertButton).toHaveAccessibleDescription("Loading themes and formats...");
    await pauseClock(page);
    releaseCatalogue();

    const retry = page.getByRole("button", { name: /^Try again/ });
    await expect(page.getByText("Themes and formats could not be loaded.")).toBeVisible();
    await expect(
      page.getByText("The service is busy. You can convert again in 5 s."),
    ).toBeVisible();
    await expect(retry).toHaveText("Try again in 5 s");
    await expect(retry).toBeDisabled();
    await expect(convertButton).toBeDisabled();
    await expect(convertButton).toHaveAccessibleDescription("Themes and formats are unavailable.");

    await page.clock.fastForward(5_000);
    await expect(retry).toHaveText("Try again");
    await expect(retry).toBeEnabled();
    expect(api.themeListRequestCount()).toBe(1);

    api.replyToCatalogue(READY_CATALOGUE);
    await page.clock.resume();
    await retry.click();
    await expect(themeSelect).toBeEnabled();
    await expect(convertButton).toBeEnabled();
    expect(api.themeListRequestCount()).toBe(2);
  });
});
