import { TIME } from "./booking-time";
import { listSlots } from "./generated/sdk.gen";
import type { MeetingType, SlotDay } from "./generated/types.gen";
import "./slots.css";

const DATE = new Intl.DateTimeFormat("ru-RU", {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: "UTC",
});
const WEEKDAY = new Intl.DateTimeFormat("ru-RU", {
	weekday: "short",
	timeZone: "UTC",
});
const MONTH = new Intl.DateTimeFormat("ru-RU", {
	month: "short",
	timeZone: "UTC",
});

function button(label: string) {
	const control = document.createElement("button");
	control.type = "button";
	control.textContent = label;
	return control;
}

function group(label: string, className: string) {
	const fieldset = document.createElement("fieldset");
	fieldset.className = className;
	const legend = document.createElement("legend");
	legend.textContent = label;
	const options = document.createElement("div");
	fieldset.append(legend, options);
	return { fieldset, options };
}

export async function renderSlots(
	root: HTMLElement,
	type: MeetingType,
	onSelect: (slot?: { start: string; date: string }) => void,
	preferredDate?: string,
) {
	const panel = document.createElement("div");
	panel.className = "slots-panel";
	const heading = document.createElement("h3");
	heading.textContent = `Свободное время · ${type.name}`;
	const zone = document.createElement("p");
	zone.className = "slots-zone";
	zone.textContent = "Московское время (UTC+3)";
	const status = document.createElement("p");
	status.setAttribute("role", "status");
	status.className = "slots-status";
	status.textContent = "Загружаем свободное время…";
	panel.append(heading, zone, status);
	root.replaceChildren(panel);

	try {
		const { data } = await listSlots({
			query: { typeId: type.id },
			throwOnError: true,
		});
		if (!root.contains(panel)) return;

		const days = group("День встречи", "slot-days");
		const times = group("Время начала", "slot-times");
		let initialDay: HTMLButtonElement | undefined;

		function showTimes(day: SlotDay) {
			times.options.replaceChildren();

			if (day.starts.length === 0) {
				const empty = document.createElement("p");
				empty.textContent = "Свободного времени на этот день нет.";
				times.options.append(empty);
			}

			for (const start of day.starts) {
				const label = TIME.format(new Date(start));
				const timeButton = button(label);
				timeButton.setAttribute("aria-pressed", "false");
				timeButton.addEventListener("click", () => {
					deselect(times.options);
					timeButton.setAttribute("aria-pressed", "true");
					status.textContent = `Выбрано: ${DATE.format(new Date(day.date))}, ${label}.`;
					onSelect({ start, date: day.date });
				});
				times.options.append(timeButton);
			}
		}

		for (const day of data) {
			const date = new Date(day.date);
			const dayButton = button(WEEKDAY.format(date));
			const number = document.createElement("strong");
			number.textContent = String(date.getUTCDate());
			dayButton.append(number, MONTH.format(date));
			dayButton.setAttribute("aria-label", DATE.format(date));
			dayButton.setAttribute("aria-pressed", "false");
			dayButton.addEventListener("click", () => {
				if (dayButton.getAttribute("aria-pressed") === "true") return;
				onSelect();
				status.textContent = "";
				deselect(days.options);
				dayButton.setAttribute("aria-pressed", "true");
				showTimes(day);
			});
			if (preferredDate === day.date) initialDay = dayButton;
			days.options.append(dayButton);
		}

		status.textContent = "";
		status.before(days.fieldset, times.fieldset);
		(initialDay ?? days.options.querySelector("button"))?.click();
	} catch {
		if (!root.contains(panel)) return;
		status.textContent = "Не удалось загрузить свободное время.";
		const retry = button("Повторить");
		retry.addEventListener("click", () =>
			renderSlots(root, type, onSelect, preferredDate),
		);
		panel.append(retry);
	}
}

function deselect(group: HTMLElement) {
	group
		.querySelector('[aria-pressed="true"]')
		?.setAttribute("aria-pressed", "false");
}
