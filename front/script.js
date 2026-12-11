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

function showDashboard({ alert, alertsAvailable, route, alternativeRoute }) {
    fillDemoFields(dashboard, {
        alertTitle: alert?.title ?? "Infos trafic STAR",
        alertDescription: trafficSummary(alert, alertsAvailable, route),
        planSummary: alternativeRoute ? "Autre itinéraire : " + alternativeRoute.service + " (" + alternativeRoute.durationMinutes + " min)" : "",
    });
    if (!route) {
        mapMessage.textContent = "Aucun itinéraire trouvé pour le prochain départ.";
        return;
    }

    function showRoute(selected, active) {
        fillDemoFields(dashboard, {
            departure: selected.departure,
            destination: selected.destination,
            countdown: active ? selected.durationMinutes + " min" : (selected.firstTransitTime ?? selected.departureTime),
            timeLabel: active ? "Durée du plan B" : (selected.firstTransitTime ? "Passage à l’arrêt" : "Départ"),
            time: active ? "Arrivée à " + selected.arrivalTime : "",
            status: selected.status + " · " + selected.service,
        });
    }

    showRoute(route, false);
    const map = createDemoTripMap(mapContainer, route);
    if (!alternativeRoute) return;

    planButton.disabled = false;
    planButton.addEventListener("click", () => {
        const active = planButton.getAttribute("aria-pressed") !== "true";
        planButton.setAttribute("aria-pressed", String(active));
        planButton.querySelector("span").textContent = active ? "Plan B activé" : "Activer le plan B";
        const selected = active ? alternativeRoute : route;
        showRoute(selected, active);
        map.setRoute(selected);
    });
}

getDemoData("star/dashboard").then(showDashboard).catch(() => {
    mapMessage.textContent = "Calcul des itinéraires STAR momentanément indisponible.";
    fillDemoFields(dashboard, { alertDescription: "Infos trafic du trajet indisponibles." });
});
