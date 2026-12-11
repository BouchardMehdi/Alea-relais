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
const passages = document.querySelector("#star-passages");
const passageList = passages.querySelector("ul");
const passageStatus = passages.querySelector("#star-passages-status");
const todayInRennes = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
});

async function showPassages(stop) {
    passages.hidden = false;
    passageList.replaceChildren();
    passageStatus.textContent = "Chargement des prochains passages à " + stop + "…";
    try {
        const { departures, complete } = await getDemoData("star/passages", { stop });
        for (const { line, mode, destination, time, realtime } of departures) {
            const item = document.createElement("li");
            item.textContent = mode + " " + line + " vers " + destination + " · " + time + " · " + (realtime ? "Temps réel" : "Horaire prévu");
            passageList.append(item);
        }
        passageStatus.textContent = departures.length
            ? "À l’arrêt " + stop + (complete ? "" : " · Certains horaires sont indisponibles")
            : (complete ? "Aucun prochain passage publié pour " + stop + "." : "Certains horaires sont indisponibles pour " + stop + ".");
    } catch {
        passageStatus.textContent = "Prochains passages momentanément indisponibles.";
    }
}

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
    tripFeedback.textContent = "Recherche des itinéraires STAR…";
    for (const map of searchMaps.splice(0)) map.remove();
    searchResults.replaceChildren();
    searchResults.hidden = true;
    passages.hidden = true;

    const requestedDate = date.value;
    const showUpcoming = !requestedDate || requestedDate === todayInRennes.format(new Date());
    try {
        const routes = await getDemoData("trajets", { departure: from, destination: to, date: requestedDate });
        searchResults.hidden = routes.length === 0;
        for (const route of routes) {
            const result = tripTemplate.content.firstElementChild.cloneNode(true);
            fillDemoFields(result, {
                ...route,
                duration: route.durationMinutes + " min",
                date: route.date ? " · Date choisie : " + frenchDate.format(new Date(route.date + "T00:00:00Z")) : "",
                schedule: route.departureTime + " → " + route.arrivalTime,
                boarding: route.firstTransitTime ? route.status + " à " + route.firstTransitTime : "",
            });
            const alerts = result.querySelector(".trip-alerts");
            for (const alert of route.alerts) {
                const item = document.createElement("li");
                item.textContent = trafficSummary(alert, true, route);
                alerts.append(item);
            }
            alerts.hidden = alerts.childElementCount === 0;
            searchResults.append(result);
            searchMaps.push(createDemoTripMap(result.querySelector(".trip-map"), route));
        }
        tripFeedback.textContent = routes.length
            ? routes.length + (routes.length === 1 ? " itinéraire trouvé." : " itinéraires trouvés.")
            : "Aucun itinéraire STAR trouvé pour ces arrêts et cette date.";
        if (showUpcoming) {
            await showPassages(routes[0]?.departure ?? from);
        }
    } catch (error) {
        tripFeedback.textContent = error.message;
        if (showUpcoming && error.cause !== 400) await showPassages(from);
    } finally {
        submit.disabled = false;
    }
});

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
let dashboardMap;

function selectTab(selected) {
    for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    }
    if (selected === tabs[0]) {
        requestAnimationFrame(() => [dashboardMap, ...searchMaps].forEach((map) => map?.refresh()));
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
            ? [route.name, route.description + " Durée : " + route.durationMinutes + " min."]
            : examples[type] ?? ["Itinéraire", "Les données STAR sont indisponibles."];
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

const stopList = document.querySelector("#star-stops");
getDemoData("star/arrets").then((names) => {
    stopList.replaceChildren(...names.map((name) => {
        const option = document.createElement("option");
        option.value = name;
        return option;
    }));
}).catch(() => {
    // The form still accepts a stop's name when suggestions are unavailable.
});

const starFeedback = document.querySelector("#star-feedback");
const scheduledTrip = document.querySelector("[data-scheduled-trip]");
const planCard = document.querySelector("#plan-b");

function showDashboard(data) {
    dashboard = data;
    const { route, alternativeRoute, alert, alertsAvailable } = data;
    fillDemoFields(planCard, {
        alertTitle: alert?.title ?? "Infos trafic STAR",
        alertDescription: trafficSummary(alert, alertsAvailable, route),
    });

    if (!route) {
        starFeedback.textContent = "Aucun itinéraire trouvé pour le prochain départ.";
        return;
    }

    function showRoute(selected, active) {
        fillDemoFields(scheduledTrip, {
            departure: selected.departure,
            destination: selected.destination,
            countdown: active ? "Arrivée à " + selected.arrivalTime : (selected.firstTransitTime ?? selected.departureTime),
            status: selected.status,
            service: selected.service,
        });
    }

    starFeedback.hidden = true;
    scheduledTrip.hidden = false;
    showRoute(route, false);
    dashboardMap = createDemoTripMap(scheduledTrip.querySelector(".trip-map"), route);
    if (!alternativeRoute) return;

    fillDemoFields(planCard, {
        departure: route.departure,
        destination: route.destination,
        planService: alternativeRoute.service,
        planArrival: "Arrivée à " + alternativeRoute.arrivalTime,
        planDuration: alternativeRoute.durationMinutes + " min",
    });
    planCard.querySelector(".trip-route").hidden = false;
    planCard.querySelector(".plan-row").hidden = false;
    activatePlan.disabled = false;
    activatePlan.addEventListener("click", () => {
        const active = activatePlan.getAttribute("aria-pressed") !== "true";
        activatePlan.setAttribute("aria-pressed", String(active));
        activatePlan.firstChild.textContent = active ? "Plan B activé " : "Activer le plan B ";
        const selected = active ? alternativeRoute : route;
        showRoute(selected, active);
        dashboardMap.setRoute(selected);
    });
}

getDemoData("star/dashboard").then(showDashboard).catch(() => {
    starFeedback.textContent = "Calcul des itinéraires STAR momentanément indisponible.";
    fillDemoFields(planCard, { alertDescription: "Infos trafic du trajet indisponibles." });
});
