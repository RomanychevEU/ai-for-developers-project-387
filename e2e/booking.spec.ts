import { expect, test } from "@playwright/test";

test("гость бронирует опубликованный тип встречи, а пересечение отклоняется", async ({
	page,
	context,
}) => {
	const meetingType = "Планирование проекта";
	const guestName = "Анна Иванова";
	const guestEmail = "anna@example.com";
	await page.goto("/#owner");
	const publishForm = page.getByRole("form", { name: "Новый тип встречи" });
	await publishForm.getByLabel("Название").fill(meetingType);
	await publishForm.getByLabel("Описание").fill("Составим план проекта.");
	await publishForm.getByLabel("Длительность").selectOption("60");
	await publishForm.getByRole("button", { name: "Опубликовать" }).click();
	await expect(
		page.getByRole("list", { name: "Типы встреч" }).getByText(meetingType),
	).toBeVisible();

	await page.goto("/#booking");
	await page.getByRole("button", { name: `Выбрать «${meetingType}»` }).click();
	const day = page
		.getByRole("group", { name: "День встречи" })
		.getByRole("button")
		.nth(3);
	await day.click();
	const dayLabel = await day.getAttribute("aria-label");
	if (!dayLabel) throw new Error("У выбранного дня отсутствует aria-label");
	await page
		.getByRole("group", { name: "Время начала" })
		.getByRole("button", { name: "10:00", exact: true })
		.click();
	const guestForm = page.getByRole("form", { name: "Данные гостя" });
	await guestForm.getByLabel("Имя").fill(guestName);
	await guestForm.getByLabel("Почта").fill(guestEmail);

	const otherGuest = await context.newPage();
	await otherGuest.goto("/#booking");
	await otherGuest
		.getByRole("button", { name: "Выбрать «Знакомство»" })
		.click();
	await otherGuest
		.getByRole("group", { name: "День встречи" })
		.getByRole("button", { name: dayLabel, exact: true })
		.click();
	const otherTimes = otherGuest.getByRole("group", { name: "Время начала" });
	const overlappingTime = otherTimes.getByRole("button", {
		name: "10:30",
		exact: true,
	});
	await overlappingTime.click();
	const otherForm = otherGuest.getByRole("form", { name: "Данные гостя" });
	await otherForm.getByLabel("Имя").fill("Борис Петров");
	await otherForm.getByLabel("Почта").fill("boris@example.com");

	await guestForm.getByRole("button", { name: "Записаться" }).click();
	await expect(
		page.getByRole("heading", { name: "Запись подтверждена" }),
	).toBeVisible();
	await expect(
		page
			.getByText(/Планирование проекта · .+, 10:00–11:00 МСК/)
			.filter({ visible: true }),
	).toBeVisible();

	const [conflictResponse] = await Promise.all([
		otherGuest.waitForResponse(
			(response) =>
				new URL(response.url()).pathname === "/api/bookings" &&
				response.request().method() === "POST",
		),
		otherForm.getByRole("button", { name: "Записаться" }).click(),
	]);
	expect(conflictResponse.status()).toBe(409);
	await expect(
		otherGuest.getByText("Это время уже занято. Выберите другой слот."),
	).toBeVisible();
	await expect(
		otherTimes.getByRole("button", { name: "11:00", exact: true }),
	).toBeVisible();
	await expect(overlappingTime).toHaveCount(0);

	await page.goto("/#owner");
	const bookings = page.getByRole("region", { name: "Предстоящие записи" });
	const booking = bookings
		.getByRole("listitem")
		.filter({ hasText: meetingType });
	await expect(booking.getByText(guestName)).toBeVisible();
	await expect(booking.getByText(guestEmail)).toBeVisible();
	await expect(bookings.getByText("boris@example.com")).toHaveCount(0);
});
