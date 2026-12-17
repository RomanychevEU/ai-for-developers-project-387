import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { app } from "../server.mjs";
import { handleSlots } from "../slots.mjs";
import { createTypes } from "../types.mjs";

async function listen(t, server) {
	server.listen(0, "127.0.0.1");
	await new Promise((resolve) => server.once("listening", resolve));
	t.after(() => server.close());
	return `http://127.0.0.1:${server.address().port}/api/slots`;
}

test("слоты охватывают 14 московских дней и учитывают сетку, длительность и текущее время", async (t) => {
	t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-17T14:00:00.000Z") });
	const url = await listen(t, app());

	const response = await fetch(`${url}?typeId=consultation`);
	assert.equal(response.status, 200);
	assert.match(response.headers.get("content-type"), /^application\/json\b/);
	const days = await response.json();
	assert.equal(days.length, 14);
	assert.deepEqual(days[0], {
		date: "2026-12-17",
		starts: ["2026-12-17T14:15:00.000Z"],
	});
	assert.deepEqual(days[1], {
		date: "2026-12-18",
		starts: Array.from({ length: 34 }, (_, index) =>
			new Date(Date.UTC(2026, 11, 18, 6, index * 15)).toISOString(),
		),
	});
	assert.equal(days.at(-1).date, "2026-12-30");

	const shortMeeting = await fetch(`${url}?typeId=intro`);
	assert.deepEqual((await shortMeeting.json())[0].starts, [
		"2026-12-17T14:15:00.000Z",
		"2026-12-17T14:30:00.000Z",
		"2026-12-17T14:45:00.000Z",
	]);
});

test("после закрытия московский день остаётся в календаре без стартов", async (t) => {
	t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-17T20:59:00.000Z") });
	const url = await listen(t, app());

	const beforeMidnight = await fetch(`${url}?typeId=intro`);
	assert.equal(beforeMidnight.status, 200);
	assert.deepEqual((await beforeMidnight.json())[0], { date: "2026-12-17", starts: [] });

	t.mock.timers.setTime(Date.parse("2026-12-17T21:00:00.000Z"));
	const afterMidnight = await fetch(`${url}?typeId=intro`);
	assert.equal((await afterMidnight.json())[0].date, "2026-12-18");
});

test("слоты исключают пересечение с записью другого типа и допускают соседство", async (t) => {
	t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-17T05:00:00.000Z") });
	const state = {
		types: createTypes(),
		bookings: [{
			typeId: "intro",
			start: "2026-12-17T07:00:00.000Z",
			end: "2026-12-17T07:15:00.000Z",
		}],
		json(res, status, body) {
			res.writeHead(status, { "Content-Type": "application/json" });
			res.end(JSON.stringify(body));
		},
	};
	const url = await listen(t, createServer((req, res) => {
		if (!handleSlots(req, res, state, new URL(req.url, "http://localhost"))) {
			res.writeHead(404).end();
		}
	}));

	const response = await fetch(`${url}?typeId=consultation`);
	assert.equal(response.status, 200);
	const [day] = await response.json();
	assert.deepEqual(day.starts.slice(0, 4), [
		"2026-12-17T06:00:00.000Z",
		"2026-12-17T06:15:00.000Z",
		"2026-12-17T07:15:00.000Z",
		"2026-12-17T07:30:00.000Z",
	]);
});

test("слоты требуют один непустой идентификатор известного типа", async (t) => {
	const url = await listen(t, app());

	for (const query of ["", "?typeId=", "?typeId=%20", "?typeId=intro&typeId=consultation"]) {
		const response = await fetch(url + query);
		assert.equal(response.status, 400);
		assert.equal(typeof (await response.json()).message, "string");
	}

	const unknown = await fetch(`${url}?typeId=unknown`);
	assert.equal(unknown.status, 404);
	assert.equal(typeof (await unknown.json()).message, "string");
});
