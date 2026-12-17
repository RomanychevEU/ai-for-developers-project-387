import { execFileSync } from "node:child_process";

export function askQwen(prompt, { json = false, limit = 650 } = {}) {
  const raw = execFileSync("curl", [
    "--silent", "--show-error", "--fail-with-body", "--max-time", "540",
    "-H", "Content-Type: application/json", "--data-binary", "@-",
    "http://127.0.0.1:11434/api/chat",
  ], {
    encoding: "utf8",
    input: JSON.stringify({
      model: "qwen3:4b", stream: false, think: false,
      ...(json && { format: "json" }),
      messages: [{ role: "user", content: prompt + "\nТолько итоговый ответ, без описания процесса. /no_think" }],
      options: { temperature: 0, num_ctx: 16384, num_predict: limit },
    }),
  });
  const result = JSON.parse(raw);
  const answer = result.message.content.trim();
  console.log("Input tokens", result.prompt_eval_count, "Output tokens", result.eval_count);
  if (!answer) throw new Error("Empty model output");
  return answer;
}
