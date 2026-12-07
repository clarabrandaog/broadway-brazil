// The cover: title and byline over scattered playbills. The page stays
// locked until the reader presses Start; then the playbills fly off and the
// story begins. Clicking a playbill swishes it; clicking the background
// swishes them all. Links straight to the explorer skip the cover.

import { COVER_PLAYBILLS, playbillFor } from "../config/images.js";
import { pictureCard } from "../components/picture-card.js";
import { prefersReducedMotion } from "../lib/motion.js";
import { random } from "../lib/math.js";

const EXPLORER_LINK = /^#(explore|shores|lag)$/;
const ENTER_MS = 1800;
const LEAVE_MS = 900;

// The cards go up at once, as placeholders; fillCoverPlaybills() puts in each
// show's playbill when the data has loaded.
function renderPlaybills(wall) {
  wall.innerHTML = COVER_PLAYBILLS.items.map((p, i) => pictureCard({
    className: "playbill",
    labelClass: "playbill-label",
    label: "Playbill",
    vars: { x: `${p.x}%`, y: `${p.y}%`, s: p.s, r: `${p.r}deg`, i },
    attrs: { "data-show": p.show || "" },
  })).join("");
  return [...wall.querySelectorAll(".playbill")];
}

// Each card's playbill, from the show's "playbill" field in the data, or its
// title when it has none yet. Call after the data has loaded.
export function fillCoverPlaybills(crossings) {
  const titles = new Map(crossings.map((c) => [c.id, c.title]));
  document.querySelectorAll(".cover .playbill[data-show]").forEach((card) => {
    const id = card.dataset.show;
    const src = id && playbillFor(id);
    if (src) {
      const img = new Image();
      img.alt = "";
      img.src = src;
      card.replaceChildren(img);
    } else if (titles.has(id)) {
      card.querySelector(".playbill-label").textContent = titles.get(id);
    }
  });
}

// A card's offset from its slot, as CSS variables, so its transition moves it.
function place(el, dx, dy, r) {
  el.style.setProperty("--dx", `${dx}px`);
  el.style.setProperty("--dy", `${dy}px`);
  el.style.setProperty("--rot", `${r}deg`);
}

// A point far off screen, in the direction of the card's slot from the centre.
function offscreen(el) {
  const box = el.getBoundingClientRect();
  const cx = box.left + box.width / 2 - innerWidth / 2;
  const cy = box.top + box.height / 2 - innerHeight / 2;
  const len = Math.hypot(cx, cy) || 1;
  const far = Math.max(innerWidth, innerHeight);
  return [(cx / len) * far, (cy / len) * far];
}

// Fling a card to a new spot near its slot.
function swish(el, strength = 1) {
  const w = el.offsetWidth;
  place(el, random(-0.8, 0.8) * w * strength, random(-0.5, 0.5) * w * strength, random(-35, 35) * strength);
}

// Load: every card starts far off screen and flies in, one after another.
function flyIn(cover, cards) {
  cover.classList.add("is-arriving");
  cards.forEach((el) => {
    const [dx, dy] = offscreen(el);
    place(el, dx, dy, random(-90, 90));
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    cover.classList.remove("is-arriving");
    cover.classList.add("is-entering");
    cards.forEach((el) => place(el, 0, 0, 0));
    setTimeout(() => cover.classList.remove("is-entering"), ENTER_MS);
  }));
}

function flyOut(cover, cards) {
  cover.classList.add("is-leaving");
  cards.forEach((el) => {
    const [dx, dy] = offscreen(el);
    place(el, dx, dy, random(-120, 120));
  });
}

export function initCover() {
  const cover = document.querySelector(".cover");
  if (!cover) return;
  const wall = cover.querySelector(".playbills");
  const button = cover.querySelector(".start");
  const cards = renderPlaybills(wall);

  if (EXPLORER_LINK.test(location.hash)) {
    cover.hidden = true;
    return;
  }

  // The cover locks scrolling, so the page must open at the top where the cover
  // is; otherwise a reload restores the old position and leaves the reader stuck.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  document.body.classList.add("is-covered");
  const reduced = prefersReducedMotion();

  if (!reduced) {
    flyIn(cover, cards);
    wall.addEventListener("click", (e) => {
      const card = e.target.closest(".playbill");
      if (card) {
        card.style.zIndex = String(cards.length + Number(card.style.zIndex || 0));
        swish(card, 1.2);
      } else {
        cards.forEach((el) => swish(el, 0.6));
      }
    });
  }

  // Start: unlock the page and hand focus to the intro.
  const done = () => {
    cover.hidden = true;
    document.body.classList.remove("is-covered");
    window.scrollTo({ top: 0, behavior: "instant" });
    // The intro waits for this to bring in its first text and pictures.
    document.dispatchEvent(new CustomEvent("cover:done"));
    const intro = document.getElementById("story-intro");
    if (intro && !intro.hidden) {
      intro.setAttribute("tabindex", "-1");
      intro.focus({ preventScroll: true });
    }
  };
  button.addEventListener("click", () => {
    if (reduced) return done();
    flyOut(cover, cards);
    setTimeout(done, LEAVE_MS);
  }, { once: true });
}
