const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

menuToggle.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

const form = document.querySelector("#trajet-form");
const departure = document.querySelector("#depart");
const destination = document.querySelector("#arrivee");
const date = document.querySelector("#date-trajet");
const tripFeedback = document.querySelector("#trip-feedback");
const frenchDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

date.addEventListener("input", () => {
    date.toggleAttribute("data-filled", Boolean(date.value));
});

document.querySelector(".swap-button").addEventListener("click", () => {
    [departure.value, destination.value] = [destination.value, departure.value];
});

const searchResults = document.querySelector("#trip-search-results");
const tripTemplate = document.querySelector("#trip-result-template");
const searchMaps = [];

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    selectTab(tabs[0]);
    const from = departure.value.trim();
    const to = destination.value.trim();
    if (!from || !to) {
        tripFeedback.textContent = "Renseignez le départ et la destination.";
        (from ? destination : departure).focus();
        return;
    }

    const submit = form.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    tripFeedback.textContent = "Recherche des itinéraires de démonstration…";
    for (const map of searchMaps.splice(0)) map.remove();
    searchResults.replaceChildren();
    searchResults.hidden = true;

    try {
        const requestedDate = date.value;
        const routes = await getDemoData("trajets", { departure: from, destination: to, date: requestedDate });
        searchResults.hidden = routes.length === 0;
        for (const route of routes) {
            const result = tripTemplate.content.firstElementChild.cloneNode(true);
            fillDemoFields(result, {
                ...route,
                duration: route.durationMinutes + " min",
                date: route.date ? " · Date choisie : " + frenchDate.format(new Date(route.date + "T00:00:00Z")) : "",
            });
            searchResults.append(result);
            searchMaps.push(createDemoTripMap(result.querySelector(".trip-map"), route));
        }
        tripFeedback.textContent = routes.length
            ? routes.length + (routes.length === 1 ? " itinéraire trouvé." : " itinéraires trouvés.")
            : "Aucun itinéraire de démonstration pour ces lieux. Essayez Gare de Rennes → Campus Beaulieu.";
    } catch {
        tripFeedback.textContent = "La recherche est momentanément indisponible.";
    } finally {
        submit.disabled = false;
    }
});

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const maps = [];

function selectTab(selected) {
    for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    }
    if (selected === tabs[0]) {
        requestAnimationFrame(() => [...maps, ...searchMaps].forEach((map) => map.refresh()));
    }
}

for (const tab of tabs) {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
        let next;
        switch (event.key) {
            case "ArrowLeft":
            case "ArrowRight":
                next = tabs.find((candidate) => candidate !== tab);
                break;
            case "Home":
                next = tabs[0];
                break;
            case "End":
                next = tabs.at(-1);
                break;
            default:
                return;
        }
        event.preventDefault();
        selectTab(next);
        next.focus();
    });
}

const examples = {
    notifications: ["Notifications", "Les alertes de départ sont présentées dans cette démonstration. Aucune notification réelle n’est envoyée."],
    connexion: ["Connexion", "La connexion au compte sera disponible avec l’application."],
    compte: ["Créer un compte", "La création de compte sera disponible avec l’application."],
};
const dialog = document.querySelector("#details-dialog");
const dialogMapContainer = dialog.querySelector(".dialog-route-map");
const activatePlan = document.querySelector("#activate-plan");
let dashboard;
let dialogMap;

for (const button of document.querySelectorAll("[data-details]")) {
    button.addEventListener("click", () => {
        const type = button.dataset.details;
        const route = type === "plan" ? dashboard?.alternativeRoute : type === "trajet" ? dashboard?.route : undefined;
        const [title, description] = route
            ? [route.name, route.description + " Durée de démonstration : " + route.durationMinutes + " min."]
            : examples[type] ?? ["Itinéraire", "Les données de démonstration sont indisponibles."];
        dialog.querySelector("#details-title").textContent = title;
        dialog.querySelector("#details-description").textContent = description;
        dialogMapContainer.hidden = !route;
        dialog.showModal();
        if (route) {
            dialogMapContainer.querySelector(".map-message").textContent = "Chargement de la carte…";
            dialogMapContainer.querySelector(".map-message").hidden = false;
            dialogMap = createDemoTripMap(dialogMapContainer, route);
        }
    });
}

dialog.addEventListener("close", () => {
    dialogMap?.remove();
    dialogMap = undefined;
    dialogMapContainer.classList.remove("map-unavailable");
    dialogMapContainer.hidden = true;
});

function showDashboard(data) {
    dashboard = data;
    const { route, alternativeRoute, nextTrip, alert, monthly } = data;
    const scheduledTrips = Array.from(document.querySelectorAll("[data-scheduled-trip]"));
    const baseTrip = {
        departure: "(" + route.departure + ")",
        destination: "(" + route.destination + ")",
        countdown: "Dans " + nextTrip.minutesUntilDeparture + " min (à " + nextTrip.departureTime + ")",
        status: nextTrip.status,
        service: nextTrip.service,
        carbon: nextTrip.carbon,
    };

    for (const trip of scheduledTrips) {
        fillDemoFields(trip, baseTrip);
        maps.push(createDemoTripMap(trip.querySelector(".trip-map"), route));
    }
    fillDemoFields(document.querySelector("#plan-b"), {
        departure: baseTrip.departure,
        destination: baseTrip.destination,
        alertTitle: alert.title.toUpperCase(),
        delay: alert.delay,
        planService: alert.planService,
        planArrival: "AVANTAGE : Arrivée à " + alert.arrivalTime + " (+" + alert.arrivalDelay + " min)",
        planCarbon: alert.carbon,
        planDuration: alternativeRoute.durationMinutes + " min",
    });
    fillDemoFields(document.querySelector(".monthly"), { ...monthly, monthlyCarbon: monthly.carbon });

    activatePlan.disabled = false;
    activatePlan.addEventListener("click", () => {
        const active = activatePlan.getAttribute("aria-pressed") !== "true";
        activatePlan.setAttribute("aria-pressed", String(active));
        activatePlan.firstChild.textContent = active ? "Plan B activé " : "Activer le plan B ";
        maps[0].setRoute(active ? alternativeRoute : route);
        fillDemoFields(scheduledTrips[0], active
            ? { ...baseTrip, countdown: "Arrivée prévue à " + alert.arrivalTime, status: "Plan B", service: alert.planService, carbon: alert.carbon }
            : baseTrip);
    });
}

getDemoData("demo").then(showDashboard).catch(() => {
    for (const message of document.querySelectorAll("[data-scheduled-trip] .map-message")) {
        message.textContent = "Données de démonstration indisponibles.";
    }
});
