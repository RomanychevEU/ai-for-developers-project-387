import { expect, test } from "@playwright/test";

test("гость переходит с главной к записи", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("link", { name: /Записаться на звонок/ }).click();
	await expect(page).toHaveURL(/#booking$/);
	await expect(
		page.getByRole("heading", { name: "Страница записи" }),
	).toBeVisible();
	await page.goBack();
	await expect(page.getByRole("heading", { name: /созвонимся/ })).toBeVisible();
});
