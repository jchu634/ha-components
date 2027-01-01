import { expect, test } from "@playwright/test";

test("manual changes keep the selected scene until a preset is applied", async ({ page }) => {
    await page.route("**/*.mp4*", (route) => route.abort());
    await page.goto(process.env.PLAYWRIGHT_TEST_BASE_URL ?? "http://localhost:3000");
    const scenes = page.getByRole("group", { name: "Home scenes" });
    const selected = scenes.getByRole("button", { pressed: true });
    const fan = page.getByRole("switch", { name: "Ceiling fan" });
    const lock = page.getByRole("switch", { name: "Front door lock" });
    const power = page.getByRole("button", { name: "Toggle power" });
    const brightness = page.getByRole("slider", { name: "Brightness" });
    const temperature = page.getByRole("slider", { name: "Color temperature" });

    await expect(selected).toHaveText("Day");
    await fan.click();
    await lock.click();
    await brightness.press("ArrowDown");
    await temperature.press("ArrowDown");
    await page.getByRole("button", { name: "Switch to RGB" }).click();
    await expect(selected).toHaveText("Day");

    await scenes.getByRole("button", { name: "Night" }).click();
    await expect(temperature).toBeEnabled();
    await expect(temperature).toHaveValue("2300");
    await power.click();
    await expect(selected).toHaveText("Night");
    await expect(brightness).toHaveValue("0");

    await selected.click();
    await expect(brightness).toHaveValue("65");
    await expect(power).toHaveAttribute("aria-pressed", "true");
    await scenes.getByRole("button", { name: "Away" }).click();
    await expect(brightness).toHaveValue("0");
    await expect(power).toHaveAttribute("aria-pressed", "false");
    await expect(fan).not.toBeChecked();
    await expect(lock).toBeChecked();

    await scenes.getByRole("button", { name: "Day" }).click();
    await expect(fan).toBeChecked();
    await expect(lock).not.toBeChecked();
    await expect(brightness).toHaveValue("205");
    await expect(temperature).toHaveValue("3500");
    await brightness.press("Home");
    await power.click();
    await expect(brightness).toHaveValue("205");
});
