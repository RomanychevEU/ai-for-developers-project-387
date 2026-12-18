import { renderBookingList } from "./booking-list";
import { createMeetingType, listMeetingTypes } from "./generated/sdk.gen";
import type { MeetingType, MeetingTypeInput } from "./generated/types.gen";
import "./owner.css";

function appendType(catalog: HTMLUListElement, type: MeetingType) {
	const item = document.createElement("li");
	const name = document.createElement("h3");
	name.textContent = type.name;
	const description = document.createElement("p");
	description.textContent = type.description;
	const duration = document.createElement("small");
	duration.textContent = `${type.duration} мин`;
	item.append(duration, name, description);
	catalog.append(item);
}

export function renderOwner(root: HTMLElement) {
	root.innerHTML = `
		<section class="owner">
			<h1>Календарь владельца</h1>
			<div class="owner-layout">
				<form aria-labelledby="owner-form-heading">
					<h2 id="owner-form-heading">Новый тип встречи</h2>
					<label>Название <input name="name" required></label>
					<label>Описание <textarea name="description" rows="4" required></textarea></label>
					<label>Длительность
						<select name="duration">
							<option value="15">15 минут</option>
							<option value="30">30 минут</option>
							<option value="45">45 минут</option>
							<option value="60">60 минут</option>
							<option value="90">90 минут</option>
						</select>
					</label>
					<button type="submit" disabled>Опубликовать</button>
					<p role="status" class="owner-status"></p>
				</form>
				<section aria-labelledby="owner-catalog-heading">
					<h2 id="owner-catalog-heading">Типы встреч</h2>
					<p role="status" class="owner-status">Загружаем типы встреч…</p>
					<ul class="catalog" aria-labelledby="owner-catalog-heading"></ul>
				</section>
			</div>
			<section class="owner-bookings" aria-labelledby="owner-bookings-heading">
				<h2 id="owner-bookings-heading">Предстоящие записи</h2>
			</section>
		</section>
	`;

	const form = root.querySelector("form") as HTMLFormElement;
	const button = form.querySelector("button") as HTMLButtonElement;
	const status = form.querySelector('[role="status"]') as HTMLElement;
	const catalog = root.querySelector(".catalog") as HTMLUListElement;
	const catalogStatus = catalog.previousElementSibling as HTMLElement;

	const types = listMeetingTypes({ throwOnError: true }).then(
		({ data }) => data,
	);
	const addTypeToFilter = renderBookingList(
		root.querySelector(".owner-bookings") as HTMLElement,
		types,
	);
	void types
		.then((data) => {
			for (const type of data) appendType(catalog, type);
			catalogStatus.textContent = "";
		})
		.catch(() => {
			catalogStatus.textContent = "Не удалось загрузить типы встреч.";
		})
		.finally(() => {
			button.disabled = false;
		});

	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (button.disabled) return;
		const input = new FormData(form);
		const body = {
			name: String(input.get("name")),
			description: String(input.get("description")),
			duration: Number(input.get("duration")) as MeetingTypeInput["duration"],
		};
		button.disabled = true;
		status.textContent = "Публикуем…";
		try {
			const { data, error } = await createMeetingType({ body });
			if (data) {
				appendType(catalog, data);
				addTypeToFilter(data);
				form.reset();
				status.textContent = "Тип встречи опубликован.";
			} else {
				status.textContent =
					error?.message || "Не удалось опубликовать тип встречи.";
			}
		} catch {
			status.textContent = "Не удалось опубликовать тип встречи.";
		} finally {
			button.disabled = false;
		}
	});
}
