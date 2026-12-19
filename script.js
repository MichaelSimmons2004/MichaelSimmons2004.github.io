// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Centralized polite live region for screen-reader status announcements
const liveStatus = document.getElementById("live-status");

function announce(message) {
  if (!liveStatus) return;
  liveStatus.textContent = "";
  window.setTimeout(() => {
    liveStatus.textContent = message;
  }, 40);
}

// Mobile nav toggle
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.getElementById("nav-links");

function setNav(open, returnFocus = false) {
  navToggle.setAttribute("aria-expanded", String(open));
  navLinks.classList.toggle("open", open);
  if (!open && returnFocus) navToggle.focus();
}

navToggle.addEventListener("click", () => {
  setNav(navToggle.getAttribute("aria-expanded") !== "true");
});

navLinks.addEventListener("click", (e) => {
  if (e.target.closest("a")) setNav(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    const focusInsideNav = navLinks.contains(document.activeElement);
    setNav(false, focusInsideNav);
  }
});

// Project filters: show only projects whose data-cat includes the chosen category
const chips = document.querySelectorAll(".chip");
const projects = document.querySelectorAll(".project[data-cat]");
const filterCount = document.getElementById("filter-count");

function updateFilterCount(visibleCount, totalCount, label) {
  const message =
    label === "All"
      ? `Showing all ${totalCount} projects`
      : `Showing ${visibleCount} of ${totalCount} projects (${label})`;
  if (filterCount) filterCount.textContent = message;
  announce(message);
}

if (filterCount) {
  filterCount.textContent = `Showing all ${projects.length} projects`;
}

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const filter = chip.dataset.filter;
    let visibleCount = 0;
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    projects.forEach((p) => {
      const cats = p.dataset.cat.trim().split(/\s+/);
      const hidden = filter !== "all" && !cats.includes(filter);
      p.hidden = hidden;
      if (!hidden) visibleCount += 1;
      // Filtered-in cards should appear right away, not wait for the scroll fade
      p.classList.add("visible");
    });
    updateFilterCount(visibleCount, projects.length, chip.textContent.trim());
  });
});

// Copy email to clipboard
const copyBtn = document.querySelector(".copy-email");
let copyResetTimer;

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = "Copied";
    announce("Email address copied to clipboard.");
  } catch (e) {
    copyBtn.textContent = "Press Ctrl+C";
    announce("Automatic copy unavailable. Email address selected; press Ctrl+C to copy.");
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(".email"));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  window.clearTimeout(copyResetTimer);
  copyResetTimer = window.setTimeout(() => (copyBtn.textContent = "Copy"), 2000);
});

// Fade content in as it scrolls into view
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion && "IntersectionObserver" in window) {
  const targets = document.querySelectorAll(".job, .project, .skills > div, .degree, .certs, .contact");
  targets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
  );
  targets.forEach((el) => observer.observe(el));
}
