const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MOSCOW_OFFSET = 3 * 60 * MINUTE;
const OPEN = 9 * 60 * MINUTE;
const CLOSE = 18 * 60 * MINUTE;
const STEP = 15 * MINUTE;
const WINDOW_DAYS = 14;

function moscowDayStart(time) {
	return Math.floor((time + MOSCOW_OFFSET) / DAY) * DAY - MOSCOW_OFFSET;
}

export function slotInterval(start, duration, now = Date.now()) {
	if (typeof start !== "string") return null;
	const startTime = Date.parse(start);
	if (!Number.isFinite(startTime) || new Date(startTime).toISOString() !== start) {
		return null;
	}

	const today = moscowDayStart(now);
	const day = moscowDayStart(startTime);
	const elapsed = startTime - day;
	const endTime = startTime + duration * MINUTE;
	if (
		startTime <= now ||
		day >= today + WINDOW_DAYS * DAY ||
		elapsed < OPEN ||
		elapsed % STEP !== 0 ||
		endTime > day + CLOSE
	) {
		return null;
	}
	return { start, end: new Date(endTime).toISOString() };
}

export function hasConflict(bookings, start, end) {
	return bookings.some((booking) => start < booking.end && booking.start < end);
}

export function handleSlots(req, res, { types, bookings, json }, url) {
	if (req.method !== "GET") return false;

	const ids = url.searchParams.getAll("typeId");
	if (ids.length !== 1 || ids[0].trim() === "") {
		json(res, 400, { message: "Укажите один тип встречи." });
		return true;
	}
	const type = types.get(ids[0]);
	if (!type) {
		json(res, 404, { message: "Тип встречи не найден." });
		return true;
	}

	const now = Date.now();
	const today = moscowDayStart(now);
	const days = Array.from({ length: WINDOW_DAYS }, (_, index) => {
		const day = today + index * DAY;
		const date = new Date(day + MOSCOW_OFFSET).toISOString().slice(0, 10);
		const starts = [];
		for (let time = day + OPEN; time < day + CLOSE; time += STEP) {
			const start = new Date(time).toISOString();
			const slot = slotInterval(start, type.duration, now);
			if (slot && !hasConflict(bookings, slot.start, slot.end)) starts.push(start);
		}
		return { date, starts };
	});
	json(res, 200, days);
	return true;
}
