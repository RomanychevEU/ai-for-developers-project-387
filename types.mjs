import { randomUUID } from "node:crypto";
import { readJson } from "./read-json.mjs";

const DURATIONS = new Set([15, 30, 45, 60, 90]);

const DEFAULT_TYPES = [
	{
		id: "intro",
		name: "Знакомство",
		description: "Короткий звонок, чтобы познакомиться и обсудить ваш вопрос.",
		duration: 15,
	},
	{
		id: "consultation",
		name: "Консультация",
		description: "Подробно обсудим задачу и возможные решения.",
		duration: 45,
	},
];

export function createTypes() {
	return new Map(DEFAULT_TYPES.map((type) => [type.id, { ...type }]));
}

export async function handleTypes(req, res, { types, json }) {
	if (req.method === "GET") {
		json(res, 200, [...types.values()]);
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

	const name = typeof input?.name === "string" ? input.name.trim() : "";
	const description =
		typeof input?.description === "string" ? input.description.trim() : "";
	const duration = input?.duration;
	if (!name || [...name].length > 80) {
		json(res, 400, { message: "Введите название от 1 до 80 знаков." });
	} else if (!description || [...description].length > 500) {
		json(res, 400, { message: "Введите описание от 1 до 500 знаков." });
	} else if (!DURATIONS.has(duration)) {
		json(res, 400, {
			message: "Выберите длительность из 15, 30, 45, 60 или 90 минут.",
		});
	} else {
		const type = { id: randomUUID(), name, description, duration };
		types.set(type.id, type);
		json(res, 201, type);
	}
	return true;
}
