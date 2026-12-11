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

initDemoTripMaps();
