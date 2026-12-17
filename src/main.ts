import { renderBooking } from "./booking";
import { renderOwner } from "./owner";

const root = document.querySelector("main") as HTMLElement;
const home = root.innerHTML;

function render() {
	switch (location.hash) {
		case "#booking":
			void renderBooking(root);
			break;
		case "#owner":
			renderOwner(root);
			break;
		default:
			root.innerHTML = home;
	}
}

window.addEventListener("hashchange", render);
render();
