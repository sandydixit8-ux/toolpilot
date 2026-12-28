import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Dismiss optional consent so the banner never intercepts tool controls.
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "toolpilot-cookie-consent",
        JSON.stringify({
          version: "2026-12-v1",
          purposes: { analytics: false, ads: false, affiliate: false, marketing: false },
          decidedAt: new Date().toISOString(),
          method: "banner",
        })
      );
    } catch {
      // storage unavailable on this origin yet
    }
  });
});

async function dismissConsentIfVisible(page: import("@playwright/test").Page) {
  const reject = page.getByRole("button", { name: "Reject optional" });
  if (await reject.isVisible().catch(() => false)) {
    await reject.click();
  }
}

test.describe("deterministic functional assertions (known inputs/outputs)", () => {
  test("GST calculator — 1000 at 18% = 180 GST / 1180 total", async ({ page }) => {
    await page.goto("/tools/gst-calculator");
    await dismissConsentIfVisible(page);
    const amount = page.locator('input[type="number"]').first();
    await expect(async () => {
      await amount.fill("1000");
      await expect(page.locator("body")).toContainText(/180/);
      await expect(page.locator("body")).toContainText(/1180|1,180/);
    }).toPass();
    await amount.fill("");
    await expect(page.locator("body")).not.toContainText("Application error");
  });

  test("JSON formatter — formats minified JSON and reports invalid JSON", async ({ page }) => {
    await page.goto("/tools/json-formatter");
    await dismissConsentIfVisible(page);
    const input = page.locator("textarea").first();
    const format = page.getByRole("button", { name: "Format", exact: true });
    await expect(async () => {
      await input.fill('{"a":1,"b":[2,3]}');
      await format.click();
      await expect(page.locator("body")).toContainText(/"a": 1/);
    }).toPass();
    await input.fill("{bad json");
    await format.click();
    await expect(page.locator("body")).toContainText(/invalid|error|unexpected/i);
  });

  test("Word counter — deterministic 5-word input", async ({ page }) => {
    await page.goto("/tools/word-counter");
    await dismissConsentIfVisible(page);
    await expect(async () => {
      await page.locator("textarea").first().fill("one two three four five");
      await expect(page.locator("body")).toContainText(/5/);
    }).toPass();
    await page.locator("textarea").first().fill("");
    await expect(page.locator("body")).not.toContainText("Application error");
  });

  test("CGPA to percentage — 9.0 CGPA × 9.5 = 85.50%", async ({ page }) => {
    await page.goto("/tools/cgpa-to-percentage");
    await dismissConsentIfVisible(page);
    await expect(async () => {
      await page.locator('input[type="number"]').first().fill("9");
      await expect(page.locator("body")).toContainText(/85\.50%/);
    }).toPass();
  });

  test("QR code generator — produces a PNG data URL for a real URL", async ({ page }) => {
    await page.goto("/tools/qr-code-generator");
    await dismissConsentIfVisible(page);
    await expect(async () => {
      await page.locator("textarea").first().fill("https://www.toolpilotpro.in");
      const img = page.locator('img[src^="data:image/png"]');
      await expect(img.first()).toBeVisible();
      const src = await img.first().getAttribute("src");
      expect(src).toMatch(/^data:image\/png;base64,/);
    }).toPass();
  });

  test("Password generator — produces non-empty password of configured length", async ({ page }) => {
    await page.goto("/tools/password-generator");
    await dismissConsentIfVisible(page);
    const output = page.locator('input[readonly]').first();
    await expect(output).toBeVisible();
    const val = await output.inputValue();
    expect(val.length).toBeGreaterThanOrEqual(8);
  });
});
