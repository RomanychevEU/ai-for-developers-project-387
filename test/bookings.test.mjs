import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../server.mjs";

const START = "2026-12-18T06:00:00.000Z";
const GUEST = {
	typeId: "intro",
	start: START,
	name: "  Гость  ",
	email: "  guest@example.test  ",
};

async function calendar(t) {
	t.mock.timers.enable({
		apis: ["Date"],
		now: new Date("2026-12-17T06:00:00.000Z"),
	});
	const server = app();
	server.listen(0, "127.0.0.1");
	await new Promise((resolve) => server.once("listening", resolve));
	t.after(() => server.close());
	const origin = `http://127.0.0.1:${server.address().port}`;
	const post = (body) =>
		fetch(`${origin}/api/bookings`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: typeof body === "string" ? body : JSON.stringify(body),
		});
	const list = async () => {
		const response = await fetch(`${origin}/api/bookings`);
		assert.equal(response.status, 200);
		return response.json();
	};
	return { post, list, origin };
}

test("запись возвращает интервал, список отсортирован и исключает начавшиеся встречи", async (t) => {
	const { post, list } = await calendar(t);
	assert.deepEqual(await list(), []);

	const later = await post({ ...GUEST, start: "2026-12-30T14:45:00.000Z" });
	assert.equal(later.status, 201);
	const laterBooking = await later.json();
	assert.equal(laterBooking.end, "2026-12-30T15:00:00.000Z");

	const response = await post(GUEST);
	assert.equal(response.status, 201);
	assert.match(response.headers.get("content-type"), /^application\/json\b/);
	const booking = await response.json();
	assert.equal(typeof booking.id, "string");
	assert.ok(booking.id.length > 0);
	assert.notEqual(booking.id, laterBooking.id);
	assert.deepEqual(booking, {
		id: booking.id,
		typeId: "intro",
		start: START,
		end: "2026-12-18T06:15:00.000Z",
		name: "Гость",
		email: "guest@example.test",
	});
	assert.deepEqual(await list(), [booking, laterBooking]);

	t.mock.timers.setTime(Date.parse(START));
	assert.deepEqual(await list(), [laterBooking]);
});

test("некорректные поля, границы времени и неизвестный тип не создают запись", async (t) => {
	const { post, list } = await calendar(t);
	for (const body of [
		"{",
		null,
		[],
		{},
		{ ...GUEST, typeId: 9 },
		{ ...GUEST, typeId: " " },
		{ ...GUEST, name: " " },
		{ ...GUEST, name: "я".repeat(81) },
		{ ...GUEST, email: 123 },
		{ ...GUEST, email: " " },
		{ ...GUEST, email: "g@example" },
		{ ...GUEST, email: "g @example.test" },
		{ ...GUEST, email: `${"a".repeat(250)}@example.test` },
		{ ...GUEST, start: "2026-12-17T06:00:00.000Z" },
		{ ...GUEST, start: "2026-12-17T05:45:00.000Z" },
		{ ...GUEST, start: "2026-12-18T05:45:00.000Z" },
		{ ...GUEST, start: "2026-12-18T06:00:00Z" },
		{ ...GUEST, start: "2026-12-18T06:25:00.000Z" },
		{ ...GUEST, start: "2026-12-31T06:00:00.000Z" },
		{ ...GUEST, typeId: "consultation", start: "2026-12-18T14:30:00.000Z" },
	]) {
		const response = await post(body);
		assert.equal(response.status, 400, JSON.stringify(body));
		assert.equal(typeof (await response.json()).message, "string");
	}

	const unknown = await post({ ...GUEST, typeId: "missing" });
	assert.equal(unknown.status, 404);
	assert.equal(typeof (await unknown.json()).message, "string");
	assert.deepEqual(await list(), []);
});

test("общий календарь запрещает частичное пересечение и допускает соседство", async (t) => {
	const { post, list, origin } = await calendar(t);
	const response = await post({
		...GUEST,
		typeId: "consultation",
		start: "2026-12-18T07:00:00.000Z",
	});
	assert.equal(response.status, 201);

	const inside = await post({ ...GUEST, start: "2026-12-18T07:15:00.000Z" });
	assert.equal(inside.status, 409);
	assert.equal(typeof (await inside.json()).message, "string");

	const overlaps = await post({
		...GUEST,
		typeId: "consultation",
		start: "2026-12-18T06:30:00.000Z",
	});
	assert.equal(overlaps.status, 409);
	assert.equal(typeof (await overlaps.json()).message, "string");
	assert.deepEqual(await list(), [await response.json()]);

	const before = await post({ ...GUEST, start: "2026-12-18T06:45:00.000Z" });
	assert.equal(before.status, 201);
	const after = await post({ ...GUEST, start: "2026-12-18T07:45:00.000Z" });
	assert.equal(after.status, 201);

	const slots = await fetch(`${origin}/api/slots?typeId=intro`);
	assert.equal(slots.status, 200);
	assert.deepEqual((await slots.json())[1].starts.slice(0, 4), [
		START,
		"2026-12-18T06:15:00.000Z",
		"2026-12-18T06:30:00.000Z",
		"2026-12-18T08:00:00.000Z",
	]);
});

test("два одновременных запроса на одно время создают одну запись", async (t) => {
	const { post, list } = await calendar(t);
	const responses = await Promise.all([
		post(GUEST),
		post({ ...GUEST, name: "Другой гость" }),
	]);
	assert.deepEqual(responses.map(({ status }) => status).sort(), [201, 409]);
	const created = await responses.find(({ status }) => status === 201).json();
	const rejected = await responses.find(({ status }) => status === 409).json();
	assert.equal(typeof rejected.message, "string");
	assert.deepEqual(await list(), [created]);
});
