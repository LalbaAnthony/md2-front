import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import { converterLocators, openConverter } from "../helpers/e2e-page";
import type { RouteCase } from "../types/e2e";

const ROUTES: readonly RouteCase[] = [
  { path: "/legal", heading: "Legal notice", title: "Legal notice - md2" },
  { path: "/privacy", heading: "Privacy", title: "Privacy - md2" },
  { path: "/no/such/page", heading: "Page not found", title: "Page not found - md2" },
];

test.describe("routes", () => {
  for (const route of ROUTES) {
    test(`${route.path} loads directly with its title and heading`, async ({ page }) => {
      await mockApi(page);

      await page.goto(route.path);

      await expect(page).toHaveTitle(route.title);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.heading);
      await expect(page.getByRole("banner").getByRole("link", { name: "md2" })).toHaveAttribute(
        "href",
        "/",
      );
      await expect(page.getByRole("navigation", { name: "Site" })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Markdown document" })).toHaveCount(0);
    });
  }

  test("client navigation updates the title, scrolls to the top and focuses the h1", async ({
    page,
  }) => {
    await mockApi(page);
    await openConverter(page);
    const site = page.getByRole("navigation", { name: "Site" });

    await site.getByRole("link", { name: "Legal notice" }).click();
    await expect(page).toHaveURL(/\/legal$/);
    await expect(page).toHaveTitle("Legal notice - md2");
    await expect(page.getByRole("heading", { level: 1, name: "Legal notice" })).toBeFocused();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);

    await site.getByRole("link", { name: "Privacy" }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page).toHaveTitle("Privacy - md2");
    await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeFocused();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);

    await page.getByRole("banner").getByRole("link", { name: "md2" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle("md2");
    await expect(page.getByRole("heading", { level: 1, name: "md2" })).toBeFocused();
    await expect(converterLocators(page).editor).toBeVisible();
  });

  test("the not found view links back to the converter", async ({ page }) => {
    await mockApi(page);
    await page.goto("/missing");
    await expect(page.getByText("No page exists at this address.")).toBeVisible();

    await page.getByRole("link", { name: "Go to the converter" }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle("md2");
    await expect(page.getByRole("heading", { level: 1, name: "md2" })).toBeFocused();
  });

  test("browser history navigation keeps titles in step", async ({ page }) => {
    await mockApi(page);
    await openConverter(page);
    await page
      .getByRole("navigation", { name: "Site" })
      .getByRole("link", { name: "Privacy" })
      .click();
    await expect(page).toHaveTitle("Privacy - md2");

    await page.goBack();
    await expect(page).toHaveTitle("md2");
    await expect(page.getByRole("heading", { level: 1, name: "md2" })).toBeFocused();
  });

  test("the footer links to the sources on GitHub in a new tab and shows the version", async ({
    page,
  }) => {
    await mockApi(page);
    await openConverter(page);
    const site = page.getByRole("navigation", { name: "Site" });
    const frontSource = site.getByRole("link", { name: "Source code of md2-front (opens GitHub)" });
    const apiSource = site.getByRole("link", { name: "Source code of md2-api (opens GitHub)" });

    await expect(frontSource).toHaveAttribute("href", "https://github.com/LalbaAnthony/md2-front");
    await expect(frontSource).toHaveAttribute("target", "_blank");
    await expect(apiSource).toHaveAttribute("href", "https://github.com/LalbaAnthony/md2-api");
    await expect(apiSource).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("contentinfo")).toContainText("Version 0.1.0 (local)");
  });

  test("the header shows the tagline and the footer holds the appearance field", async ({
    page,
  }) => {
    await mockApi(page);
    await openConverter(page);

    await expect(page.getByRole("banner")).toContainText("Convert Markdown into styled documents.");
    await expect(page.getByRole("banner").getByRole("combobox")).toHaveCount(0);
    await expect(
      page.getByRole("contentinfo").getByRole("combobox", { name: "Appearance" }),
    ).toBeVisible();
  });
});
