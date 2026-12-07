// The intro scene, before the story chart: a sticky stage with big tilted
// pictures in the corners and the intro text in the middle. Everything
// follows the scroll; text only ever moves up and down.
//
// It opens on its own once the cover is gone: paragraph 1 and the Brazil
// pictures come in together, then a hint to scroll. After that everything
// follows the scroll. Progress `p` runs from 0 to END through the section:
//   0 to 1      paragraph 1 and the Brazil pictures; the scroll hint goes at HINT_GONE
//   1           the Brazil pictures swipe off; paragraph 1 rises away
//   1.3 to 1.6  paragraph 2 rises into place
//   1.7 to 2.3  the theatre pictures come up: top left, top right, bottom left, bottom right,
//               with the fainter back layer between them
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

// Picture slots. 0–3: the corners, top left, top right, bottom left, bottom
// right. 4–7: the fainter layer behind, at the middle of the left, right, top
// and bottom edges. r: tilt in degrees; hang: the share past the screen's edge.
const SLOTS = [
  { r: -9, hang: 0.12 },
  { r: 8, hang: 0.1 },
  { r: 7, hang: 0.1 },
  { r: -8, hang: 0.12 },
  { at: "left", r: 5, hang: 0.18 },
  { at: "right", r: -6, hang: 0.18 },
  { at: "top", r: 3, hang: 0.2 },
  { at: "bottom", r: -4, hang: 0.2 },
];
const MIN_BACK = 90; // px: a back picture with less room than this is left out
const ASPECT = 4 / 3; // every picture's width / height
const GAP = 20; // px kept between a picture and the text, and between pictures
const TILT = 0.09; // how far a ~9° tilt reaches out, per px of the other side
const MAX = { w: 0.44, h: 0.6 }; // of the screen, so big screens keep them in scale

// Each corner's picture as large as it can be without reaching the text: either
// beside it (in the side margin, down to half the screen) or above or below it
// (in the top or bottom margin, across to half the screen), whichever is larger.
function layoutPictures(stage, textBox, cards) {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const t = textBox.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const room = { left: t.left - s.left, right: s.right - t.right, top: t.top - s.top, bottom: s.bottom - t.bottom };
  cards.forEach((el) => {
    const i = +el.dataset.i;
    const { hang, at } = SLOTS[i];
    if (at) return placeBack(el, at, hang, W, H, room);
    const isLeft = i % 2 === 0;
    const isTop = i < 2;
    const shown = 1 - hang;
    // Visible reach for a width w: across = w * acrossK, down = w * downK.
    const acrossK = shown + TILT / ASPECT;
    const downK = shown / ASPECT + TILT;
    const side = Math.min((room[isLeft ? "left" : "right"] - GAP) / acrossK, (H / 2 - GAP / 2) / downK);
    const band = Math.min((room[isTop ? "top" : "bottom"] - GAP) / downK, (W / 2 - GAP / 2) / acrossK);
    const w = Math.max(0, Math.min(MAX.w * W, MAX.h * H * ASPECT, Math.max(side, band)));
    const h = w / ASPECT;
    el.style.setProperty("--w", `${w}px`);
    el.style.setProperty("--h", `${h}px`);
    el.style.setProperty("--x", `${isLeft ? -hang * w : W - shown * w}px`);
    el.style.setProperty("--y", `${isTop ? -hang * h : H - shown * h}px`);
  });
}

// A back picture: in the margin on its side of the text, centred along it, as
// large as that margin allows (it may tuck under the corner pictures).
function placeBack(el, at, hang, W, H, room) {
  const shown = 1 - hang;
  const across = at === "left" || at === "right";
  const w = across
    ? Math.min((room[at] - GAP) / (shown + TILT / ASPECT), 0.5 * H * ASPECT, MAX.w * W)
    : Math.min((room[at] - GAP) / (shown / ASPECT + TILT), 0.4 * W);
  const h = w / ASPECT;
  el.hidden = w < MIN_BACK;
  if (el.hidden) return;
  el.style.setProperty("--w", `${w}px`);
  el.style.setProperty("--h", `${h}px`);
  const x = at === "left" ? -hang * w : at === "right" ? W - shown * w : (W - w) / 2;
  const y = at === "top" ? -hang * h : at === "bottom" ? H - shown * h : (H - h) / 2;
  el.style.setProperty("--x", `${x}px`);
  el.style.setProperty("--y", `${y}px`);
}

// The theatre pictures use the same slots, tilted the other way. `first` is
// the slot of the list's first picture (4 for a back layer).
function pictures(list, group, flip, first = 0) {
  return list.map((p, k) => {
    const i = first + k;
    const s = SLOTS[i];
    return pictureCard({
      className: `intro-pic ${group}${first ? " back" : ""}`,
      labelClass: "intro-pic-label",
      folder: INTRO_PICTURES.folder,
      src: p.src,
      label: p.label,
      attrs: { "data-i": i },
      vars: { r: `${flip ? -s.r : s.r}deg`, i },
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
        ${pictures(INTRO_PICTURES.brazilBack || [], "brazil", false, 4)}
        ${pictures(INTRO_PICTURES.theatreBack || [], "theatre", true, 4)}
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

  // Pictures switch state at thresholds; CSS animates each move. The back
  // layer comes in between the corners, half a step after each.
  const picState = (p, i, inAt, goneAt) => {
    const order = i < 4 ? i : i - 4 + 0.5;
    return p >= goneAt ? "gone" : p > inAt + order * T.picStagger ? "on" : "off";
  };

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
    theatre.forEach((el) => { el.dataset.state = picState(p, +el.dataset.i, T.theatreIn, T.theatreGone); });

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

  // Pictures fit around the text, so they follow its size and the screen's.
  const stage = section.querySelector(".intro-stage");
  const textBox = section.querySelector(".intro-text");
  const cards = [...brazil, ...theatre];
  const fit = () => layoutPictures(stage, textBox, cards);
  new ResizeObserver(fit).observe(stage);
  new ResizeObserver(fit).observe(textBox);
  fit();
  document.addEventListener("cover:done", () => {
    open = true;
    // A frame in the closed state first, so the pictures and text animate in.
    requestAnimationFrame(update);
  }, { once: true });
}
