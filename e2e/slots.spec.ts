import { expect, test } from "@playwright/test";

test("гость выбирает день и свободное московское время", async ({ page }) => {
	await page.goto("/#booking");
	await page.getByRole("button", { name: "Выбрать «Консультация»" }).click();

	const days = page.getByRole("group", { name: "День встречи" });
	await expect(days.getByRole("button")).toHaveCount(14);
	await days.getByRole("button").nth(1).click();
	const times = page.getByRole("group", { name: "Время начала" });
	await expect(times.getByRole("button")).toHaveCount(34);
	await expect(times.getByRole("button").last()).toHaveText("17:15");
	const start = times.getByRole("button", { name: "09:00", exact: true });
	await start.focus();
	await page.keyboard.press("Enter");
	await expect(start).toHaveAttribute("aria-pressed", "true");
	await expect(page.getByRole("status")).toContainText("09:00");
});
