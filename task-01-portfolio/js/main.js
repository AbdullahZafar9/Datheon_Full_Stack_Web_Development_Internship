const themeToggle = document.querySelector("#theme-toggle");
const navToggle = document.querySelector("#nav-toggle");
const nav = document.querySelector("#site-nav");
const navScrim = document.querySelector("#nav-scrim");
const dialog = document.querySelector("#project-dialog");
const form = document.querySelector("#contact-form");
const formNote = document.querySelector("#form-note");

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function syncThemeButton() {
  const dark = currentTheme() === "dark";
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.querySelector(".theme-label").textContent = dark ? "Dark" : "Light";
  themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}

themeToggle.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
  syncThemeButton();
});

syncThemeButton();

function setNav(open) {
  nav.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navScrim.hidden = !open;
}

function closeNav() {
  setNav(false);
}

navToggle.addEventListener("click", () => {
  setNav(!nav.classList.contains("is-open"));
});

navScrim.addEventListener("click", closeNav);

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeNav);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    closeNav();
  }
});

const sectionLinks = new Map(
  [...nav.querySelectorAll("a[href^='#']")].map((link) => [link.getAttribute("href").slice(1), link])
);

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach((link) => link.classList.remove("is-active"));
      const active = sectionLinks.get(entry.target.id);
      if (active) active.classList.add("is-active");
    });
  },
  { rootMargin: "-45% 0px -50% 0px", threshold: 0.01 }
);

document.querySelectorAll("main section[id]").forEach((section) => {
  sectionObserver.observe(section);
});

const dialogStatus = document.querySelector("#dialog-status");
const dialogTitle = document.querySelector("#dialog-title");
const dialogCopy = document.querySelector("#dialog-copy");
const dialogStack = document.querySelector("#dialog-stack");
const dialogAction = document.querySelector("#dialog-action");

document.querySelectorAll("[data-open-project]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".project");
    const more = card.querySelector(".project-more");
    const link = more.querySelector("a");
    const note = more.querySelector(".link-note");

    dialogStatus.textContent = card.querySelector(".status").textContent;
    dialogStatus.className = card.querySelector(".status").className;
    dialogTitle.textContent = card.querySelector("h3").textContent;
    dialogCopy.textContent = more.querySelector("p").textContent;
    dialogStack.textContent = more.querySelector(".stack").textContent;
    dialogAction.replaceChildren();

    if (link) {
      const anchor = document.createElement("a");
      anchor.href = link.getAttribute("href");
      anchor.textContent = link.textContent;
      if (anchor.href.startsWith("http")) {
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
      } else {
        anchor.addEventListener("click", () => dialog.close());
      }
      dialogAction.append(anchor);
    } else if (note) {
      const paragraph = document.createElement("p");
      paragraph.className = "link-note";
      paragraph.textContent = note.textContent;
      dialogAction.append(paragraph);
    }

    dialog.showModal();
  });
});

dialog.querySelector("[data-close-dialog]").addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name")).trim();
  const email = String(data.get("email")).trim();
  const message = String(data.get("message")).trim();
  const to = document.querySelector("#contact-email").textContent.trim();
  const body = `${message}\n\nFrom: ${name}\n${email}`;
  const href = `mailto:${to}?subject=${encodeURIComponent(`Portfolio note from ${name}`)}&body=${encodeURIComponent(body)}`;

  formNote.textContent = "Opening your email app with this message.";
  window.location.href = href;
});

document.querySelector("#year").textContent = String(new Date().getFullYear());
