import { describeInterval } from "./booking-time";
import { listBookings } from "./generated/sdk.gen";
import type { MeetingType } from "./generated/types.gen";
import "./bookings.css";

export function renderBookingList(
	root: HTMLElement,
	types: Promise<MeetingType[]>,
) {
	const status = document.createElement("p");
	status.setAttribute("role", "status");
	status.className = "booking-hint";
	status.textContent = "Загружаем записи…";
	root.append(status);

	const label = document.createElement("label");
	label.className = "booking-filter";
	label.textContent = "Тип встречи";
	const select = document.createElement("select");
	select.add(new Option("Все типы", ""));
	label.append(select);
	const names = new Map<string, string>();
	const optionsByName = new Map<
		string,
		Map<MeetingType["duration"], HTMLOptionElement[]>
	>();
	const addType = ({ id, name, duration }: MeetingType) => {
		const option = new Option(name, id);
		names.set(id, name);
		select.add(option);

		const durations = optionsByName.get(name);
		if (!durations) {
			optionsByName.set(name, new Map([[duration, [option]]]));
			return;
		}

		const sameDuration = durations.get(duration) ?? [];
		sameDuration.push(option);
		durations.set(duration, sameDuration);
		for (const [minutes, options] of durations) {
			options.forEach((entry, index) => {
				const ordinal = options.length > 1 ? `, №${index + 1}` : "";
				entry.text = `${name} (${minutes} мин${ordinal})`;
			});
		}
	};

	void Promise.all([
		listBookings({ throwOnError: true }),
		types.then((meetingTypes) => meetingTypes.forEach(addType)),
	])
		.then(([{ data: bookings }]) => {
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

			const updateList = () => {
				const selectedType = select.value;
				const visible = entries.filter(
					({ typeId }) => !selectedType || typeId === selectedType,
				);
				list.replaceChildren(...visible.map(({ item }) => item));
				if (visible.length > 0) {
					status.textContent = "";
				} else {
					status.textContent = selectedType
						? "По этому типу встречи пока нет записей."
						: "Будущих записей пока нет.";
				}
			};
			select.addEventListener("change", updateList);
			status.before(label);
			status.after(list);
			updateList();
		})
		.catch(() => {
			status.textContent = "Не удалось загрузить записи.";
		});
	return addType;
}
