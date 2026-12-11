function demoDate(offset = 0) {
    const parisDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
    const date = new Date(parisDate + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
}

const today = demoDate();
const tomorrow = demoDate(1);
const offeredRides = [];
let matchingRides = [];

const reservations = new Map();
const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const frenchDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const results = document.querySelector("#ride-results");
const pagination = document.querySelector("#ride-pagination");
const previousPage = pagination.querySelector('[data-page-step="-1"]');
const nextPage = pagination.querySelector('[data-page-step="1"]');
const pageStatus = pagination.querySelector('[role="status"]');
const resultsPerPage = 5;
let currentPage = 0;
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
    card.querySelector(".ride-verified").hidden = !ride.verified;
    card.querySelector(".ride-stops img").hidden = !ride.arrival;
    card.querySelector(".ride-carbon").hidden = !ride.carbon;

    const button = card.querySelector(".reserve-button");
    const reservedSeats = reservations.get(ride.id)?.seats;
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
    const matchingOffers = offeredRides.filter((ride) => normalize(ride.departure).includes(normalize(search.departure))
        && normalize(ride.destination).includes(normalize(search.destination))
        && (!search.date || ride.date === search.date)
        && ride.seats >= search.seats);
    const matches = [...matchingOffers, ...matchingRides];
    const pageCount = Math.ceil(matches.length / resultsPerPage);
    currentPage = Math.min(currentPage, Math.max(0, pageCount - 1));
    const start = currentPage * resultsPerPage;
    renderList(results, matches.slice(start, start + resultsPerPage), "Aucun trajet de démonstration ne correspond à cette recherche.");
    pagination.hidden = pageCount <= 1;
    previousPage.disabled = currentPage === 0;
    nextPage.disabled = currentPage >= pageCount - 1;
    pageStatus.textContent = pagination.hidden ? "" : `Page ${currentPage + 1} sur ${pageCount}`;
    renderList(history, Array.from(reservations.values(), ({ ride }) => ride), "Aucune réservation dans cette démonstration.");
    return matches.length;
}

for (const button of [previousPage, nextPage]) {
    button.addEventListener("click", () => {
        currentPage += Number(button.dataset.pageStep);
        renderRides();
        results.focus();
        results.scrollIntoView({ block: "start" });
    });
}

async function loadRides(reportCount = false) {
    submit.disabled = true;
    feedback.textContent = "Chargement des covoiturages…";
    try {
        matchingRides = await getDemoData("covoiturages", search);
        currentPage = 0;
        const count = renderRides();
        feedback.textContent = reportCount ? count + (count === 1 ? " trajet trouvé." : " trajets trouvés.") : "";
        return true;
    } catch {
        matchingRides = [];
        renderRides();
        feedback.textContent = "Les covoiturages de démonstration sont momentanément indisponibles.";
        return false;
    } finally {
        submit.disabled = false;
    }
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

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    showTab(tabs[0]);
    const from = departure.value.trim();
    const to = destination.value.trim();
    const seats = Number(form.elements.seats.value);
    if (time.disabled) {
        search = { departure: from, destination: to, date: date.value, seats };
        await loadRides(true);
        return;
    }
    if (!from || !to) {
        feedback.textContent = "Renseignez le départ et la destination.";
        (from ? destination : departure).focus();
        return;
    }
    offeredRides.unshift({
        departure: from, destination: to, date: date.value, time: time.value, seats,
        driver: "Votre annonce", category: "Proposition de démonstration", price: 0, offered: true,
    });
    form.reset();
    date.removeAttribute("data-filled");
    search = { departure: "", destination: "", date: "", seats: 1 };
    setMode(false);
    if (await loadRides()) feedback.textContent = "Trajet ajouté à cette démonstration.";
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
        reservations.set(pendingRide.id, { ride: pendingRide, seats: search.seats });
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

loadRides();
