import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../server.mjs";

const INPUT = {
	name: "Разбор проекта",
	description: "Обсудим план.",
	duration: 30,
};

async function catalog(t) {
	const server = app().listen(0, "127.0.0.1");
	t.after(() => server.close());
	await new Promise((resolve) => server.once("listening", resolve));
	return `http://127.0.0.1:${server.address().port}/api/types`;
}

function publish(url, body) {
	return fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body,
	});
}

test("создание типа возвращает 201 и сразу добавляет его в каталог", async (t) => {
	const url = await catalog(t);
	const response = await publish(
		url,
		JSON.stringify({
			...INPUT,
			name: `  ${INPUT.name}  `,
			description: ` ${INPUT.description} `,
		}),
	);
	assert.equal(response.status, 201);
	const created = await response.json();
	assert.equal(typeof created.id, "string");
	assert.ok(created.id);
	assert.deepEqual(created, { id: created.id, ...INPUT });
	const types = await (await fetch(url)).json();
	assert.equal(types.length, 3);
	assert.deepEqual(types.at(-1), created);
});

test("неверные данные возвращают 400 и оставляют каталог без изменений", async (t) => {
	const url = await catalog(t);
	const invalid = [
		"{",
		"",
		JSON.stringify(null),
		JSON.stringify([]),
		JSON.stringify({
			description: INPUT.description,
			duration: INPUT.duration,
		}),
		JSON.stringify({ ...INPUT, name: "   " }),
		JSON.stringify({ ...INPUT, name: "а".repeat(81) }),
		JSON.stringify({ ...INPUT, description: "" }),
		JSON.stringify({ ...INPUT, description: "а".repeat(501) }),
		JSON.stringify({ ...INPUT, duration: 20 }),
		JSON.stringify({ ...INPUT, duration: "30" }),
		JSON.stringify({ ...INPUT, description: "а".repeat(20_000) }),
	];

	for (const body of invalid) {
		const response = await publish(url, body);
		assert.equal(response.status, 400, body.slice(0, 80));
		assert.ok((await response.json()).message);
	}

	assert.equal((await (await fetch(url)).json()).length, 2);
});
