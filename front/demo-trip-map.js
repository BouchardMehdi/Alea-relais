// Tracés simplifiés à partir des données ouvertes STAR et Rennes Métropole (ODbL).
// https://data.rennesmetropole.fr/explore/dataset/metro-du-reseau-star-traces-de-laxe-des-lignes/
// https://data.rennesmetropole.fr/explore/dataset/parcours-des-lignes-de-bus-du-reseau-star/
function initDemoTripMaps() {
    const L = window.L;
    const maps = [];
    const gare = [48.10421, -1.67209];
    const saintGermain = [48.11062, -1.67627];
    const musee = [48.10985, -1.67314];
    const beaulieu = [48.1191, -1.63509];
    const legs = [
        {
            label: "Métro B",
            color: "#0e6456",
            points: [gare, [48.10448, -1.67059], [48.10509, -1.66957],
                [48.10599, -1.66913], [48.10694, -1.6694], [48.10791, -1.67048], saintGermain],
        },
        {
            label: "À pied",
            color: "#494d51",
            dashArray: "3 5",
            points: [saintGermain, [48.11029, -1.67624], [48.10984, -1.67596], musee],
        },
        {
            label: "Bus C4",
            color: "#772682",
            points: [musee, [48.11005, -1.67024], [48.11002, -1.65759], [48.11021, -1.65302],
                [48.11271, -1.64161], [48.11399, -1.64076], [48.11408, -1.63422],
                [48.11391, -1.63371], [48.1141, -1.63354], [48.11436, -1.63383],
                [48.11565, -1.6332], [48.11921, -1.63523], beaulieu],
        },
    ];
    const stops = [
        { name: "Départ · Gare de Rennes", point: gare, color: legs[0].color, radius: 5 },
        { name: "Métro B · Saint-Germain", point: saintGermain, color: legs[0].color, radius: 3 },
        { name: "Bus C4 · Musée Beaux Arts", point: musee, color: legs[2].color, radius: 3 },
        { name: "Arrivée · Campus Beaulieu (arrêt Beaulieu INSA)", point: beaulieu, color: legs[2].color, radius: 5 },
    ];

    for (const container of document.querySelectorAll(".trip-map")) {
        const message = container.querySelector(".map-message");
        if (!L) {
            message.textContent = "Carte indisponible.";
            continue;
        }

        const map = L.map(container, { scrollWheelZoom: false, minZoom: 10, maxZoom: 19, zoomSnap: 0.5 });
        maps.push(map);

        for (const { points, dashArray } of legs) {
            L.polyline(points, { color: "white", weight: 7, opacity: 0.95, dashArray, interactive: false }).addTo(map);
        }
        const lines = legs.map(({ label, color, points, dashArray }) => (
            L.polyline(points, { color, weight: 4, opacity: 1, dashArray, className: "demo-route-line" })
                .bindTooltip(label)
                .addTo(map)
        ));
        for (const { name, point, color, radius } of stops) {
            L.circleMarker(point, { radius, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 })
                .bindTooltip(name)
                .addTo(map);
        }
        const bounds = L.featureGroup(lines).getBounds();
        const fitRoute = () => {
            if (container.clientWidth === 0) return;
            map.fitBounds(bounds, { paddingTopLeft: [28, 35], paddingBottomRight: [15, 20], maxZoom: 14, animate: false });
        };
        map.on("resize", fitRoute);
        fitRoute();

        const legend = L.control({ position: "topright" });
        legend.onAdd = () => {
            const list = L.DomUtil.create("ul", "map-route-legend");
            list.setAttribute("aria-label", "Étapes de l’itinéraire de démonstration");
            for (const { label, color, dashArray } of legs) {
                const item = L.DomUtil.create("li", "", list);
                const swatch = L.DomUtil.create("span", "", item);
                swatch.style.borderColor = color;
                if (dashArray) swatch.style.borderStyle = "dashed";
                item.append(label);
            }
            return list;
        };
        legend.addTo(map);
        map.attributionControl.addAttribution('<a href="https://data.explore.star.fr/">STAR</a> (ODbL)');

        const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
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
    return maps;
}
