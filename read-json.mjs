const MAX_BODY_BYTES = 16 * 1024;

export async function readJson(req) {
	const chunks = [];
	let size = 0;
	for await (const chunk of req.iterator({ destroyOnReturn: false })) {
		size += chunk.length;
		if (size > MAX_BODY_BYTES) {
			req.resume();
			throw new Error("Слишком большой запрос.");
		}
		chunks.push(chunk);
	}
	const body = new TextDecoder("utf-8", { fatal: true }).decode(
		Buffer.concat(chunks),
	);
	return JSON.parse(body);
}
