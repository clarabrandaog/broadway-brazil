// The intro scene, before the story chart: a sticky stage with big tilted
// pictures in the corners and the intro text in the middle. Everything
// follows the scroll; text only ever moves up and down.
//
// It opens on its own once the cover is gone: paragraph 1 and the four Brazil
// pictures come in together, then a hint to scroll. After that everything
// follows the scroll. Progress `p` runs from 0 to END through the section:
//   0 to 1      paragraph 1 and the Brazil pictures; the scroll hint goes at HINT_GONE
//   1           the Brazil pictures swipe off; paragraph 1 rises away
//   1.3 to 1.6  paragraph 2 rises into place
//   1.7 to 2.2  the theatre pictures come up: top left, top right, bottom left, bottom right
//   2.4 to 2.65 the rest ("So, how did it start?") rises in under it
//   2.9         the theatre pictures swipe off and the text rises away

import { INTRO_PICTURES } from "../config/images.js";
import { pictureCard } from "../components/picture-card.js";
import { prefersReducedMotion, onScrollFrame } from "../lib/motion.js";
import { span, easeOutCubic as ease } from "../lib/math.js";

const END = 3.2;
const HINT_GONE = 0.04; // the scroll hint leaves as soon as the reader scrolls
const T = {
  brazilGone: 1,
  theatreIn: 1.7, theatreGone: 2.9,
  picStagger: 0.17, // between one picture and the next
  para1Out: [1, 1.3],
  para2In: [1.3, 1.6],
  para2Out: [2.9, 3.15],
  questionIn: [2.4, 2.65],
};

// Corner slots, in % of the stage: left, top, width, height, tilt.
const SLOTS = [
  { x: -7, y: -12, w: 42, h: 56, r: -9 },
  { x: 67, y: -8, w: 41, h: 55, r: 8 },
  { x: -9, y: 68, w: 41, h: 55, r: 7 },
  { x: 63, y: 72, w: 43, h: 58, r: -8 },
];

// The theatre pictures use the same corners, tilted the other way.
function pictures(list, group, flip) {
  return list.map((p, i) => {
    const s = SLOTS[i];
    return pictureCard({
      className: `intro-pic ${group}`,
      labelClass: "intro-pic-label",
      folder: INTRO_PICTURES.folder,
      src: p.src,
      label: p.label,
      attrs: { "data-i": i },
      vars: { x: `${s.x}%`, y: `${s.y}%`, w: `${s.w}%`, h: `${s.h}%`, r: `${flip ? -s.r : s.r}deg`, i },
    });
  }).join("");
}

// Splits the intro HTML into paragraph 1, paragraph 2 and the rest.
function splitParagraphs(html) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const paras = [...tmp.children];
  return [paras.slice(0, 1), paras.slice(1, 2), paras.slice(2)];
}

function renderStage(section, html, hint) {
  const [first, second, rest] = splitParagraphs(html);
  section.innerHTML = `
    <div class="intro-stage">
      <div class="intro-pics" aria-hidden="true">
        ${pictures(INTRO_PICTURES.brazil, "brazil", false)}
        ${pictures(INTRO_PICTURES.theatre, "theatre", true)}
      </div>
      <div class="intro-text">
        <div class="intro-step" data-step="0"></div>
        <div class="intro-step" data-step="1"><div class="intro-body"></div><div class="intro-question"></div></div>
      </div>
    </div>`;
  const [s0, s1] = section.querySelectorAll(".intro-step");
  const question = s1.querySelector(".intro-question");
  first.forEach((p) => s0.append(p));
  const hintEl = document.createElement("p");
  hintEl.className = "intro-hint";
  hintEl.innerHTML = `<span></span> <span class="intro-hint-arrow" aria-hidden="true">↓</span>`;
  hintEl.firstElementChild.textContent = hint;
  s0.append(hintEl);
  second.forEach((p) => s1.querySelector(".intro-body").append(p));
  rest.forEach((p) => question.append(p));
  return {
    s0, s1, question, hintEl,
    brazil: [...section.querySelectorAll(".intro-pic.brazil")],
    theatre: [...section.querySelectorAll(".intro-pic.theatre")],
  };
}

export function initIntro(section, html, hint = "Scroll to read") {
  const { s0, s1, question, hintEl, brazil, theatre } = renderStage(section, html, hint);
  section.hidden = false;
  const reduced = prefersReducedMotion();
  // Shown once the cover has gone (at once if there is no cover).
  let open = !document.body.classList.contains("is-covered");

  // Text fades and slides vertically by `y` px; with reduced motion it only
  // fades, and snaps.
  const setText = (el, opacity, y) => {
    el.style.opacity = reduced ? (opacity > 0.5 ? 1 : 0) : opacity;
    el.style.transform = reduced ? "none" : `translateY(${y}px)`;
    el.style.visibility = opacity > 0.01 ? "visible" : "hidden";
  };

  // Pictures switch state at thresholds; CSS animates each move.
  const picState = (p, i, inAt, goneAt) => (p >= goneAt ? "gone" : p > inAt + i * T.picStagger ? "on" : "off");

  const update = () => {
    const box = section.getBoundingClientRect();
    const run = Math.max(1, box.height - window.innerHeight);
    const p = Math.min(END, Math.max(0, (-box.top / run) * END));
    const lift = window.innerHeight * 0.35;

    // The Brazil pictures come in with paragraph 1, not with the scroll;
    // CSS staggers them.
    brazil.forEach((el) => { el.dataset.state = !open ? "off" : p >= T.brazilGone ? "gone" : "on"; });
    s0.classList.toggle("is-open", open);
    hintEl.classList.toggle("is-gone", p > HINT_GONE);
    theatre.forEach((el, i) => { el.dataset.state = picState(p, i, T.theatreIn, T.theatreGone); });

    const out0 = ease(span(p, ...T.para1Out));
    setText(s0, 1 - out0, -lift * out0);
    const in1 = ease(span(p, ...T.para2In));
    const out1 = ease(span(p, ...T.para2Out));
    setText(s1, in1 * (1 - out1), lift * (1 - in1) - lift * out1);
    const inQ = ease(span(p, ...T.questionIn));
    setText(question, inQ, 24 * (1 - inQ));
  };
  onScrollFrame(update, { resize: true });
  update();
  document.addEventListener("cover:done", () => {
    open = true;
    // A frame in the closed state first, so the pictures and text animate in.
    requestAnimationFrame(update);
  }, { once: true });
}
