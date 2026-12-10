const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const journeyForm = document.querySelector("#journey-form");
const journeyInput = document.querySelector("#journey");
const feedback = document.querySelector("#form-feedback");
const toast = document.querySelector("#toast");

document.querySelector("#current-year").textContent = new Date().getFullYear();

menuToggle?.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navigation.classList.remove("is-open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

journeyForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const journey = journeyInput.value.trim();

  if (!journey) {
    feedback.textContent = "Veuillez renseigner un trajet pour continuer.";
    journeyInput.focus();
    return;
  }

  feedback.textContent = `Recherche de solutions pour « ${journey} »…`;
  showToast("Démo : la recherche de trajets sera connectée aux données du projet prochainement.");
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 4200);
}
