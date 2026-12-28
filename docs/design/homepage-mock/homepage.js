/* ShipTarget homepage design comp — interaction preview only.
   Real readiness results come from the ShipTarget engine; the four sample
   features below use real numbers from the 28 Dec 2026 snapshot. */

const TARGETS = {
  "baseline widely available": {
    label: "baseline widely available",
    coverage: 88.78,
    versions: 146,
  },
  "baseline newly available": { label: "baseline newly available", coverage: 45.7, versions: 7 },
};

const READY_LEAD = (feature, target) =>
  `Every browser in ${target} supports ${feature}. You're clear to ship — or add a native-coverage goal for a higher bar.`;

const FEATURES = {
  popover: {
    name: "Popover",
    native: 93.43,
    results: {
      "baseline widely available": {
        status: "lifejacket",
        badge: "Needs a lifejacket",
        sub: "Use a fallback for now.",
        lead: "Almost ready — one older iOS Safari range is still catching up. A fallback keeps everyone covered until it does.",
        blockers: [
          { browser: "iOS Safari", versions: "17.5–18.2", share: "0.42%", fix: "iOS Safari 18.3" },
        ],
      },
      "baseline newly available": {
        status: "ready",
        badge: "Ship it!",
        sub: "You're clear to ship.",
        lead: READY_LEAD("Popover", "baseline newly available"),
        blockers: [],
      },
    },
  },
  subgrid: {
    name: "Subgrid",
    native: 94.74,
    results: {
      "baseline widely available": {
        status: "ready",
        badge: "Ship it!",
        sub: "You're clear to ship.",
        lead: READY_LEAD("Subgrid", "baseline widely available"),
        blockers: [],
      },
      "baseline newly available": {
        status: "ready",
        badge: "Ship it!",
        sub: "You're clear to ship.",
        lead: READY_LEAD("Subgrid", "baseline newly available"),
        blockers: [],
      },
    },
  },
  "view transitions": {
    name: "View transitions",
    native: 93.33,
    results: {
      "baseline widely available": {
        status: "lifejacket",
        badge: "Needs a lifejacket",
        sub: "Use a fallback for now.",
        lead: "Nearly there — three browser ranges need a nudge. Progressive enhancement keeps the page working while they catch up.",
        blockers: [
          { browser: "Firefox", versions: "127–143", share: "0.03%", fix: "Firefox 144" },
          { browser: "iOS Safari", versions: "17.5–17.7", share: "0.17%", fix: "iOS Safari 18" },
          { browser: "Safari", versions: "17.5–17.6", share: "0.31%", fix: "Safari 18" },
        ],
      },
      "baseline newly available": {
        status: "ready",
        badge: "Ship it!",
        sub: "You're clear to ship.",
        lead: READY_LEAD("View transitions", "baseline newly available"),
        blockers: [],
      },
    },
  },
  "anchor positioning": {
    name: "Anchor positioning",
    native: 64.56,
    results: {
      "baseline widely available": {
        status: "lifejacket",
        badge: "Needs a lifejacket",
        sub: "Use a fallback for now.",
        lead: "Not yet for this target: five browser families are still catching up. Pick a newer target, or ship with a fallback while they do.",
        blockers: [
          { browser: "Chrome", versions: "125–156", share: "12.13%", fix: "Chrome 157" },
          { browser: "iOS Safari", versions: "17.5–26.7", share: "7.85%", fix: "iOS Safari 27" },
          { browser: "Firefox", versions: "127–161", share: "1.56%", fix: "Firefox 162" },
          { browser: "Safari", versions: "17.5–26.6", share: "1.53%", fix: "Safari 27" },
          { browser: "Edge", versions: "125–156", share: "1.41%", fix: "Edge 157" },
        ],
      },
      "baseline newly available": {
        status: "ready",
        badge: "Ship it!",
        sub: "You're clear to ship.",
        lead: READY_LEAD("Anchor positioning", "baseline newly available"),
        blockers: [],
      },
    },
  },
};

const SAMPLES = {
  "popover-widely": { feature: "Popover", target: "baseline widely available" },
  "subgrid-widely": { feature: "Subgrid", target: "baseline widely available" },
  "view-transitions-widely": { feature: "View transitions", target: "baseline widely available" },
  "anchor-positioning-widely": {
    feature: "Anchor positioning",
    target: "baseline widely available",
  },
};

const normalize = (value) => value.trim().toLowerCase().replace(/\s+/g, " ");
const reduceMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const els = {
  targetInput: document.getElementById("target-input"),
  featureInput: document.getElementById("feature-input"),
  checkButton: document.getElementById("check-button"),
  report: document.getElementById("report"),
  scope: document.getElementById("report-scope"),
  verdict: document.getElementById("verdict"),
  verdictBadge: document.getElementById("verdict-badge"),
  verdictLabel: document.getElementById("verdict-label"),
  verdictSub: document.getElementById("verdict-sub"),
  lead: document.getElementById("report-lead"),
  targetValue: document.getElementById("target-value"),
  targetFill: document.getElementById("target-fill"),
  targetMeter: document.getElementById("target-meter"),
  targetDesc: document.getElementById("target-desc"),
  targetFoot: document.getElementById("target-foot"),
  nativeValue: document.getElementById("native-value"),
  nativeFill: document.getElementById("native-fill"),
  nativeMeter: document.getElementById("native-meter"),
  nativeDesc: document.getElementById("native-desc"),
  nativeFoot: document.getElementById("native-foot"),
  blockers: document.getElementById("report-blockers"),
  blockersTitle: document.getElementById("blockers-title"),
  blockersCount: document.getElementById("blockers-count"),
  blockerList: document.getElementById("blocker-list"),
  mathLink: document.querySelector(".report__math"),
  chips: Array.from(document.querySelectorAll(".chip")),
  toast: document.getElementById("toast"),
};

let toastTimer;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove("is-visible"), 2200);
}

function autosize(input) {
  const min = input.id === "target-input" ? 18 : 4;
  const length = Math.max(input.value.length, min);
  // Chromium reports input text ~1ch wider than its advance; +3ch keeps every glyph clear of the chevron.
  input.style.width = `${(length + 3).toFixed(1)}ch`;
}

function badgeMarkup(status, label) {
  const icon = status === "ready" ? "i-star" : status === "lifejacket" ? "i-lifebuoy" : "i-info";
  return `<svg class="icon" aria-hidden="true"><use href="#${icon}" /></svg><span>${label}</span>`;
}

function setActiveChip(sampleId) {
  for (const chip of els.chips) {
    const active = chip.dataset.sample === sampleId;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  }
}

function renderReadyBadge(status, badge, sub) {
  els.verdictBadge.className = `badge badge--${status}`;
  els.verdictBadge.innerHTML = badgeMarkup(status, badge);
  els.verdictSub.textContent = sub;
  els.verdictBadge.style.transform = "";
  els.report.dataset.status = status;
}

function animateBadge() {
  if (reduceMotion() || typeof els.verdictBadge.animate !== "function") return;
  els.verdictBadge.animate(
    [
      { transform: "scale(1.16) rotate(-4deg)", opacity: 0.35 },
      { transform: "scale(1) rotate(0deg)", opacity: 1 },
    ],
    { duration: 340, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
}

function renderBlockers(blockers) {
  els.blockers.hidden = false;
  Array.from(els.blockers.querySelectorAll(".blocker-more")).forEach((button) => button.remove());
  els.blockers.classList.remove("is-expanded");

  if (blockers.length === 0) {
    els.blockersTitle.textContent = "Blockers";
    els.blockersCount.hidden = true;
    els.blockerList.innerHTML = `
      <li class="blocker blocker--ok">
        <span class="blocker__icon"><svg class="icon" aria-hidden="true"><use href="#i-star" /></svg></span>
        <div class="blocker__who">
          <strong>No blockers — every browser in your target supports it.</strong>
        </div>
      </li>`;
    return;
  }

  els.blockersTitle.textContent = "Blocking browsers";
  els.blockersCount.hidden = false;
  els.blockersCount.textContent = String(blockers.length);
  els.blockerList.innerHTML = blockers
    .map(
      (blocker, index) => `
      <li class="blocker${index >= 3 ? " blocker--extra" : ""}">
        <span class="blocker__icon"><svg class="icon" aria-hidden="true"><use href="#i-lifebuoy" /></svg></span>
        <div class="blocker__who">
          <strong>${blocker.browser} ${blocker.versions}</strong>
          <span>${blocker.share} of your audience</span>
        </div>
        <svg class="icon blocker__arrow" aria-hidden="true"><use href="#i-arrow-right" /></svg>
        <div class="blocker__fix">
          <span>Unblocks with</span>
          <strong>${blocker.fix}</strong>
        </div>
      </li>`,
    )
    .join("");

  const hiddenCount = blockers.length - 3;
  if (hiddenCount > 0) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "blocker-more";
    button.setAttribute("aria-expanded", "false");
    button.textContent = `Show ${hiddenCount} more blockers`;
    button.addEventListener("click", () => {
      const expanded = els.blockers.classList.toggle("is-expanded");
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? "Show fewer blockers" : `Show ${hiddenCount} more blockers`;
    });
    els.blockerList.insertAdjacentElement("afterend", button);
  }
}

function renderResult(featureKey, targetKey, animate) {
  const feature = FEATURES[featureKey];
  const target = TARGETS[targetKey];
  const result = feature.results[targetKey];

  els.report.dataset.status = result.status;
  els.scope.textContent = `${feature.name} · ${target.label}`;
  els.lead.textContent = result.lead;
  els.targetValue.textContent = target.coverage.toFixed(2);
  els.targetFill.style.width = `${target.coverage}%`;
  els.targetMeter.setAttribute(
    "aria-label",
    `Target coverage: ${target.coverage.toFixed(2)} percent`,
  );
  els.targetDesc.innerHTML = `of web users are in <code>${target.label}</code>`;
  els.targetFoot.textContent = `${target.versions} browser versions · global · all devices`;
  els.nativeValue.textContent = feature.native.toFixed(2);
  els.nativeFill.style.width = `${feature.native}%`;
  els.nativeMeter.setAttribute(
    "aria-label",
    `Native coverage: ${feature.native.toFixed(2)} percent`,
  );
  els.nativeDesc.textContent = `of web users already have a browser that supports ${feature.name}`;
  els.nativeFoot.textContent = "every current browser · global · all devices";
  els.mathLink.hidden = false;

  renderReadyBadge(result.status, result.badge, result.sub);
  renderBlockers(result.blockers);
  if (animate) animateBadge();
}

function renderPreview(rawFeature, rawTarget) {
  els.report.dataset.status = "preview";
  els.scope.textContent = `${rawFeature || "Feature"} · ${rawTarget || "target"}`;
  els.verdictBadge.className = "badge badge--pending";
  els.verdictBadge.innerHTML = badgeMarkup("preview", "Preview only");
  els.verdictSub.textContent = "This design comp previews four features.";
  els.lead.textContent =
    "This comp has sample results for Popover, Subgrid, View transitions and Anchor positioning with baseline widely available or baseline newly available. Try one of the chips below.";
  els.targetValue.textContent = "—";
  els.nativeValue.textContent = "—";
  els.targetFill.style.width = "0%";
  els.nativeFill.style.width = "0%";
  els.targetMeter.setAttribute("aria-label", "Target coverage: no preview data");
  els.nativeMeter.setAttribute("aria-label", "Native coverage: no preview data");
  els.targetDesc.textContent = "No preview result for this combination.";
  els.targetFoot.textContent = "sample data only";
  els.nativeDesc.textContent = "Try one of the four sample features.";
  els.nativeFoot.textContent = "sample data only";
  els.blockers.hidden = true;
  els.mathLink.hidden = true;
  if (!reduceMotion() && typeof els.report.animate === "function") {
    els.report.animate([{ opacity: 0.72 }, { opacity: 1 }], {
      duration: 220,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    });
  }
}

function check({ animate = true } = {}) {
  const featureKey = normalize(els.featureInput.value);
  const targetKey = normalize(els.targetInput.value);
  const feature = FEATURES[featureKey];
  const target = TARGETS[targetKey];
  if (feature && target) {
    renderResult(featureKey, targetKey, animate);
    return true;
  }
  renderPreview(els.featureInput.value.trim(), els.targetInput.value.trim());
  return false;
}

function applySample(sampleId) {
  const sample = SAMPLES[sampleId];
  if (!sample) return;
  els.featureInput.value = sample.feature;
  els.targetInput.value = sample.target;
  autosize(els.featureInput);
  autosize(els.targetInput);
  setActiveChip(sampleId);
  check({ animate: true });
}

els.chips.forEach((chip) => {
  chip.addEventListener("click", () => applySample(chip.dataset.sample));
});

for (const input of [els.targetInput, els.featureInput]) {
  input.addEventListener("input", () => {
    autosize(input);
    setActiveChip(null);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      setActiveChip(null);
      check({ animate: true });
    }
  });
}

els.checkButton.addEventListener("click", () => {
  const ok = check({ animate: true });
  if (!ok) showToast("Try Popover, Subgrid, View transitions or Anchor positioning");
  else setActiveChip(null);
});

// Theme switcher (same order and labels as GThemeSwitcher: dark, light, system)
const themeSwitcher = document.querySelector(".theme-switcher");
const themeButtons = Array.from(document.querySelectorAll(".theme-switcher__button"));
const THEME_ORDER = ["dark", "light", "system"];

function applyTheme(preference) {
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = preference === "dark" || (preference === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  const activeIndex = THEME_ORDER.indexOf(preference);
  themeSwitcher.dataset.active = String(activeIndex);
  themeButtons.forEach((button) => {
    const mode = button.dataset.theme;
    const active = mode === preference;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    const label = active ? `Mode ${mode}` : `Switch to ${mode} mode`;
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
  });
  themeSwitcher.dataset.preference = preference;
}

themeButtons.forEach((button) => {
  button.addEventListener("click", () => applyTheme(button.dataset.theme));
});

const darkQuery =
  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
if (darkQuery && typeof darkQuery.addEventListener === "function") {
  darkQuery.addEventListener("change", () => {
    if (themeSwitcher.dataset.preference === "system") applyTheme("system");
  });
}

// Mobile menu
const burger = document.querySelector(".burger");
const mobileMenu = document.getElementById("mobile-menu");

function closeMenu() {
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-label", "Open menu");
  mobileMenu.hidden = true;
  document.body.style.overflow = "";
}

burger.addEventListener("click", () => {
  const open = burger.getAttribute("aria-expanded") === "true";
  burger.setAttribute("aria-expanded", String(!open));
  burger.setAttribute("aria-label", open ? "Open menu" : "Close menu");
  mobileMenu.hidden = open;
  document.body.style.overflow = open ? "" : "hidden";
});

mobileMenu.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !mobileMenu.hidden) {
    closeMenu();
    burger.focus();
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 880 && !mobileMenu.hidden) closeMenu();
});

// Copy feed URL
const copyButton = document.getElementById("copy-feed");
copyButton.addEventListener("click", async () => {
  const url = copyButton.dataset.url || "";
  try {
    await navigator.clipboard.writeText(url);
    const label = copyButton.querySelector("span");
    label.textContent = "Copied!";
    showToast("Feed URL copied to your clipboard");
    window.setTimeout(() => (label.textContent = "Copy"), 1800);
  } catch {
    showToast("Copy failed — select the URL below and copy it manually");
  }
});

// Initial paint
applyTheme("light");
autosize(els.targetInput);
autosize(els.featureInput);
renderResult("popover", "baseline widely available", false);
