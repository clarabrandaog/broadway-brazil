// Loads the two JSON files and builds one crossing per show.
// Nothing is stored back: lag, status and positions are computed on load.

import { parseDate } from "./dates.js";
import { venueGroup } from "./crossings.js";
import { setPlaybills } from "../config/images.js";

function splitProducers(producer) {
  if (!producer) return [];
  return producer.split(" / ").map((s) => s.trim()).filter(Boolean);
}

function toCrossing(show, prods) {
  const first = prods.find((p) => p.production_number === 1) || prods[0];
  const opened = parseDate(first.opened, first.opened_precision);
  const announced = parseDate(first.announced, first.announced_precision);
  const landing = opened || announced; // where the line meets the Brazil shore
  return {
    id: show.id,
    show,
    production: first,
    later: prods.filter((p) => p !== first),
    title: show.title,
    titlePt: first.title_pt,
    venue: show.origin_venue,
    venueGroup: venueGroup(show.origin_venue),
    originYear: show.origin_year,
    firstStagedYear: show.first_staged_year,
    opened,
    announced,
    landing,
    status: opened ? "opened" : "announced",
    decade: Math.floor(landing.year / 10) * 10,
    city: first.city || "Unknown",
    theatre: first.theatre,
    producer: first.producer,
    producers: splitProducers(first.producer),
    translator: first.translator,
    notes: first.notes,
    sources: first.sources || [],
  };
}

export async function loadData() {
  const [shows, productions] = await Promise.all([
    d3.json("data/shows.json"),
    d3.json("data/productions.json"),
  ]);
  const byShow = d3.group(productions, (p) => p.show_id);
  // A show with no Brazilian production rows has nothing to draw, so it is left out.
  const crossings = shows
    .filter((show) => byShow.has(show.id))
    .map((show) => toCrossing(show, byShow.get(show.id).slice().sort((a, b) => a.production_number - b.production_number)));
  setPlaybills(playbillsById(shows, byShow));
  return { shows, productions, crossings };
}

// Each show's and each production's playbill, from their "playbill" fields.
// A show uses its first production's playbill, else its own; a production
// uses its own, else its show's.
function playbillsById(shows, byShow) {
  const map = {};
  for (const show of shows) {
    const prods = byShow.get(show.id) || [];
    const first = prods.find((p) => p.production_number === 1) || prods[0];
    map[show.id] = first?.playbill || show.playbill || null;
    for (const p of prods) map[p.id] = p.playbill || show.playbill || null;
  }
  return map;
}
