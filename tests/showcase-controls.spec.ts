import { expect, test } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL ?? "http://localhost:3000";

test.beforeEach(async ({ page }) => {
    await page.route("**/*.mp4*", (route) => route.abort());
    await page.goto(new URL("/docs/showcase", baseURL).href);
});

test("fan variants share speed and remember it across power changes", async ({ page }) => {
    const variant = page.getByRole("combobox", { name: "Fan controls variant" });
    const power = page.getByRole("switch", { name: "Ceiling fan" });
    const speed = page.getByRole("slider", { name: "Fan speed" });
    await speed.press("ArrowDown");
    await variant.click();
    await page.getByRole("option", { name: "Speed dial" }).click();
    await expect(speed).toHaveValue("74");
    await variant.click();
    await page.getByRole("option", { name: "Speed steps" }).click();
    await page.getByRole("button", { name: "Low", exact: true }).click();
    await page.getByRole("button", { name: "Off", exact: true }).click();
    await expect(power).not.toBeChecked();
    await power.click();
    await expect(page.getByRole("button", { name: "Low", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("curtain display and independent controls share one position", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Curtain position" });
    await slider.press("Home");
    await expect(page.getByRole("switch", { name: "Curtain open" })).not.toBeChecked();
    await page.getByRole("combobox", { name: "Curtain preview" }).click();
    await page.getByRole("option", { name: "% open" }).click();
    await page.getByRole("checkbox", { name: "Slider" }).uncheck();
    await expect(slider).toHaveCount(0);
    await page.getByRole("checkbox", { name: "Rocker" }).check();
    await page.getByRole("button", { name: "Open", exact: true }).press("Space", { delay: 150 });
    await page.getByRole("checkbox", { name: "Slider" }).check();
    expect(Number(await slider.inputValue())).toBeGreaterThan(0);
    await slider.press("End");
    await expect(page.getByText("100% open", { exact: true })).toBeVisible();
});

for (const name of ["Fan", "Curtain"]) {
    test(`${name} links to a working preview and code example`, async ({ page }) => {
        await page.getByRole("link", { name: `View ${name} documentation` }).click();
        await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
        const slider = page.getByRole("slider", { name: name === "Fan" ? "Fan speed" : "Curtain position" });
        await slider.press("End");
        await expect(slider).toHaveValue("100");
        await page.getByRole("tab", { name: "Code" }).click();
        const code = page.getByRole("tabpanel");
        await expect(code).toContainText(`import { ${name} } from "@/components/ha-ui/${name.toLowerCase()}"`);
        await expect(code).toContainText(`entity="${name === "Fan" ? "fan" : "cover"}.living_room"`);
        await expect(code).not.toContainText("useState");
    });
}
