import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import { openConverter } from "../helpers/e2e-page";

const DESKTOP_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
] as const;

const verticalOverflow = async (page: Page): Promise<number> =>
  page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  );

test.describe("converter layout on desktop", () => {
  test.skip(({ isMobile }) => isMobile, "The wide layout runs on the desktop projects.");

  for (const viewport of DESKTOP_VIEWPORTS) {
    test.describe(`at ${String(viewport.width)} by ${String(viewport.height)}`, () => {
      test.use({ viewport });

      test("the page does not scroll vertically and the footer is in view", async ({ page }) => {
        await mockApi(page);
        await openConverter(page);

        expect(await verticalOverflow(page)).toBeLessThanOrEqual(0);
        await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole("contentinfo")).toBeInViewport({ ratio: 1 });
      });
    });
  }
});
