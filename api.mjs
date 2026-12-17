import { handleBookings } from "./bookings.mjs";
import { handleSlots } from "./slots.mjs";
import { createTypes, handleTypes } from "./types.mjs";

function json(res, status, body) {
	res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
	res.end(JSON.stringify(body));
}

export function createApi() {
	const state = { types: createTypes(), bookings: [], json };
	return (req, res) => {
		const url = URL.parse(req.url, "http://localhost");
		switch (url?.pathname) {
			case "/api/types":
				return handleTypes(req, res, state, url);
			case "/api/slots":
				return handleSlots(req, res, state, url);
			case "/api/bookings":
				return handleBookings(req, res, state);
			default:
				return false;
		}
	};
}
