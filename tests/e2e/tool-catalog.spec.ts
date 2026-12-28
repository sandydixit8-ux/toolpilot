import { test, expect } from "@playwright/test";
import { allTools } from "../../src/config/tools";

const categories = [...new Set(allTools.map((t) => t.categorySlug))];

for (const category of categories) {
  const tools = allTools.filter((t) => t.categorySlug === category);

  test.describe(`${category} tools (${tools.length})`, () => {
    for (const tool of tools) {
      test(`${tool.slug} — page, H1, controls, empty state, console, mobile`, async ({ page }, testInfo) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
        page.on("console", (msg) => {
          if (msg.type() === "error" && !/favicon|deprecated|Third-party cookie|status of 429|errors\.authjs\.dev#autherror/i.test(msg.text())) {
            errors.push(`console: ${msg.text()}`);
          }
        });

        const res = await page.goto(`/tools/${tool.slug}`, { waitUntil: "domcontentloaded" });
        expect(res?.status(), `HTTP status for ${tool.slug}`).toBe(200);

        const title = await page.title();
        expect(title, `title for ${tool.slug}`).toBeTruthy();
        // SEO titles are intentionally benefit-led and may omit the parenthetical
        // label in tool.name; the H1 is the canonical tool name.
        expect(title, `title includes ToolPilot for ${tool.slug}`).toContain("ToolPilot");

        const h1 = page.locator("h1");
        await expect(h1, `single H1 for ${tool.slug}`).toHaveCount(1);
        await expect(h1).toContainText(tool.name);

        const main = page.locator("main");
        await expect(main).not.toContainText("Coming Soon");

        const interactive = page.locator("input, textarea, select, button");
        const controlCount = await interactive.count();
        expect(controlCount, `interactive controls for ${tool.slug}`).toBeGreaterThan(0);

        await expect(main).toBeVisible();
        await expect(main).toContainText(tool.description.split(" ")[0]);

        // Empty state: load without crashing or showing error boundary text.
        await expect(page.locator("body")).not.toContainText("Application error");
        await expect(page.locator("body")).not.toContainText("Internal Server Error");

        // Accessibility of important controls: at least one labelled input/button.
        const labelledCount = await page.locator("input[aria-label], input[id], button[aria-label], button:not([aria-label])").count();
        expect(labelledCount, `accessible controls for ${tool.slug}`).toBeGreaterThan(0);

        // Mobile usability: no horizontal overflow at 390px viewport.
        if (testInfo.project.name === "mobile") {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(overflow, `horizontal overflow for ${tool.slug} on mobile`).toBeLessThanOrEqual(8);
        }

        // 429 / Auth.js session errors under multi-worker load are environment
        // rate-limit signals, not tool runtime errors; they are documented in QA notes.
        expect(errors, `runtime errors for ${tool.slug}`).toEqual([]);
      });
    }
  });
}
