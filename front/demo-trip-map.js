function createDemoTripMap(container, route) {
    const message = container.querySelector(".map-message");
    const L = window.L;
    const setLabel = (currentRoute) => container.setAttribute("aria-label", "Carte : " + currentRoute.name);
    setLabel(route);
    if (!L) {
        message.textContent = "Carte indisponible.";
        return { refresh() {}, remove() {}, setRoute: setLabel };
    }

    const map = L.map(container, { scrollWheelZoom: true, minZoom: 10, maxZoom: 19, zoomSnap: 0.5 });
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

    function refresh() {
        map.invalidateSize({ pan: false });
        fitRoute();
    }

    addTripMapControls(L, map, container, refresh);
    return { setRoute, refresh, remove: () => map.remove() };
}

function addTripMapControls(L, map, container, recenter) {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let expanded = false;

    const actions = L.control({ position: "topleft" });
    actions.onAdd = () => {
        const bar = L.DomUtil.create("div", "leaflet-bar map-view-controls");
        const addButton = (symbol, label) => {
            const button = L.DomUtil.create("button", "", bar);
            button.type = "button";
            setButton(button, symbol, label);
            return button;
        };
        const frame = addButton("⌖", "Voir le trajet entier");
        const fullscreen = addButton("⛶", "Afficher la carte en plein écran");
        L.DomEvent.disableClickPropagation(bar);
        L.DomEvent.disableScrollPropagation(bar);

        function syncFullscreen() {
            const active = document.fullscreenElement === container || container.classList.contains("map-expanded");
            if (expanded === active) return;
            expanded = active;
            setButton(fullscreen, active ? "×" : "⛶",
                active ? "Quitter le plein écran" : "Afficher la carte en plein écran");
            requestAnimationFrame(() => { if (!options.signal.aborted) recenter(); });
        }

        fullscreen.addEventListener("click", async () => {
            if (document.fullscreenElement === container) {
                await document.exitFullscreen();
                return;
            }
            if (container.classList.contains("map-expanded")) {
                container.classList.remove("map-expanded");
                syncFullscreen();
                return;
            }
            if (document.fullscreenEnabled && container.requestFullscreen) {
                try {
                    await container.requestFullscreen();
                    return;
                } catch {
                    if (options.signal.aborted) return;
                }
            }
            container.classList.add("map-expanded");
            syncFullscreen();
        }, options);

        frame.addEventListener("click", recenter, options);
        document.addEventListener("fullscreenchange", syncFullscreen, options);
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || !container.classList.contains("map-expanded")) return;
            event.preventDefault();
            event.stopPropagation();
            container.classList.remove("map-expanded");
            syncFullscreen();
            fullscreen.focus();
        }, { ...options, capture: true });
        return bar;
    };
    actions.addTo(map);
    map.once("unload", () => {
        listeners.abort();
        container.classList.remove("map-expanded");
    });

    function setButton(button, symbol, label) {
        button.textContent = symbol;
        button.title = label;
        button.setAttribute("aria-label", label);
    }
}
