{
    const toggle = document.querySelector(".menu-toggle");
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    const header = toggle.closest(".site-header");
    const mobile = window.matchMedia("(max-width: 600px)");
    const collapsible = window.matchMedia("(max-width: 1080px)");

    function setMenuOpen(open) {
        panel.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", () => {
        setMenuOpen(!panel.classList.contains("is-open"));
    });

    panel.querySelector(".nav-links").addEventListener("click", (event) => {
        if (event.target.closest("a")) setMenuOpen(false);
    });

    panel.querySelector(".nav-actions").addEventListener("click", (event) => {
        if (panel.classList.contains("is-open") && event.target.closest("button")) {
            if (mobile.matches) toggle.focus();
            setMenuOpen(false);
        }
    }, { capture: true });

    document.addEventListener("click", (event) => {
        if (!header.contains(event.target) && panel.classList.contains("is-open")) {
            if (panel.contains(document.activeElement)) toggle.focus();
            setMenuOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !event.defaultPrevented && panel.classList.contains("is-open")) {
            event.preventDefault();
            setMenuOpen(false);
            toggle.focus();
        }
    });

    collapsible.addEventListener("change", () => setMenuOpen(false));
}
