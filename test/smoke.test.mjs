import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../server.mjs";

test("serves the calendar", async (t) => {
	const server = app().listen(0, "127.0.0.1");
	await new Promise((resolve) => server.once("listening", resolve));
	t.after(() => server.close());
	const response = await fetch(`http://127.0.0.1:${server.address().port}`);
	assert.equal(response.status, 200);
	const html = await response.text();
	assert.match(html, /Календарь звонков/);
	assert.match(html, /href="#booking"[^>]*>Записаться на звонок/);
});
