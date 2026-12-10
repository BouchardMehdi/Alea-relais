// Interactions de la page Trajets
document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#trip-search-form");
    const departure = document.querySelector("#departure");
    const destination = document.querySelector("#destination");
    const date = document.querySelector("#travel-date");
    const feedback = document.querySelector("#trip-feedback");
    const routeSummary = document.querySelector("#route-summary");
    const swapButton = document.querySelector("#swap-locations");

    // Date du jour par défaut
    if (date && !date.value) {
        const today = new Date();
        const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
            .toISOString().slice(0, 10);
        date.min = localDate;
        date.value = localDate;
    }

    // Carte de démonstration centrée sur la Bretagne
    let map;
    if (document.querySelector("#trip-map") && window.L) {
        map = L.map("trip-map").setView([48.25, -1.85], 8);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(map);
    }

    // Inverser le départ et la destination
    swapButton?.addEventListener("click", () => {
        const previousDeparture = departure.value;
        departure.value = destination.value;
        destination.value = previousDeparture;
    });

    // Recherche de trajet (simulation)
    form?.addEventListener("submit", (event) => {
        event.preventDefault();

        const from = departure.value.trim();
        const to = destination.value.trim();

        if (!from || !to) {
            feedback.textContent = "Veuillez renseigner un départ et une destination.";
            return;
        }

        routeSummary.textContent = `${from} → ${to}`;
        feedback.textContent = `Recherche préparée : ${from} vers ${to}. Les résultats de transport seront connectés ultérieurement.`;

        // Pour le moment, la carte reste une carte de démonstration :
        // aucune géolocalisation ni calcul réel d'itinéraire n'est effectué.
        if (map) {
            map.setView([48.25, -1.85], 8);
            setTimeout(() => map.invalidateSize(), 100);
        }
    });

    // Année dynamique dans le footer
    const year = document.querySelector("#current-year");
    if (year) year.textContent = new Date().getFullYear();

    // Menu mobile : même comportement que sur la page d'accueil
    const menuToggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector("#primary-navigation");

    menuToggle?.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        nav?.classList.toggle("is-open", !isOpen);
    });
});
