import { expect, test } from "@playwright/test";

test("владелец фильтрует записи по типу и возвращается ко всем записям", async ({
	page,
}) => {
	for (const { type, time, name, email } of [
		{
			type: "Знакомство",
			time: "10:00",
			name: "Елена Захарова",
			email: "elena@example.com",
		},
		{
			type: "Консультация",
			time: "11:00",
			name: "Иван Смирнов",
			email: "ivan@example.com",
		},
	]) {
		await page.goto("/#booking");
		await page.getByRole("button", { name: `Выбрать «${type}»` }).click();
		await page
			.getByRole("group", { name: "День встречи" })
			.getByRole("button")
			.nth(5)
			.click();
		await page
			.getByRole("group", { name: "Время начала" })
			.getByRole("button", { name: time, exact: true })
			.click();
		const form = page.getByRole("form", { name: "Данные гостя" });
		await form.getByLabel("Имя").fill(name);
		await form.getByLabel("Почта").fill(email);
		await form.getByRole("button", { name: "Записаться" }).click();
		await expect(
			page.getByRole("heading", { name: "Запись подтверждена" }),
		).toBeVisible();
	}

	await page.goto("/#owner");
	const bookings = page.getByRole("region", { name: "Предстоящие записи" });
	const filter = bookings.getByRole("combobox", { name: "Тип встречи" });
	const list = bookings.getByRole("list", { name: "Предстоящие записи" });
	const intro = list
		.getByRole("listitem")
		.filter({ hasText: "elena@example.com" });
	const consultation = list
		.getByRole("listitem")
		.filter({ hasText: "ivan@example.com" });
	const guestBookings = list
		.getByRole("listitem")
		.filter({ hasText: /elena@example\.com|ivan@example\.com/ });
	const guestEmails = [/elena@example\.com/, /ivan@example\.com/];

	await expect(filter.locator("option:checked")).toHaveText("Все типы");
	await expect(guestBookings).toHaveText(guestEmails);

	await filter.selectOption({ label: "Консультация" });
	await expect(intro).toHaveCount(0);
	await expect(
		consultation.getByRole("heading", { name: "Консультация" }),
	).toBeVisible();
	await expect(consultation.getByText("Иван Смирнов")).toBeVisible();
	await expect(consultation.getByText(/11:00–11:45 МСК/)).toBeVisible();

	await filter.selectOption({ label: "Все типы" });
	await expect(guestBookings).toHaveText(guestEmails);

	await filter.selectOption({ label: "Знакомство" });
	await expect(intro).toBeVisible();
	await expect(consultation).toHaveCount(0);
	await page.reload();
	await expect(filter.locator("option:checked")).toHaveText("Все типы");
	await expect(guestBookings).toHaveText(guestEmails);
});
