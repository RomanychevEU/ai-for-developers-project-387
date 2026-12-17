const DATE = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	timeZone: "Europe/Moscow",
});

export const TIME = new Intl.DateTimeFormat("ru-RU", {
	hour: "2-digit",
	minute: "2-digit",
	timeZone: "Europe/Moscow",
});

export function describeInterval(start: string, end: string) {
	const startsAt = new Date(start);
	return `${DATE.format(startsAt)}, ${TIME.format(startsAt)}–${TIME.format(new Date(end))} МСК`;
}
