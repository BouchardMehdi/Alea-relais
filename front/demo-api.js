async function getDemoData(path, filters = {}) {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
    const response = await fetch("/api/" + path + (query.size ? "?" + query : ""));
    if (!response.ok) throw new Error("Les données de démonstration sont indisponibles.");
    return response.json();
}

function fillDemoFields(container, values) {
    for (const element of container.querySelectorAll("[data-demo]")) {
        const value = values[element.dataset.demo];
        if (value !== undefined) element.textContent = value;
    }
}
