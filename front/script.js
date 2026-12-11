const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

function setMenuOpen(open) {
    navigation.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
}

menuToggle.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
});

for (const link of navigation.querySelectorAll("a")) {
    link.addEventListener("click", () => setMenuOpen(false));
}

const planButton = document.querySelector("#home-plan-button");

planButton.addEventListener("click", () => {
    const active = planButton.getAttribute("aria-pressed") !== "true";
    planButton.setAttribute("aria-pressed", String(active));
    planButton.querySelector("span").textContent = active ? "Plan B activé" : "Activer le plan B";
});

const dialog = document.querySelector("#home-dialog");
const details = {
    connexion: ["Connexion", "La connexion au compte sera disponible avec l’application."],
    compte: ["Créer un compte", "La création de compte sera disponible avec l’application."],
    notifications: ["Notifications", "Les alertes de départ sont présentées dans cette démonstration. Aucune notification réelle n’est envoyée."],
};

for (const button of document.querySelectorAll("[data-details]")) {
    button.addEventListener("click", () => {
        const [title, description] = details[button.dataset.details];
        dialog.querySelector("#home-dialog-title").textContent = title;
        dialog.querySelector("#home-dialog-description").textContent = description;
        dialog.showModal();
    });
}

const mapContainer = document.querySelector(".home-map");
const mapMessage = mapContainer.querySelector(".map-message");

if (window.L) {
    const map = L.map(mapContainer, { scrollWheelZoom: false, minZoom: 10, maxZoom: 19 });
    const stops = [
        { name: "Gare de Rennes", coordinates: [48.1035, -1.6724] },
        { name: "Campus de Beaulieu", coordinates: [48.1175, -1.6382] },
    ];
    const markers = stops.map(({ name, coordinates }) => L.circleMarker(coordinates, {
        radius: 5, color: "#fff", weight: 2, fillColor: "#0e4d45", fillOpacity: 1,
    }).bindTooltip(name));
    const markerGroup = L.featureGroup(markers).addTo(map);
    map.fitBounds(markerGroup.getBounds(), { padding: [20, 16], maxZoom: 14 });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).on("tileload", () => {
        mapContainer.classList.remove("map-unavailable");
        mapMessage.hidden = true;
    }).on("load", () => {
        if (mapContainer.querySelector(".leaflet-tile-loaded")) return;
        mapContainer.classList.add("map-unavailable");
        mapMessage.textContent = "Fond de carte indisponible.";
        mapMessage.hidden = false;
    }).addTo(map);
} else {
    mapMessage.textContent = "Carte indisponible.";
}
