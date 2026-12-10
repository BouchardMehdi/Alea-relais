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
const addedTrips = document.querySelector("#added-trips");
const frenchDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

date.addEventListener("input", () => {
    date.toggleAttribute("data-filled", Boolean(date.value));
});

document.querySelector(".swap-button").addEventListener("click", () => {
    [departure.value, destination.value] = [destination.value, departure.value];
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    selectTab(tabs[0]);
    const from = departure.value.trim();
    const to = destination.value.trim();
    if (!from || !to) {
        tripFeedback.textContent = "Renseignez le départ et la destination.";
        (from ? destination : departure).focus();
        return;
    }

    const trip = document.createElement("article");
    trip.className = "card added-trip";
    const title = document.createElement("h3");
    title.textContent = from + " → " + to;
    trip.append(title);
    if (date.valueAsDate) {
        const time = document.createElement("time");
        time.dateTime = date.value;
        time.textContent = frenchDate.format(date.valueAsDate);
        trip.append(time);
    }
    addedTrips.append(trip);
    form.reset();
    date.removeAttribute("data-filled");
    tripFeedback.textContent = "Trajet ajouté à cette démonstration.";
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
        requestAnimationFrame(() => maps.forEach((map) => map.invalidateSize()));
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
    trajet: ["Domicile → Travail", "Trajet de démonstration entre la Gare de Rennes et le campus de Beaulieu. Prochain départ à 17h42 par le métro B et le bus C4."],
    plan: ["Itinéraire alternatif", "Depuis la Gare de Rennes, prenez le métro B en direction de Cesson–Viasilva. Continuez en Vélo STAR jusqu’au campus de Beaulieu. Durée de démonstration : 18 min."],
    notifications: ["Notifications", "Les alertes de départ sont présentées dans cette démonstration. Aucune notification réelle n’est envoyée."],
    connexion: ["Connexion", "La connexion au compte sera disponible avec l’application."],
    compte: ["Créer un compte", "La création de compte sera disponible avec l’application."],
};
const dialog = document.querySelector("#details-dialog");

for (const button of document.querySelectorAll("[data-details]")) {
    button.addEventListener("click", () => {
        const [title, description] = examples[button.dataset.details];
        dialog.querySelector("#details-title").textContent = title;
        dialog.querySelector("#details-description").textContent = description;
        dialog.showModal();
    });
}

const activatePlan = document.querySelector("#activate-plan");
activatePlan.addEventListener("click", () => {
    const active = activatePlan.getAttribute("aria-pressed") !== "true";
    activatePlan.setAttribute("aria-pressed", String(active));
    activatePlan.firstChild.textContent = active ? "Plan B activé " : "Activer le plan B ";
});

const stops = [
    { name: "Gare de Rennes", coordinates: [48.1035, -1.6724] },
    { name: "Campus de Beaulieu", coordinates: [48.1175, -1.6382] },
];

for (const container of document.querySelectorAll(".trip-map")) {
    const message = container.querySelector(".map-message");
    const leaflet = window.L;
    if (!leaflet) {
        message.textContent = "Carte indisponible.";
        continue;
    }

    const map = leaflet.map(container, {
        scrollWheelZoom: false,
        minZoom: 10,
        maxZoom: 19,
    });
    maps.push(map);

    const markers = stops.map(({ name, coordinates }) => leaflet.circleMarker(coordinates, {
        radius: 5,
        color: "#fff",
        weight: 2,
        fillColor: "#0e4d45",
        fillOpacity: 1,
    }).bindTooltip(name));
    const markerGroup = leaflet.featureGroup(markers).addTo(map);
    map.fitBounds(markerGroup.getBounds(), { padding: [28, 22], maxZoom: 14 });

    const tiles = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    });
    tiles.on("tileload", () => {
        container.classList.remove("map-unavailable");
        message.hidden = true;
    });
    tiles.on("load", () => {
        if (container.querySelector(".leaflet-tile-loaded")) return;
        container.classList.add("map-unavailable");
        message.textContent = "Fond de carte indisponible.";
        message.hidden = false;
    });
    tiles.addTo(map);
}
