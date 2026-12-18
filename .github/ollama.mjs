import { execFileSync } from "node:child_process";

export function askQwen(prompt, { json = false, fields, limit = 650 } = {}) {
	let raw;
	try {
		raw = execFileSync(
			"curl",
			[
				"--silent",
				"--show-error",
				"--fail-with-body",
				"--max-time",
				"540",
				"-H",
				"Content-Type: application/json",
				"--data-binary",
				"@-",
				"http://127.0.0.1:11434/api/chat",
			],
			{
				encoding: "utf8",
				input: JSON.stringify({
					model: process.env.OLLAMA_MODEL ?? "qwen3:4b",
					stream: false,
					think: false,
					...(json && { format: "json" }),
					...(fields && {
						format: {
							type: "object",
							required: fields,
							additionalProperties: false,
							properties: Object.fromEntries(
								fields.map((key) => [key, { type: "string" }]),
							),
						},
					}),
					messages: [
						{
							role: "user",
							content:
								prompt +
								"\nТолько итоговый ответ, без описания процесса. /no_think",
						},
					],
					options: { temperature: 0, num_ctx: 16384, num_predict: limit },
				}),
			},
		);
	} catch (error) {
		if (error.status === 28) process.exit(28);
		throw error;
	}
	const result = JSON.parse(raw);
	const answer = result.message.content.trim();
	console.log(
		"Input tokens",
		result.prompt_eval_count,
		"Output tokens",
		result.eval_count,
	);
	if (!answer) throw new Error("Empty model output");
	return answer;
}
