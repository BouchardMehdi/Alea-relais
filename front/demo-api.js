async function getDemoData(path, filters = {}, signal) {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
    const response = await fetch("/api/" + path + (query.size ? "?" + query : ""), { signal });
    if (response.status === 400) {
        const { message } = await response.json();
        if (typeof message === "string") throw new Error(message, { cause: 400 });
    }
    if (!response.ok) throw new Error("Les données sont momentanément indisponibles.");
    return response.json();
}

function fillDemoFields(container, values) {
    for (const element of container.querySelectorAll("[data-demo]")) {
        const value = values[element.dataset.demo];
        if (value !== undefined) element.textContent = value;
    }
}

function trafficSummary(alert, available, route) {
    if (alert) return [alert.line ? "Ligne " + alert.line : "", alert.description || alert.title].filter(Boolean).join(" · ");
    if (!available) return "Infos trafic STAR momentanément indisponibles.";
    return route ? "Aucune alerte STAR publiée sur cet itinéraire." : "Aucun itinéraire à vérifier.";
}
