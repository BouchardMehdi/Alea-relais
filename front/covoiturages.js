function demoDate(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

const today = demoDate();
const tomorrow = demoDate(1);
const rides = [
    {
        departure: "Gare de Rennes", destination: "Campus Beaulieu", driver: "Thomas",
        category: "Conducteur Relais - Trajet direct", rating: "4,9 (42 avis)",
        date: today, time: "17:45", arrival: "18:00", countdown: "Dans 15 min",
        detour: "Détour max 5 min", carbon: "Économie : 85% CO₂", price: 0, seats: 3,
    },
    {
        departure: "République", destination: "Cesson-Sévigné", driver: "Amandine",
        category: "Conducteur Relais - Trajet direct", rating: "4,2 (30 avis)",
        date: today, time: "18:10", arrival: "18:25",
        detour: "Détour max 8 min", carbon: "Économie : 86% CO₂", price: 0.5, seats: 2,
    },
    {
        departure: "Villejean Université", destination: "Ker Lann (Bruz)", driver: "Marc",
        category: "Trajet quotidien - Cercles de confiance", rating: "4,4 (25 avis)",
        date: tomorrow, time: "08:15", arrival: "08:50",
        detour: "Détour max 2 min", carbon: "Économie : 96% CO₂", price: 1.5, seats: 1,
    },
];

const reservations = new Map();
const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const frenchDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const results = document.querySelector("#ride-results");
const history = document.querySelector("#ride-history");
const template = document.querySelector("#ride-template");
const feedback = document.querySelector("#ride-feedback");
const form = document.querySelector("#ride-form");
const departure = document.querySelector("#ride-departure");
const destination = document.querySelector("#ride-destination");
const date = document.querySelector("#ride-date");
const time = document.querySelector("#ride-time");
const findMode = document.querySelector("#find-mode");
const offerMode = document.querySelector("#offer-mode");
const submit = document.querySelector(".submit-ride");
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const dialog = document.querySelector("#ride-dialog");
const confirmReservation = document.querySelector("#confirm-reservation");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#primary-navigation");
let search = { departure: "", destination: "", date: "", seats: 1 };
let pendingRide;

function normalize(value) {
    return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[-’']/g, " ").trim().toLowerCase();
}

function showTab(selected) {
    for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    }
}

for (const tab of tabs) {
    tab.addEventListener("click", () => showTab(tab));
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
        showTab(next);
        next.focus();
    });
}

function formattedTime(value) {
    return value.replace(":", "h");
}

function formattedDate(value) {
    if (value === today) return "Aujourd’hui";
    if (value === tomorrow) return "Demain";
    return frenchDate.format(new Date(value + "T00:00:00Z"));
}

function renderRide(ride) {
    const card = template.content.firstElementChild.cloneNode(true);
    const leaving = formattedTime(ride.time);
    const arriving = ride.arrival ? formattedTime(ride.arrival) : "";
    const fields = {
        ...ride,
        leaving: "Départ : " + ride.departure + " (" + leaving + ")",
        arriving: arriving && "Arrivée : " + ride.destination + " (" + arriving + ")",
        schedule: formattedDate(ride.date) + " " + leaving,
        price: currency.format(ride.price),
    };
    for (const field of card.querySelectorAll("[data-field]")) {
        field.textContent = fields[field.dataset.field] ?? "";
    }
    card.querySelector(".ride-rating").hidden = !ride.rating;
    card.querySelector(".ride-verified").hidden = !ride.rating;
    card.querySelector(".ride-stops img").hidden = !ride.arrival;
    card.querySelector(".ride-carbon").hidden = !ride.carbon;

    const button = card.querySelector(".reserve-button");
    const reservedSeats = reservations.get(ride);
    if (reservedSeats || ride.offered) {
        button.disabled = true;
        button.textContent = ride.offered ? "Votre proposition" : reservedSeats + (reservedSeats === 1 ? " place réservée" : " places réservées");
    } else {
        button.textContent = search.seats === 1 ? "Réserver une place" : "Réserver " + search.seats + " places";
        button.addEventListener("click", () => {
            pendingRide = ride;
            showDialog("Réservation de démonstration", ride.departure + " → " + ride.destination
                + ". Cette réservation est simulée et ne contacte aucun conducteur.", true);
        });
    }
    return card;
}

function renderList(container, list, emptyMessage) {
    if (list.length) {
        container.replaceChildren(...list.map(renderRide));
        return;
    }
    const empty = document.createElement("p");
    empty.className = "card empty-card";
    empty.textContent = emptyMessage;
    container.replaceChildren(empty);
}

function renderRides() {
    const matches = rides.filter((ride) => normalize(ride.departure).includes(search.departure)
        && normalize(ride.destination).includes(search.destination)
        && (!search.date || ride.date === search.date)
        && ride.seats >= search.seats);
    renderList(results, matches, "Aucun trajet de démonstration ne correspond à cette recherche.");
    renderList(history, Array.from(reservations.keys()), "Aucune réservation dans cette démonstration.");
    return matches.length;
}

function setMode(proposing) {
    findMode.setAttribute("aria-pressed", String(!proposing));
    offerMode.setAttribute("aria-pressed", String(proposing));
    departure.required = proposing;
    destination.required = proposing;
    date.required = proposing;
    date.min = proposing ? today : "";
    time.disabled = !proposing;
    time.required = proposing;
    time.parentElement.hidden = !proposing;
    submit.textContent = proposing ? "Proposer le trajet" : "Rechercher";
}

findMode.addEventListener("click", () => setMode(false));
offerMode.addEventListener("click", () => setMode(true));
date.addEventListener("input", () => date.toggleAttribute("data-filled", Boolean(date.value)));
form.querySelector(".swap-button").addEventListener("click", () => {
    [departure.value, destination.value] = [destination.value, departure.value];
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    showTab(tabs[0]);
    const from = departure.value.trim();
    const to = destination.value.trim();
    const seats = Number(form.elements.seats.value);
    if (time.disabled) {
        search = { departure: normalize(from), destination: normalize(to), date: date.value, seats };
        const count = renderRides();
        feedback.textContent = count + (count === 1 ? " trajet trouvé." : " trajets trouvés.");
        return;
    }
    if (!from || !to) {
        feedback.textContent = "Renseignez le départ et la destination.";
        (from ? destination : departure).focus();
        return;
    }
    rides.unshift({
        departure: from, destination: to, date: date.value, time: time.value, seats,
        driver: "Votre annonce", category: "Proposition de démonstration", price: 0, offered: true,
    });
    form.reset();
    date.removeAttribute("data-filled");
    search = { departure: "", destination: "", date: "", seats: 1 };
    setMode(false);
    renderRides();
    feedback.textContent = "Trajet ajouté à cette démonstration.";
});

function showDialog(title, description, canConfirm = false) {
    dialog.querySelector("#ride-dialog-title").textContent = title;
    dialog.querySelector("#ride-dialog-description").textContent = description;
    confirmReservation.hidden = !canConfirm;
    dialog.returnValue = "";
    dialog.showModal();
}

dialog.addEventListener("close", () => {
    if (dialog.returnValue === "confirm" && pendingRide) {
        const oldButton = document.activeElement;
        reservations.set(pendingRide, search.seats);
        renderRides();
        feedback.textContent = "Réservation de démonstration ajoutée à l’historique.";
        if (!oldButton.isConnected) tabs[0].focus();
    }
    pendingRide = undefined;
});

for (const button of document.querySelectorAll("[data-details]")) {
    button.addEventListener("click", () => {
        showDialog(button.textContent, "Cette fonctionnalité sera disponible avec l’application.");
    });
}

menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
});

renderRides();
