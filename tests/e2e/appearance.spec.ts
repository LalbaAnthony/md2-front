import { expect, test } from "@playwright/test";
import { mockApi } from "../helpers/e2e-api";
import { openConverter } from "../helpers/e2e-page";

const DARK_CLASS = /(^|\s)dark(\s|$)/;

test.describe("appearance", () => {
  test("System follows the colour scheme of the device, live", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mockApi(page);
    await openConverter(page);
    const appearance = page.getByRole("combobox", { name: "Appearance" });
    const root = page.locator("html");

    await expect(appearance).toHaveValue("system");
    await expect(root).toHaveClass(DARK_CLASS);

    await page.emulateMedia({ colorScheme: "light" });
    await expect(root).not.toHaveClass(DARK_CLASS);

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(root).toHaveClass(DARK_CLASS);
  });

  test("Dark is applied over a light device and persisted", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await mockApi(page);
    await openConverter(page);
    const root = page.locator("html");
    await expect(root).not.toHaveClass(DARK_CLASS);

    await page.getByRole("combobox", { name: "Appearance" }).selectOption({ label: "Dark" });
    await expect(root).toHaveClass(DARK_CLASS);

    await page.reload();
    await expect(root).toHaveClass(DARK_CLASS);
    await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveValue("dark");
  });

  test("Light is applied over a dark device and persisted", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mockApi(page);
    await openConverter(page);
    const root = page.locator("html");
    await expect(root).toHaveClass(DARK_CLASS);

    await page.getByRole("combobox", { name: "Appearance" }).selectOption({ label: "Light" });
    await expect(root).not.toHaveClass(DARK_CLASS);

    await page.reload();
    await expect(root).not.toHaveClass(DARK_CLASS);
    await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveValue("light");

    await page.emulateMedia({ colorScheme: "light" });
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(root).not.toHaveClass(DARK_CLASS);
  });

  test("System chosen again follows the device and is persisted", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mockApi(page);
    await openConverter(page);
    const appearance = page.getByRole("combobox", { name: "Appearance" });
    const root = page.locator("html");
    await appearance.selectOption({ label: "Light" });
    await expect(root).not.toHaveClass(DARK_CLASS);

    await appearance.selectOption({ label: "System" });
    await expect(root).toHaveClass(DARK_CLASS);

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveValue("system");
    await expect(root).toHaveClass(DARK_CLASS);
  });

  test("the appearance applies on every route", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await mockApi(page);
    await openConverter(page);
    await page.getByRole("combobox", { name: "Appearance" }).selectOption({ label: "Dark" });

    await page.goto("/privacy");

    await expect(page.locator("html")).toHaveClass(DARK_CLASS);
    await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveValue("dark");
  });
});
