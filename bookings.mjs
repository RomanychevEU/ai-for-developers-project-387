import { randomUUID } from "node:crypto";
import { readJson } from "./read-json.mjs";
import { hasConflict, slotInterval } from "./slots.mjs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function handleBookings(req, res, { types, bookings, json }) {
	if (req.method === "GET") {
		const now = new Date().toISOString();
		const future = bookings
			.filter(({ start }) => start > now)
			.sort((first, second) => first.start.localeCompare(second.start));
		json(res, 200, future);
		return true;
	}
	if (req.method !== "POST") return false;

	let input;
	try {
		input = await readJson(req);
	} catch {
		json(res, 400, { message: "Передайте корректный JSON размером до 16 КБ." });
		return true;
	}

	const typeId = typeof input?.typeId === "string" ? input.typeId.trim() : "";
	const name = typeof input?.name === "string" ? input.name.trim() : "";
	const email = typeof input?.email === "string" ? input.email.trim() : "";
	if (!typeId) {
		json(res, 400, { message: "Укажите тип встречи." });
		return true;
	}
	if (!name || [...name].length > 80) {
		json(res, 400, { message: "Введите имя от 1 до 80 знаков." });
		return true;
	}
	if ([...email].length > 254 || !EMAIL_PATTERN.test(email)) {
		json(res, 400, {
			message: "Введите корректную почту длиной до 254 знаков.",
		});
		return true;
	}

	const type = types.get(typeId);
	if (!type) {
		json(res, 404, { message: "Тип встречи не найден." });
		return true;
	}
	const interval = slotInterval(input.start, type.duration);
	if (!interval) {
		json(res, 400, { message: "Выберите время в пределах доступных слотов." });
		return true;
	}

	if (hasConflict(bookings, interval.start, interval.end)) {
		json(res, 409, { message: "Это время уже занято. Выберите другой слот." });
		return true;
	}

	const booking = { id: randomUUID(), typeId, ...interval, name, email };
	bookings.push(booking);
	json(res, 201, booking);
	return true;
}
