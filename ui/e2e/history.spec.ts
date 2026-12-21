import { expect, test } from "@playwright/test";
import { loadDemoNeighborhood, waitConnected } from "./helpers";

test.describe("history", () => {
  test("the slider replays the canvas at a past commit, and Live puts it back", async ({
    page,
  }) => {
    await page.goto("/");
    await waitConnected(page);
    await loadDemoNeighborhood(page);
    const live = await page.locator(".label-chip").count();
    expect(live).toBeGreaterThan(1);

    await page.getByRole("button", { name: "History" }).click();
    const bar = page.locator(".timeline");
    await expect(bar).toBeVisible();
    const label = page.locator(".timeline-label");
    // Opens on the newest commit, which answers as the store is now.
    await expect(label).toHaveText(/^commit (\d+) of \1 · \d{4}-\d{2}-\d{2} /);
    await expect.poll(async () => page.locator(".label-chip").count()).toBe(live);

    // The first commit holds one node at most: the canvas thins out.
    const slider = page.getByRole("slider", { name: "Commit" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(label).toHaveText(/^commit 1 of \d+/);
    await expect
      .poll(async () => page.locator(".label-chip").count())
      .toBeLessThan(live);
    await expect(page.locator(".empty")).toBeHidden();

    await page.getByRole("button", { name: "Live" }).click();
    await expect(bar).toBeHidden();
    await expect.poll(async () => page.locator(".label-chip").count()).toBe(live);
  });
});
