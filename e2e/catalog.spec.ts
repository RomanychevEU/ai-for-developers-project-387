import { expect, test } from "@playwright/test";

test("гость видит каталог типов встреч", async ({ page }) => {
	await page.goto("/#booking");

	const catalog = page.getByRole("list", { name: "Типы встреч" });
	const meetings = catalog.getByRole("listitem");
	const intro = meetings.filter({
		has: page.getByRole("heading", { name: "Знакомство", exact: true }),
	});
	await expect(intro.getByText("15 мин")).toBeVisible();
	await expect(
		intro.getByText("Короткий звонок, чтобы познакомиться и обсудить ваш вопрос."),
	).toBeVisible();
	await expect(
		meetings
			.filter({ has: page.getByRole("heading", { name: "Консультация", exact: true }) })
			.getByText("45 мин"),
	).toBeVisible();
});
