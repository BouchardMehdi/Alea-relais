function createDemoTripMap(container, route) {
    const message = container.querySelector(".map-message");
    const L = window.L;
    const setLabel = (currentRoute) => container.setAttribute("aria-label", "Carte : " + currentRoute.name);
    setLabel(route);
    if (!L) {
        message.textContent = "Carte indisponible.";
        return { refresh() {}, remove() {}, setRoute: setLabel };
    }

    const map = L.map(container, { scrollWheelZoom: false, minZoom: 10, maxZoom: 19, zoomSnap: 0.5 });
    const layers = L.featureGroup().addTo(map);
    const legend = L.control({ position: "topright" });
    const list = L.DomUtil.create("ul", "map-route-legend");
    list.setAttribute("aria-label", "Étapes de l’itinéraire de démonstration");
    legend.onAdd = () => list;
    legend.addTo(map);
    map.attributionControl.addAttribution('<a href="https://data.explore.star.fr/">STAR</a> (ODbL)');

    function fitRoute() {
        if (container.clientWidth === 0 || !layers.getBounds().isValid()) return;

        map.fitBounds(layers.getBounds(), {
            paddingTopLeft: [28, 35], paddingBottomRight: [15, 20], maxZoom: 14, animate: false,
        });
    }

    function setRoute(currentRoute) {
        setLabel(currentRoute);
        layers.clearLayers();
        list.replaceChildren();

        for (const { points, dashArray } of currentRoute.segments) {
            L.polyline(points, { color: "white", weight: 7, opacity: 0.95, dashArray, interactive: false }).addTo(layers);
        }
        for (const { label, color, points, dashArray } of currentRoute.segments) {
            L.polyline(points, { color, weight: 4, opacity: 1, dashArray, className: "demo-route-line" })
                .bindTooltip(textTooltip(label))
                .addTo(layers);
            const item = L.DomUtil.create("li", "", list);
            const swatch = L.DomUtil.create("span", "", item);
            swatch.style.borderColor = color;
            if (dashArray) swatch.style.borderStyle = "dashed";
            item.append(label);
        }
        for (const { name, point, color, radius } of currentRoute.stops) {
            L.circleMarker(point, { radius, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 })
                .bindTooltip(textTooltip(name))
                .addTo(layers);
        }
        fitRoute();
    }

    function textTooltip(value) {
        const label = document.createElement("span");
        label.textContent = value;
        return label;
    }

    map.setView(route.stops[0].point, 12);
    map.on("resize", fitRoute);
    setRoute(route);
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

    return { setRoute, refresh: () => { map.invalidateSize(); fitRoute(); }, remove: () => map.remove() };
}
