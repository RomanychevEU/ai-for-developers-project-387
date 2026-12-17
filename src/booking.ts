import { createBookingForm } from "./booking-form";
import { describeInterval } from "./booking-time";
import { listMeetingTypes } from "./generated/sdk.gen";
import { renderSlots } from "./slots";

export async function renderBooking(root: HTMLElement) {
	root.innerHTML = "<h2>Страница записи</h2>";
	const status = document.createElement("p");
	status.setAttribute("role", "status");
	status.textContent = "Загружаем типы встреч…";
	root.append(status);

	try {
		const { data: types } = await listMeetingTypes({ throwOnError: true });
		if (types.length === 0) {
			status.textContent = "Типов встреч пока нет.";
			return;
		}

		const catalog = document.createElement("ul");
		catalog.className = "catalog";
		catalog.setAttribute("aria-label", "Типы встреч");
		const slots = document.createElement("section");
		const feedback = document.createElement("div");
		feedback.className = "booking-feedback";
		const conflict = document.createElement("p");
		conflict.setAttribute("role", "alert");
		conflict.className = "booking-error";
		const confirmation = document.createElement("div");
		confirmation.className = "booking-confirmation";
		feedback.append(conflict, confirmation);

		const booking = createBookingForm(
			(busy) => {
				catalog.inert = busy;
				slots.inert = busy;
			},
			(record, { type, date }) => {
				const title = document.createElement("h3");
				title.textContent = "Запись подтверждена";
				title.tabIndex = -1;
				const details = document.createElement("p");
				details.textContent = `${type.name} · ${describeInterval(record.start, record.end)}`;
				confirmation.replaceChildren(title, details);
				title.focus();
				showSlots(type, date);
			},
			({ type, date }, message) => {
				conflict.textContent = message;
				conflict.tabIndex = -1;
				conflict.focus();
				showSlots(type, date);
			},
		);

		function clearFeedback() {
			conflict.textContent = "";
			confirmation.replaceChildren();
		}

		function showSlots(type: (typeof types)[number], date?: string) {
			booking.select();
			void renderSlots(
				slots,
				type,
				(slot) => {
					if (slot) clearFeedback();
					booking.select(slot ? { ...slot, type } : undefined);
				},
				date,
			);
		}

		for (const type of types) {
			const item = document.createElement("li");
			const name = document.createElement("h3");
			name.textContent = type.name;
			const description = document.createElement("p");
			description.textContent = type.description;
			const duration = document.createElement("small");
			duration.textContent = `${type.duration} мин`;
			const select = document.createElement("button");
			select.type = "button";
			select.textContent = "Выбрать";
			select.setAttribute("aria-label", `Выбрать «${type.name}»`);
			select.setAttribute("aria-pressed", "false");
			select.addEventListener("click", () => {
				if (select.getAttribute("aria-pressed") === "true") return;
				catalog
					.querySelector('[aria-pressed="true"]')
					?.setAttribute("aria-pressed", "false");
				select.setAttribute("aria-pressed", "true");
				clearFeedback();
				showSlots(type);
			});
			item.append(duration, name, description, select);
			catalog.append(item);
		}

		status.replaceWith(catalog, feedback, slots, booking.form);
	} catch {
		status.textContent = "Не удалось загрузить типы встреч.";
	}
}
