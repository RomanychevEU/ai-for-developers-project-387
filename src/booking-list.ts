import { describeInterval } from "./booking-time";
import { listBookings } from "./generated/sdk.gen";
import type { MeetingType } from "./generated/types.gen";
import "./bookings.css";

export async function renderBookingList(
	root: HTMLElement,
	types: Promise<MeetingType[]>,
) {
	const status = document.createElement("p");
	status.setAttribute("role", "status");
	status.className = "booking-hint";
	status.textContent = "Загружаем записи…";
	root.append(status);

	try {
		const [{ data: bookings }, meetingTypes] = await Promise.all([
			listBookings({ throwOnError: true }),
			types,
		]);
		if (bookings.length === 0) {
			status.textContent = "Будущих записей пока нет.";
			return;
		}
		const names = new Map(meetingTypes.map(({ id, name }) => [id, name]));
		const label = document.createElement("label");
		label.className = "booking-filter";
		label.textContent = "Тип встречи";
		const select = document.createElement("select");
		select.add(new Option("Все типы", ""));
		for (const { id, name } of meetingTypes) {
			select.add(new Option(name, id));
		}
		label.append(select);

		const list = document.createElement("ul");
		list.className = "booking-list";
		list.setAttribute("aria-labelledby", "owner-bookings-heading");
		const entries = bookings.map((booking) => {
			const item = document.createElement("li");
			const time = document.createElement("time");
			time.dateTime = booking.start;
			time.textContent = describeInterval(booking.start, booking.end);
			const meeting = document.createElement("h3");
			meeting.textContent = names.get(booking.typeId) ?? booking.typeId;
			const guest = document.createElement("div");
			const name = document.createElement("strong");
			name.textContent = booking.name;
			const email = document.createElement("div");
			email.textContent = booking.email;
			guest.append(name, email);
			item.append(time, meeting, guest);
			return { typeId: booking.typeId, item };
		});

		list.append(...entries.map(({ item }) => item));
		select.addEventListener("change", () => {
			const selectedType = select.value;
			const visible = entries.filter(
				({ typeId }) => !selectedType || typeId === selectedType,
			);
			list.replaceChildren(...visible.map(({ item }) => item));
		});
		status.replaceWith(label, list);
	} catch {
		status.textContent = "Не удалось загрузить записи.";
	}
}
