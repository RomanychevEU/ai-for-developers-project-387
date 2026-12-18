import { expect, test } from "@playwright/test";

test("владелец публикует тип встречи, который сразу доступен гостю", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("link", { name: "Для владельца" }).click();
	const catalog = page.getByRole("list", { name: "Типы встреч" });
	await expect(catalog.getByText("Знакомство", { exact: true })).toBeVisible();

	const form = page.getByRole("form", { name: "Новый тип встречи" });
	await form.getByLabel("Название").fill("Разбор проекта");
	await form.getByLabel("Описание").fill("Обсудим текущий план.");
	await form.getByLabel("Длительность").selectOption("30");
	await form.getByRole("button", { name: "Опубликовать" }).click();

	const published = catalog
		.getByRole("listitem")
		.filter({
			has: page.getByRole("heading", { name: "Разбор проекта", exact: true }),
		});
	await expect(published.getByText("Обсудим текущий план.")).toBeVisible();
	await expect(published.getByText("30 мин")).toBeVisible();
	await expect(form.getByLabel("Название")).toBeEmpty();

	await page.goto("/#booking");
	await expect(
		page
			.getByRole("list", { name: "Типы встреч" })
			.getByRole("heading", { name: "Разбор проекта", exact: true }),
	).toBeVisible();
});

test("форма сохраняет введённые данные после ошибки валидации", async ({
	page,
}) => {
	await page.goto("/#owner");
	const form = page.getByRole("form", { name: "Новый тип встречи" });
	await form.getByLabel("Название").fill("   ");
	await form.getByLabel("Описание").fill("Описание для проверки формы.");
	await form.getByRole("button", { name: "Опубликовать" }).click();
	await expect(form.getByRole("status")).toHaveText(
		"Введите название от 1 до 80 знаков.",
	);
	await expect(form.getByLabel("Описание")).toHaveValue(
		"Описание для проверки формы.",
	);
});
