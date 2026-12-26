// The voltage over 30 days: what the recorder's hourly statistics become, the section, and what it must not redraw or move
// (in Chromium, skipped without one).
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { loadCard } from "./load.mjs";
import { source } from "./source.mjs";

const { zlVoltage, zlVoltLimits } = loadCard("zlinky-card.js", ["zlVoltage", "zlVoltLimits"]);
const plain = (v) => JSON.parse(JSON.stringify(v));
const H = 3600000;
const T0 = Date.parse("2026-01-10T00:00:00Z");
const LIMITS = [207, 253];
const rows = (n, over = {}) => Array.from({ length: n }, (_, i) => ({ start: T0 + i * H, min: 230, mean: 235, max: 240, ...over[i] }));

test("hours in a row past the same limit are one excursion, with its furthest value; the latest first", () => {
  const v = plain(zlVoltage({ a: rows(48, { 3: { max: 254 }, 4: { max: 257 }, 6: { max: 255 }, 30: { min: 203 } }) }, ["a"], LIMITS, "UTC"));
  assert.deepEqual(v.out.map((e) => [e.kind, (e.t - T0) / H, (e.end - e.t) / H, e.v, e.by]), [["lo", 30, 1, 203, -4], ["hi", 6, 1, 255, 2], ["hi", 3, 2, 257, 4]]);
  assert.deepEqual([v.lo, v.hi, v.days.length], [203, 257, 2]);
});

test("the limits themselves are fine; a cut (0 V) is not a dip; nothing recorded gives nothing", () => {
  const v = zlVoltage({ a: rows(5, { 0: { min: 207, max: 253 }, 1: { min: 0 }, 2: { min: 0, mean: 0, max: 0 } }) }, ["a"], LIMITS, "UTC");
  assert.equal(v.out.length, 0);
  assert.equal(v.lo, 207);
  assert.equal(zlVoltage({ a: [] }, ["a"], LIMITS, "UTC"), null);
  assert.equal(zlVoltage(undefined, ["a"], LIMITS, "UTC"), null);
});

test("three phases: each its own excursions, the days together; the days follow Home Assistant's time zone", () => {
  const v = plain(zlVoltage({ a: rows(24, { 5: { max: 254 } }), b: rows(24, { 6: { max: 255 } }) }, ["a", "b"], LIMITS, "UTC"));
  assert.deepEqual(v.out.map((e) => e.phase), [1, 0]);
  assert.equal(v.days.length, 1);
  assert.equal(v.days[0].hours.length, 48);
  assert.equal(zlVoltage({ a: rows(24) }, ["a"], LIMITS, "America/New_York").days.length, 2);
});

test("the chart: a whole day past a limit has no upside-down bar; the last day is today only when it is", () => {
  const { ZlVoltageMixin } = loadCard("zlinky-card.js", ["ZlVoltageMixin"]);
  const hass = { config: { time_zone: "UTC" }, locale: {} };
  const month = (list) => {
    const v = zlVoltage({ a: list }, ["a"], LIMITS, "UTC");
    return ZlVoltageMixin._voltMonthHtml.call({ ...ZlVoltageMixin, _hass: hass, _fmtLang: () => "en", _t: (k) => k }, v, LIMITS, (x) => `${x} V`);
  };
  for (const [day, cls] of [[{ min: 254, mean: 255, max: 256 }, "hi"], [{ min: 200, mean: 202, max: 204 }, "lo"]]) {
    const html = month(rows(24, Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, day]))));
    assert.doesNotMatch(html, /height:-/);
    assert.doesNotMatch(html, /class="in"/);
    assert.match(html, new RegExp(`<i class="${cls}"`));
  }
  assert.match(month(rows(24)), /class="in"/);
  assert.doesNotMatch(month(rows(48)), />today</);
  assert.match(month(rows(2).map((r) => ({ ...r, start: Date.now() }))), />today</);
});

test("voltage_limits: two rising numbers, else the usual ones", () => {
  assert.deepEqual(plain(zlVoltLimits({ voltage_limits: [216, 244] })), [216, 244]);
  for (const bad of [undefined, [253, 207], [200], "207", ["a", "b"]]) assert.deepEqual(plain(zlVoltLimits({ voltage_limits: bad })), LIMITS);
});

let browser = null;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
} catch {}
after(() => browser?.close());

// A <ha-card> drawing its slot a microtask late, as Home Assistant's; the page scrolled to its end, without the browser's
// scroll anchoring, which hides a jump in Chromium.
const STUBS = `customElements.define("ha-card", class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: "open" });
  this.updateComplete = Promise.resolve().then(() => { this.shadowRoot.innerHTML = "<style>:host{display:block}</style><slot></slot>"; }); } });`;
const P = "sensor.linky_zlinky_tic_";
const open = async (type, config, peak) => {
  const page = await browser.newPage({ viewport: { width: 460, height: 600 }, timezoneId: "UTC" });
  await page.clock.setFixedTime(Date.parse("2026-01-20T12:00:00Z"));
  await page.route("http://ha.test/", (r) => r.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0;font-family:sans-serif"><div style="height:900px"></div><div id="root"></div></body>' }));
  await page.goto("http://ha.test/");
  await page.addScriptTag({ content: STUBS + source });
  await page.evaluate(
    async ({ type, config, peak, P }) => {
      document.scrollingElement.style.overflowAnchor = "none";
      const st = (id, state, device_class, unit_of_measurement) => [P + id, { entity_id: P + id, state, attributes: { device_class, unit_of_measurement } }];
      const states = Object.fromEntries([st("consommation", "18342", "energy", "kWh"), st("puissance_apparente", "1880", "apparent_power", "VA"), st("tension", "236", "voltage", "V")]);
      window.asked = 0;
      const el = document.createElement(type);
      el.setConfig({ type: `custom:${type}`, show_graph: false, ...config });
      el.hass = {
        states, entities: Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, device_id: "zl" }])),
        devices: { zl: { id: "zl", manufacturer: "LiXee", model: "ZLinky_TIC" } }, language: "en", locale: { language: "en" }, config: { time_zone: "UTC" }, themes: {},
        callWS: async (msg) => {
          if (!(msg.types || []).includes("min")) return { change: 10 };
          window.asked++;
          const out = [];
          for (let t = Date.parse(msg.start_time), i = 0; t < Date.now(); t += 3600000, i++) out.push({ start: t, min: 230, mean: 235, max: i === 300 ? peak : 240 });
          return { [msg.statistic_ids[0]]: out };
        },
      };
      document.getElementById("root").appendChild(el);
      await new Promise((r) => setTimeout(r, 200));
    },
    { type, config, peak, P },
  );
  return { page, text: (sel) => page.evaluate((s) => document.querySelector("#root > *").shadowRoot.querySelector(s)?.textContent.trim() ?? null, sel) };
};
const skip = !browser && "no Chromium";

test("one line while all is well, open with an excursion, hidden with show_voltage: false", { skip }, async () => {
  const quiet = await open("zlinky-card", {}, 240);
  assert.match(await quiet.text(".volt"), /230 to 240 V over 30 days/);
  assert.equal(await quiet.text(".vchart"), null);
  assert.equal(await quiet.text(".st"), "Low load");
  await quiet.page.close();
  const peak = await open("zlinky-card", {}, 253.4);
  assert.equal(await peak.text(".st"), "1 excursion in 30 days");
  // Never "253 V" for what is past 253 V
  assert.match(await peak.text(".vout"), /Peak at 254 V/);
  await peak.page.close();
  const off = await open("zlinky-card", { show_voltage: false }, 255);
  assert.equal(await off.text(".volt"), null);
  assert.equal(await off.text(".st"), "Low load");
  assert.equal(await off.page.evaluate(() => window.asked), 0);
  await off.page.close();
  const mini = await open("zlinky-mini-card", {}, 255);
  assert.match(await mini.text(".vchip"), /255 V · /);
  await mini.page.close();
});

test("a day opens and closes; the record copied holds the excursion, its slot and what it is worth", { skip }, async () => {
  const { page, text } = await open("zlinky-card", {}, 255);
  const click = (sel) => page.evaluate((s) => document.querySelector("#root > *").shadowRoot.querySelector(s).click(), sel);
  await click(".vday:has(b.hi)");
  assert.match(await text(".volt"), /Lowest.*230 V.*Highest.*255 V/);
  await click(".vdhead .vbtn");
  assert.equal(await text(".vdhead"), null);
  const copied = await page.evaluate(() => document.querySelector("#root > *")._voltText());
  assert.match(copied, /Limits: 207 to 253 V[\s\S]*from .* to .* : Peak at 255 V \(\+2 V\)[\s\S]*not the 10-minute averages/);
  await click('[data-action="volt"]');
  assert.equal(await text(".vchart"), null);
  await page.close();
});

for (const type of ["zlinky-card", "zlinky-mini-card"])
  test(`${type}: a hundred updates of the house ask, draw and move nothing`, { skip }, async () => {
    const { page } = await open(type, {}, 255);
    const r = await page.evaluate(async (P) => {
      const el = document.querySelector("#root > *");
      const frame = () => new Promise(requestAnimationFrame);
      window.scrollTo(0, 1e6);
      await frame();
      const before = { y: window.scrollY, h: el.offsetHeight, asked: window.asked };
      let nodes = 0;
      new MutationObserver((l) => (nodes += l.length)).observe(el.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true });
      const push = (id, state) => (el.hass = { ...el._hass, states: { ...el._hass.states, [id]: { ...el._hass.states[id], entity_id: id, state, attributes: el._hass.states[id]?.attributes || {} } } });
      for (let i = 0; i < 100; i++) push("sensor.elsewhere", String(i));
      await frame();
      const still = nodes;
      push(`${P}puissance_apparente`, "1720");
      await frame();
      await frame();
      return { scrolled: before.y > 0, still, drawn: nodes > still, moved: window.scrollY - before.y, grown: el.offsetHeight - before.h, asked: window.asked - before.asked };
    }, P);
    assert.deepEqual(r, { scrolled: true, still: 0, drawn: true, moved: 0, grown: 0, asked: 0 });
    await page.close();
  });
