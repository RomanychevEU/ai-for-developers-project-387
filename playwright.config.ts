import { defineConfig } from "@playwright/test";
export default defineConfig({
	testDir: "e2e",
	use: { baseURL: "http://127.0.0.1:43186", channel: process.env.CI ? undefined : "chrome" },
	webServer: {
		command: "PORT=43186 node server.mjs",
		url: "http://127.0.0.1:43186",
	},
});
