import { test, expect } from "@playwright/test";
test.use({
  hasTouch: true,
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  baseURL: process.env.PREVIEW_URL || "http://localhost:5173",
});
for (const signup of [false, true]) {
  test(signup ? "registration" : "sign in", async ({ page }) => {
    await page.setViewportSize(signup ? { width: 360, height: 720 } : { width: 1200, height: 840 });
    await page.emulateMedia({ colorScheme: signup ? "dark" : "light" });

    await page.goto("/");
    await expect(page.getByText(/Local preview/)).toBeVisible();
    if (signup) await page.getByText("Create an account").click();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await page.screenshot({ path: signup ? "/tmp/forge-mobile.png" : "/tmp/forge-desktop.png" });
    await page.getByLabel("Email address").fill("demo@example.com");
    await page.keyboard.press("Enter");
    const code = page.getByLabel("Verification code");
    await expect(code).toBeFocused();
    await code.fill("000000");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toBeVisible();
    await code.fill("123456");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    const menu = page.getByRole("button", { name: "Open navigation" });
    if (signup) {
      await menu.click();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    }
    const search = page.getByRole("searchbox");
    await search.fill("portal");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByLabel("Status", { exact: true }).selectOption("Planning");
    await expect(page.getByText(/No matching projects/)).toBeVisible();
    await page.getByText("Clear filters").click();
    await expect(page.locator("tbody tr")).toHaveCount(15);
    const updatedHeader = page.getByRole("columnheader", { name: "Updated" });
    await updatedHeader.getByRole("button").click();
    await expect(updatedHeader).toHaveAttribute("aria-sort", "none");
    await updatedHeader.getByRole("button").click();
    await expect(updatedHeader).toHaveAttribute("aria-sort", "ascending");
    await updatedHeader.getByRole("button").click();
    await expect(updatedHeader).toHaveAttribute("aria-sort", "descending");
    await page.getByRole("button", { name: "Columns" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Owner" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("columnheader", { name: "Owner" })).toHaveCount(0);
    if (signup) await menu.click();
    const account = page.getByRole("link", { name: /My profile/ });
    await expect(account).toContainText("demo@example.com");
    await page.screenshot({ path: test.info().outputPath("navigation.png") });
    await account.press("Enter");
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
    await expect(page).toHaveURL(/#\/profile$/);
    const general = page.getByRole("tab", { name: "General" });
    await expect(general).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("demo@example.com");
    await page.getByLabel("Full name").fill("Alex Taylor");
    await page.getByText("Save name").click();
    await expect(page.getByText("Name updated")).toBeVisible();
    await page.getByRole("button", { name: "Dismiss notification" }).click();
    await expect(page.getByText("Name updated")).toBeHidden();
    const picker = page.getByLabel("Avatar image");
    const image = await page.locator(".photo .avatar").screenshot();
    await picker.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: image });
    await expect(page.getByText("Change avatar")).toBeVisible();
    await expect(page.getByText("Avatar updated")).toBeVisible();
    await page.getByRole("button", { name: "Dismiss notification" }).click();
    await picker.setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("invalid"),
    });
    await expect(page.getByRole("alert")).toContainText("Couldn’t save avatar");
    await expect(page.getByText("Avatar updated")).toBeHidden();
    if (signup) await menu.click();
    const updated = page.getByRole("link", { name: /Alex Taylor/ });
    await expect(updated).toContainText("demo@example.com");
    await expect(updated.locator("img")).toBeVisible();
    if (signup) await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.locator(".photo .avatar")).toHaveText("A");
    await expect(page.getByText("Avatar removed")).toBeVisible();
    await page.getByLabel(/Date and time/).selectOption("iso");
    await expect(page.getByText("Date and time format updated")).toBeVisible();
    const zone = page.getByRole("combobox", { name: "Time zone", exact: true });
    await zone.fill("new york");
    await page.getByRole("option", { name: "America/New_York" }).click();
    await expect(page.getByText("Time zone updated")).toBeVisible();
    await expect(page.locator("time")).toContainText(/GMT[−-][45]/);
    await page.getByRole("combobox", { name: "Theme" }).selectOption(signup ? "dark" : "light");
    await page.screenshot({ path: test.info().outputPath("general.png"), fullPage: true });
    await expect(page.getByText(/theme applied/)).toBeVisible();
    await general.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Security" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    for (const name of ["Password", "Passkeys", "Authenticator app", "Sessions"])
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    const sessions = page.getByRole("table", { name: "Sessions" });
    await expect(sessions.locator("tbody tr")).toHaveCount(2);
    await expect(sessions.getByText("Current")).toHaveCount(1);
    await expect(sessions.locator("time").first()).toHaveText("2026-12-20 21:15");
    await page.screenshot({ path: test.info().outputPath("security.png"), fullPage: true });
    await general.click();
    await expect(page.getByLabel("Full name")).toHaveValue("Alex Taylor");
    await expect(page.getByLabel(/Date and time/)).toHaveValue("iso");
    await expect(zone).toHaveValue("America/New_York");
    if (signup) await menu.click();
    await page.getByRole("link", { name: "Home" }).click();
    const stamp = page.locator("tbody tr").first().locator("time").last();
    await expect(stamp).toHaveText("2026-12-20 21:15");
    if (signup) await stamp.tap();
    else await stamp.hover();
    const tip = page.getByRole("tooltip");
    await expect(tip).toContainText("2026-12-20 21:15:37");
    await expect(tip).toContainText("2026-12-21 02:15:37");
    await page.screenshot({ path: test.info().outputPath("projects.png") });
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    if (!signup) {
      await page.mouse.move(0, 0);
      await page.locator("tbody .stamp").first().focus();
      await expect(tip).toContainText("2026-12-14 10:49:40");
      await page.keyboard.press("Escape");
    }
    if (signup) await menu.click();
    await updated.click();
    await zone.fill("system");
    await page.getByRole("listbox").getByRole("option", { name: "System default" }).click();
    await expect(zone).toHaveValue("System default");
    await page.getByText("Sign out").click();
    await expect(page.getByLabel("Email address")).toHaveValue("");
  });
}
