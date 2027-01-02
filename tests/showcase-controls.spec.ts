import { expect, test } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL ?? "http://localhost:3000";

test.beforeEach(async ({ page }) => {
    await page.route("**/*.mp4*", (route) => route.abort());
    await page.goto(new URL("/docs/showcase", baseURL).href);
});

test("the Customise card stays in view and stops at the bottom of the gallery", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 680 });
    const preview = page.getByRole("region", { name: "Component preview" });
    const card = page.getByRole("complementary", { name: "Customise" });
    await preview.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().top + 150));
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect(card.getByRole("button", { name: "Use preset" })).toBeInViewport({ ratio: 1 });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const galleryBottom = await preview.evaluate((element) => element.getBoundingClientRect().bottom);
    const cardBottom = await card.evaluate((element) => element.getBoundingClientRect().bottom);
    expect(cardBottom).toBeLessThanOrEqual(galleryBottom);
});

test("the mobile Customise bar can be opened and closed partway down the gallery", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await page.evaluate(() => window.scrollTo(0, 800));
    const customise = page.getByRole("button", { name: "Customise" });
    await expect(customise).toBeInViewport({ ratio: 1 });
    await customise.click();
    await page.getByRole("combobox", { name: "Radius" }).click();
    await page.getByRole("option").last().click();
    await page.getByRole("button", { name: "Hide settings" }).click();
    await expect(customise).toBeInViewport({ ratio: 1 });
});

test("custom controls follow the selected shadcn style without resetting their values", async ({ page }) => {
    const preview = page.getByRole("region", { name: "Component preview" });
    const tracks = preview.locator('[data-slot="slider-track"]');
    const brightness = preview.getByRole("slider", { name: "Brightness" });
    await brightness.press("ArrowDown");
    const value = await brightness.inputValue();
    await preview.getByRole("button", { name: "Rocker" }).click();
    const customise = page.getByRole("button", { name: "Customise" });
    if (await customise.isVisible()) await customise.click();

    for (const style of ["sera", "luma", "lyra", "nova"]) {
        await page.getByRole("radio", { name: style, exact: true }).click();
        await expect(preview).toHaveAttribute("data-style", style);
        const square = style === "sera" || style === "lyra";
        await expect(tracks).toHaveCount(4);
        for (const track of await tracks.all()) {
            const radius = await track.evaluate((element) => parseFloat(getComputedStyle(element).borderTopLeftRadius));
            if (square) expect(radius).toBe(0);
            else expect(radius).toBeGreaterThanOrEqual(18);
        }
        const rocker = preview.getByRole("button", { name: "Open", exact: true });
        const picker = preview.locator(".react-colorful__saturation");
        for (const control of [rocker, picker]) {
            if (square) await expect(control).toHaveCSS("border-top-left-radius", "0px");
            else await expect(control).not.toHaveCSS("border-top-left-radius", "0px");
        }
        await expect(brightness).toHaveValue(value);
    }
});

test("React Aria preview applies the preset to the native light popover and curtain switch", async ({ page }) => {
    const customise = page.getByRole("button", { name: "Customise" });
    if (await customise.isVisible()) await customise.click();
    await page.getByRole("radio", { name: "React Aria" }).click();
    await page.getByRole("radio", { name: "sera", exact: true }).click();
    await page.getByRole("group", { name: "Visible curtain controls" }).getByRole("button", { name: "Toggle" }).click();
    const curtain = page.getByRole("switch", { name: "Curtain open" });
    await expect(curtain).toBeChecked();
    await page.getByRole("combobox", { name: "Light controls variant" }).click();
    await page.getByRole("option", { name: "Popup", exact: true }).click();
    const trigger = page.getByRole("button", { name: "Light controls", exact: true });
    await expect(trigger).toHaveCSS("border-radius", "0px");
    await trigger.click();
    const popup = page.getByRole("dialog", { name: "Light controls" });
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("border-radius", "0px");
    await popup.getByRole("button", { name: "Close" }).click();
    await expect(popup).toBeHidden();
});

test("fan variants share speed and remember it across power changes", async ({ page }) => {
    const variant = page.getByRole("combobox", { name: "Fan controls variant" });
    const speed = page.getByRole("slider", { name: "Fan speed" });
    await speed.press("ArrowDown");
    await variant.click();
    await page.getByRole("option", { name: "Speed dial" }).click();
    await expect(speed).toHaveValue("74");
    await variant.click();
    await page.getByRole("option", { name: "Speed steps" }).click();
    await page.getByRole("button", { name: "Low", exact: true }).click();
    await page.getByRole("button", { name: "Off", exact: true }).click();
    await expect(page.getByRole("button", { name: "Off", exact: true })).toHaveAttribute("aria-pressed", "true");
    await variant.click();
    await page.getByRole("option", { name: "Speed dial" }).click();
    await page.getByRole("button", { name: "Turn on" }).click();
    await variant.click();
    await page.getByRole("option", { name: "Speed steps" }).click();
    await expect(page.getByRole("button", { name: "Low", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("curtain display and independent controls share one position", async ({ page }) => {
    const controls = page.getByRole("group", { name: "Visible curtain controls" });
    await controls.getByRole("button", { name: "Toggle" }).click();
    const slider = page.getByRole("slider", { name: "Curtain position" });
    await slider.press("Home");
    await expect(page.getByRole("switch", { name: "Curtain open" })).not.toBeChecked();
    await page.getByRole("combobox", { name: "Curtain preview" }).click();
    await page.getByRole("option", { name: "Percentage" }).click();
    await controls.getByRole("button", { name: "Slider" }).click();
    await expect(slider).toHaveCount(0);
    await controls.getByRole("button", { name: "Rocker" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).press("Space", { delay: 150 });
    await controls.getByRole("button", { name: "Slider" }).click();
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
