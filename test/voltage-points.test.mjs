// The voltage of several points (#124): runs and holes, the lowest reading and its time, the difference of readings close in time.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCard } from "./load.mjs";

const { zlPoints, zlPointDay, zlPointWeek, ZlPointsMixin } = loadCard("zlinky-card.js", ["zlPoints", "zlPointDay", "zlPointWeek", "ZlPointsMixin"]);
const plain = (v) => JSON.parse(JSON.stringify(v));
const M = 60000;
const T0 = Date.parse("2026-01-10T00:00:00Z");
const row = (min, s) => ({ s: String(s), lu: (T0 + min * M) / 1000 });

test("points: ids or objects, each once, four at most", () => {
  assert.deepEqual(plain(zlPoints({ voltage_points: ["sensor.a", { entity: "sensor.b", name: "B" }, "sensor.a", null, { name: "x" }, "no"] })), [{ entity: "sensor.a" }, { entity: "sensor.b", name: "B" }]);
  assert.equal(zlPoints({ voltage_points: ["s.a", "s.b", "s.c", "s.d", "s.e"] }).length, 4);
  assert.equal(zlPoints({}).length, 0);
});

test("24 hours: a hole stays a hole, 0 V is a cut, the lowest reading keeps its own time", () => {
  const d = plain(zlPointDay([row(-30, 231), row(60, 229), row(61, 219), row(120, "unavailable"), row(300, 230), row(310, 0), row(320, 232)], T0, T0 + 600 * M));
  assert.deepEqual([d.lo, d.at], [219, T0 + 61 * M]);
  assert.deepEqual(d.lines.map((l) => [(l[0].t - T0) / M, (l.at(-1).t - T0) / M]), [[0, 120], [300, 310], [320, 600]]);
  assert.equal(d.lines[0][1].v, 224, "the readings of the same five minutes are averaged");
  assert.deepEqual(plain(zlPointDay([row(0, "unknown")], T0, T0 + M)), { lines: [], lo: null, at: null });
  assert.deepEqual(plain(zlPointDay(undefined, T0, T0 + M)).lines, []);
});

test("7 days: an hour without statistics is a hole", () => {
  const H = 60 * M;
  assert.deepEqual(plain(zlPointWeek([0, 1, 2, 5, 6].map((h) => ({ start: T0 + h * H, mean: 230 })))).lines.map((l) => l.length), [3, 2]);
  assert.equal(zlPointWeek([{ start: T0, mean: null }]).lines.length, 0);
});

test("the difference is given only between readings close in time", () => {
  const at = (v, min) => ({ state: String(v), last_updated: new Date(T0 + min * M).toISOString(), attributes: {} });
  const states = { a: at(233, 0), b: at(228, 5), c: at(226, 6), d: at("unavailable", 0) };
  const me = { ...ZlPointsMixin, _st: (id) => states[id], _numv: (id) => (Number.isFinite(Number(states[id].state)) ? Number(states[id].state) : null) };
  assert.deepEqual(plain(me._ptsGaps(["a", "b", "c", "d"].map((entity) => ({ entity })))), [-5, null, null]);
});
