import { describeInterval } from "./booking-time";
import { createBooking } from "./generated/sdk.gen";
import type { Booking, MeetingType } from "./generated/types.gen";
import "./bookings.css";

type Selection = { type: MeetingType; start: string; date: string };

export function createBookingForm(
	setBusy: (busy: boolean) => void,
	onSuccess: (booking: Booking, selection: Selection) => void,
	onConflict: (selection: Selection, message: string) => void,
) {
	const form = document.createElement("form");
	form.className = "booking-form";
	form.setAttribute("aria-labelledby", "booking-form-heading");
	form.innerHTML = `
		<h3 id="booking-form-heading">Данные гостя</h3>
		<p class="booking-summary"></p>
		<p class="booking-hint">Используйте вымышленные данные. Записи открыты для просмотра.</p>
		<div class="booking-fields">
			<label>Имя <input name="name" autocomplete="off" required></label>
			<label>Почта <input name="email" inputmode="email" autocomplete="off" required></label>
		</div>
		<button type="submit">Записаться</button>
		<p role="alert" class="booking-error"></p>
	`;
	const summary = form.querySelector(".booking-summary") as HTMLElement;
	const submit = form.querySelector("button") as HTMLButtonElement;
	const error = form.querySelector('[role="alert"]') as HTMLElement;
	let selection: Selection | undefined;

	function select(slot?: Selection) {
		selection = slot;
		form.hidden = !slot;
		error.textContent = "";
		if (slot) {
			const end = new Date(
				Date.parse(slot.start) + slot.type.duration * 60_000,
			);
			summary.textContent = `${slot.type.name} · ${describeInterval(slot.start, end.toISOString())}`;
		}
	}

	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		const slot = selection;
		if (!slot || submit.disabled) return;
		const fields = new FormData(form);
		submit.disabled = true;
		submit.textContent = "Записываем…";
		setBusy(true);
		error.textContent = "";
		try {
			const result = await createBooking({
				body: {
					typeId: slot.type.id,
					start: slot.start,
					name: String(fields.get("name")),
					email: String(fields.get("email")),
				},
			});
			if (result.data) {
				form.reset();
				onSuccess(result.data, slot);
			} else if (result.response?.status === 409) {
				onConflict(
					slot,
					result.error?.message ||
						"Это время уже занято. Выберите другой слот.",
				);
			} else {
				error.textContent = result.error?.message || "Не удалось записаться.";
			}
		} catch {
			error.textContent = "Не удалось записаться.";
		} finally {
			submit.disabled = false;
			submit.textContent = "Записаться";
			setBusy(false);
		}
	});

	select();
	return { form, select };
}
