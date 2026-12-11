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

const dashboard = document.querySelector(".home-dashboard");
const mapContainer = dashboard.querySelector(".home-map");
const mapMessage = mapContainer.querySelector(".map-message");
const planButton = document.querySelector("#home-plan-button");

function showDashboard({ nextTrip, alert, route, alternativeRoute }) {
    function showRoute(active) {
        const selected = active ? alternativeRoute : route;
        fillDemoFields(dashboard, {
            departure: selected.departure,
            destination: selected.destination,
            countdown: active ? selected.durationMinutes + " min" : nextTrip.minutesUntilDeparture + " min",
            timeLabel: active ? "Durée du plan B" : "Prévu dans",
            time: "(" + (active ? alert.arrivalTime : nextTrip.departureTime) + ")",
            status: active ? "Plan B" : nextTrip.status,
            carbon: active ? alert.carbon : nextTrip.carbon,
            alertTitle: alert.title,
            planSummary: alert.planService + " (" + alternativeRoute.durationMinutes + " min)",
        });
    }

    showRoute(false);
    const map = createDemoTripMap(mapContainer, route);
    planButton.disabled = false;
    planButton.addEventListener("click", () => {
        const active = planButton.getAttribute("aria-pressed") !== "true";
        planButton.setAttribute("aria-pressed", String(active));
        planButton.querySelector("span").textContent = active ? "Plan B activé" : "Activer le plan B";
        showRoute(active);
        map.setRoute(active ? alternativeRoute : route);
    });
}

getDemoData("demo").then(showDashboard).catch(() => {
    mapMessage.textContent = "Données de démonstration indisponibles.";
});
