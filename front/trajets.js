const form = document.querySelector("#trajet-form");
const departure = document.querySelector("#depart");
const destination = document.querySelector("#arrivee");
const date = document.querySelector("#date-trajet");
const selectedPlaces = new Map();
const tripFeedback = document.querySelector("#trip-feedback");
const frenchDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

date.addEventListener("input", () => {
    date.toggleAttribute("data-filled", Boolean(date.value));
});

document.querySelector(".swap-button").addEventListener("click", () => {
    [departure.value, destination.value] = [destination.value, departure.value];
    const from = selectedPlaces.get(departure);
    selectedPlaces.set(departure, selectedPlaces.get(destination));
    selectedPlaces.set(destination, from);
});

const searchResults = document.querySelector("#trip-search-results");
const tripTemplate = document.querySelector("#trip-result-template");
const searchMaps = [];
const pagination = document.querySelector("#trip-pagination");
const previousPage = pagination.querySelector('[data-page-step="-1"]');
const nextPage = pagination.querySelector('[data-page-step="1"]');
const pageStatus = pagination.querySelector('[role="status"]');
const resultsPerPage = 5;
let foundRoutes = [];
let currentPage = 0;
let hasSearched = false;
let searchIsToday = false;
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

function renderSearchPage() {
    for (const map of searchMaps.splice(0)) map.remove();
    searchResults.replaceChildren();
    searchResults.hidden = foundRoutes.length === 0;
    const pageCount = Math.ceil(foundRoutes.length / resultsPerPage);
    pagination.hidden = pageCount <= 1;
    previousPage.disabled = currentPage === 0;
    nextPage.disabled = currentPage >= pageCount - 1;
    pageStatus.textContent = pagination.hidden ? "" : `Page ${currentPage + 1} sur ${pageCount}`;

    const start = currentPage * resultsPerPage;
    for (const route of foundRoutes.slice(start, start + resultsPerPage)) {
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
}

for (const button of [previousPage, nextPage]) {
    button.addEventListener("click", () => {
        currentPage += Number(button.dataset.pageStep);
        renderSearchPage();
        searchResults.focus();
        searchResults.scrollIntoView({ block: "start" });
    });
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
    foundRoutes = [];
    currentPage = 0;
    hasSearched = true;
    renderSearchPage();
    updateExampleVisibility();
    passages.hidden = true;

    const requestedDate = date.value;
    const showUpcoming = !requestedDate || requestedDate === todayInRennes.format(new Date());
    searchIsToday = showUpcoming;
    try {
        const routes = await getDemoData("trajets", {
            departure: from, destination: to, date: requestedDate,
            departurePoint: placeCoordinates(departure), destinationPoint: placeCoordinates(destination),
        });
        foundRoutes = routes;
        renderSearchPage();
        updateExampleVisibility();
        tripFeedback.textContent = routes.length
            ? routes.length + (routes.length === 1 ? " itinéraire trouvé." : " itinéraires trouvés.")
            : "Aucun itinéraire STAR trouvé pour ces arrêts et cette date.";
        if (showUpcoming && routes[0]?.departureStop) {
            await showPassages(routes[0].departureStop);
        }
    } catch (error) {
        tripFeedback.textContent = error.message;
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

const normalizeStop = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stopNames = getDemoData("star/arrets")
    .then((names) => names.map((name) => ({ name, key: normalizeStop(name), type: "Arrêt STAR" })))
    .catch(() => []);

function placeCoordinates(input) {
    const place = selectedPlaces.get(input);
    return place?.name === input.value.trim() && place.lon !== undefined ? [place.lon, place.lat].join(",") : "";
}

function setupPlaceSuggestions(input) {
    const list = document.getElementById(input.getAttribute("aria-controls"));
    let stops = [];
    let suggestions = [];
    let active = -1;
    let timer;
    let lookup;

    function setVisibility(open) {
        list.hidden = !open;
        input.setAttribute("aria-expanded", String(open));
        if (!open) input.removeAttribute("aria-activedescendant");
    }

    function render(places) {
        suggestions = places;
        const options = places.map(({ name, type }, index) => {
            const option = document.createElement("li");
            option.id = list.id + "-" + index;
            option.dataset.index = index;
            option.setAttribute("role", "option");
            option.setAttribute("aria-selected", "false");
            const label = document.createElement("span");
            label.textContent = name;
            const category = document.createElement("small");
            category.textContent = type;
            option.append(label, " ", category);
            return option;
        });
        active = -1;
        input.removeAttribute("aria-activedescendant");
        list.replaceChildren(...options);
        list.scrollTop = 0;
        setVisibility(options.length > 0);
    }

    function close() {
        clearTimeout(timer);
        lookup?.abort();
        setVisibility(false);
    }

    function suggest() {
        close();
        const value = input.value.trim();
        const query = normalizeStop(value);
        if (query.length < 2) {
            render([]);
            return;
        }
        const starts = stops.filter(({ key }) => key.startsWith(query));
        const contains = stops.filter(({ key }) => !key.startsWith(query) && key.includes(query));
        const local = starts.concat(contains).slice(0, 5);
        render(local);
        if (query.length < 3) return;

        const request = new AbortController();
        lookup = request;
        timer = setTimeout(async () => {
            try {
                const places = await getDemoData("trajets/lieux", { q: value }, request.signal);
                if (request.signal.aborted || document.activeElement !== input || active >= 0) return;
                const geographic = places.filter(({ name }) => !local.some((stop) => normalizeStop(stop.name) === normalizeStop(name)));
                if (geographic.length) render([
                    ...local.slice(0, 2), ...geographic.slice(0, 3), ...local.slice(2), ...geographic.slice(3),
                ].slice(0, 5));
            } catch {
                // STAR stops remain available when the geocoder fails.
            }
        }, 300);
    }

    function select(option) {
        const place = suggestions[Number(option.dataset.index)];
        input.value = place.name;
        selectedPlaces.set(input, place);
        close();
    }

    input.addEventListener("input", () => {
        selectedPlaces.delete(input);
        suggest();
    });
    input.addEventListener("focus", suggest);
    input.addEventListener("blur", close);
    form.addEventListener("submit", close);
    input.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        const { key } = event;
        if (key === "ArrowDown" || key === "ArrowUp") {
            if (list.hidden) suggest();
            if (list.hidden) return;
            event.preventDefault();
            list.children[active]?.setAttribute("aria-selected", "false");
            const last = list.childElementCount - 1;
            active = key === "ArrowDown" ? Math.min(last, active + 1) : (active < 0 ? last : Math.max(0, active - 1));
            const option = list.children[active];
            option.setAttribute("aria-selected", "true");
            input.setAttribute("aria-activedescendant", option.id);
            option.scrollIntoView({ block: "nearest" });
        } else if (key === "Enter" && !list.hidden && active >= 0) {
            event.preventDefault();
            select(list.children[active]);
        } else if (key === "Escape" && !list.hidden) {
            event.preventDefault();
            close();
        }
    });

    // Keep focus on the combobox so clicking an option can select it before blur.
    list.addEventListener("mousedown", (event) => event.preventDefault());
    list.addEventListener("click", (event) => {
        const option = event.target.closest('[role="option"]');
        if (option) select(option);
    });
    stopNames.then((names) => {
        stops = names;
        if (document.activeElement === input) suggest();
    });
}

setupPlaceSuggestions(departure);
setupPlaceSuggestions(destination);

const starFeedback = document.querySelector("#star-feedback");
const scheduledTrip = document.querySelector("[data-scheduled-trip]");
const planCard = document.querySelector("#plan-b");

function updateExampleVisibility() {
    const example = dashboard?.route;
    const result = foundRoutes[0];
    const matchesSearch = searchIsToday && example && result
        && normalizeStop(result.departure) === normalizeStop(example.departure)
        && normalizeStop(result.destination) === normalizeStop(example.destination);
    const showExample = !hasSearched || matchesSearch;
    scheduledTrip.hidden = !example || !showExample;
    planCard.hidden = !showExample;
    starFeedback.hidden = hasSearched || Boolean(example);
    if (!scheduledTrip.hidden) dashboardMap?.refresh();
}

function showDashboard(data) {
    dashboard = data;
    const { route, alternativeRoute, alert, alertsAvailable } = data;
    updateExampleVisibility();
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
