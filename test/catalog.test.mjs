import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../server.mjs";

test("каталог возвращает два исходных типа встреч", async (t) => {
	const server = app().listen(0, "127.0.0.1");
	await new Promise((resolve) => server.once("listening", resolve));
	t.after(() => server.close());

	const response = await fetch(
		`http://127.0.0.1:${server.address().port}/api/types`,
	);
	assert.equal(response.status, 200);
	assert.match(response.headers.get("content-type"), /^application\/json\b/);
	assert.deepEqual(await response.json(), [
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
	]);
});
