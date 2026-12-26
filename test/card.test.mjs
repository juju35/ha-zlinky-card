import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCard } from "./load.mjs";
import { readFileSync } from "node:fs";
import { source } from "./source.mjs";

const { ZlinkyCard, ZlinkyMiniCard, zlFindDevice, zlSpark, zlMorph, ZlI18n, zlLang, zlNum, zlMoney, zlCompare, zlHcRanges, zlPeriod, zlTierOf, zlBillingDay, zlBillingPeriod, zlMonthProgress, customElements } = loadCard("zlinky-card.js", [
  "zlBillingDay", "zlBillingPeriod", "zlMonthProgress",
  "ZlinkyCard",
  "ZlinkyMiniCard",
  "zlFindDevice",
  "zlSpark",
  "zlMorph",
  "ZlI18n",
  "zlLang",
  "zlNum",
  "zlMoney",
  "zlCompare",
  "zlHcRanges",
  "zlPeriod",
  "zlTierOf",
]);

const st = (state, attributes = {}) => ({ state, attributes });

// The entities ZHA creates for a ZLinky_TIC (single-phase, Base), with French entity IDs.
function zhaHass({ extra = {}, callWS } = {}) {
  const p = "sensor.lixee_zlinky_tic_";
  const states = {
    [`${p}consommation`]: st("25155.049", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${p}consommation_partie_1`]: st("25155.049", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${p}consommation_partie_2`]: st("0.0", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${p}summation_received`]: st("0.0", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${p}puissance`]: st("314.0", { device_class: "power", unit_of_measurement: "W" }),
    [`${p}puissance_phase_b`]: st("1706.0", { device_class: "power", unit_of_measurement: "W" }),
    [`${p}puissance_totale`]: st("4760.0", { device_class: "power", unit_of_measurement: "W" }),
    [`${p}puissance_apparente`]: st("440.0", { device_class: "apparent_power", unit_of_measurement: "VA" }),
    [`${p}courant`]: st("2.0", { device_class: "current", unit_of_measurement: "A" }),
    [`${p}courant_phase_b`]: st("0.0", { device_class: "current", unit_of_measurement: "A" }),
    [`${p}tension`]: st("239.0", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${p}tension_phase_b`]: st("0.0", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${p}tension_phase_c`]: st("0.0", { device_class: "voltage", unit_of_measurement: "V" }),
    "sensor.other_power": st("12", { device_class: "power", unit_of_measurement: "W" }),
    ...extra,
  };
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: id.startsWith(p) ? "z1" : "o1" };
  return {
    language: "fr",
    states,
    entities,
    devices: { o1: { name: "Plug", model: "Smart plug" }, z1: { name: "LiXee ZLinky_TIC", manufacturer: "LiXee", model: "ZLinky_TIC" } },
    callWS: callWS || (() => Promise.resolve({})),
  };
}

function make(Card, hass, config = {}) {
  const card = new Card();
  card.setConfig(config);
  card.hass = hass;
  return card;
}

test("finds the ZLinky device and its entities (ZHA, French IDs)", () => {
  const hass = zhaHass();
  assert.equal(zlFindDevice(hass), "z1");
  assert.deepEqual({ ...ZlinkyCard.getStubConfig(hass) }, { device_id: "z1" });
  const card = make(ZlinkyCard, hass);
  const ent = card._resolve().ent;
  const p = "sensor.lixee_zlinky_tic_";
  assert.equal(ent.energy, `${p}consommation`);
  assert.equal(ent.power, `${p}puissance`);
  assert.equal(ent.apparent_power, `${p}puissance_apparente`);
  assert.equal(ent.current, `${p}courant`);
  assert.equal(ent.voltage, `${p}tension`);
  assert.equal(ent.current_b, `${p}courant_phase_b`);
  assert.equal(ent.voltage_c, `${p}tension_phase_c`);
  assert.equal(ent.tier1, `${p}consommation_partie_1`);
  assert.equal(ent.tier2, `${p}consommation_partie_2`);
  assert.equal(ent.injection, `${p}summation_received`);
});

test("finds Zigbee2MQTT TIC entities", () => {
  const z = "sensor.zlinky_";
  const states = {
    [`${z}east`]: st("1200", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}easf01`]: st("800", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}easf02`]: st("400", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}sinsts`]: st("1.2", { device_class: "apparent_power", unit_of_measurement: "kVA" }),
    [`${z}irms1`]: st("5", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}urms1`]: st("231", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${z}ltarf`]: st("HEURE CREUSE"),
  };
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "m1" };
  const hass = { language: "en", states, entities, devices: { m1: { name: "Linky", model: "ZLinky_TIC" } } };
  const card = make(ZlinkyCard, hass);
  const { ent } = card._resolve();
  assert.equal(ent.energy, `${z}east`);
  assert.equal(ent.tier1, `${z}easf01`);
  assert.equal(ent.apparent_power, `${z}sinsts`);
  assert.equal(ent.current, `${z}irms1`);
  assert.equal(ent.voltage, `${z}urms1`);
  assert.equal(ent.tariff, `${z}ltarf`);
  const html = card.shadowRoot.innerHTML;
  // kVA reading shown in VA, both tiers listed, tariff in the subtitle.
  assert.match(html, /1[\s ,.]?200 VA/);
  assert.match(html, /Index 1/);
  assert.match(html, /Index 2/);
  // The illustrated header names the tariff period (Off-peak), the classic header keeps the meter's own label.
  // The reading is shown big in the body, not repeated in the subtitle.
  assert.match(html, /<div class="sub" title="Off-peak">Off-peak<\/div>/);
  assert.doesNotMatch(html, /VA · Off-peak/);
  assert.match(make(ZlinkyCard, hass, { illustration: false }).shadowRoot.innerHTML, /HEURE CREUSE/);
});

test("full card: live power, load gauge, single phase without phase details", () => {
  const card = make(ZlinkyCard, zhaHass());
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /440 VA/);
  assert.match(html, /314 W/);
  assert.match(html, /239 V/);
  assert.match(html, /7 % de 6 kVA souscrits/);
  assert.match(html, /Charge faible/);
  // Only one tier in use: no tier rows; phases B / C at 0 V: no phase section.
  assert.doesNotMatch(html, /Index 1/);
  assert.doesNotMatch(html, /Phases/);
  // The stray "Puissance totale" / phase B power entities are not mistaken for the live power.
  assert.doesNotMatch(html, /4[\s ]?760/);
});

test("power_unit relabels the apparent power (#65)", () => {
  const html = make(ZlinkyCard, zhaHass(), { power_unit: "W" }).shadowRoot.innerHTML;
  // The reading keeps its value, shown with the custom unit on the value and the drawn meter (P. APP).
  assert.match(html, /440 W/);
  assert.doesNotMatch(html, /440 VA/);
});

test("load level follows the subscribed power", () => {
  const hass = zhaHass();
  hass.states["sensor.lixee_zlinky_tic_puissance_apparente"] = st("5400", { device_class: "apparent_power", unit_of_measurement: "VA" });
  const html = make(ZlinkyCard, hass, { subscribed_power: 6 }).shadowRoot.innerHTML;
  assert.match(html, /90 %/);
  assert.match(html, /Charge élevée/);
});

test("three-phase meter shows the phase section", () => {
  const hass = zhaHass();
  hass.states["sensor.lixee_zlinky_tic_tension_phase_b"] = st("231", { device_class: "voltage", unit_of_measurement: "V" });
  const html = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /Phases/);
  assert.match(html, /L3/);
});

test("offline when the meter entities are unavailable", () => {
  const hass = zhaHass();
  for (const id of Object.keys(hass.states)) if (id.includes("zlinky")) hass.states[id] = st("unavailable");
  const html = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /Offline/);
});

test("statistics: today / yesterday / month with cost, and the 24 h curve", async () => {
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistic_during_period") {
      const v = { day: msg.calendar.offset === 0 ? 4.2 : 9.8, month: 210 }[msg.calendar.period];
      return Promise.resolve({ change: v });
    }
    const now = Date.now();
    return Promise.resolve({ [msg.statistic_ids[0]]: [{ start: now - 600000, mean: 300 }, { start: now - 300000, mean: 1500 }] });
  };
  const card = make(ZlinkyCard, zhaHass({ callWS }), { price: 0.2 });
  await new Promise((r) => setTimeout(r, 10));
  const html = card.shadowRoot.innerHTML;
  // Today, yesterday, this month, plus this week and last month for the cost section.
  assert.equal(calls.filter((c) => c.type === "recorder/statistic_during_period").length, 5);
  assert.equal(calls.find((c) => c.type === "recorder/statistics_during_period").statistic_ids[0], "sensor.lixee_zlinky_tic_puissance_apparente");
  assert.match(html, /Aujourd&#39;hui|Aujourd'hui/);
  assert.match(html, /4,2/);
  assert.match(html, /9,8/);
  assert.match(html, /210/);
  assert.match(html, /0,84/);
  assert.match(html, /class="spark"/);
  assert.match(html, /max 1[\s ]?500 VA/);
  // Not fetched again on the next state update.
  card.hass = zhaHass({ callWS });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.length, 6);
});

test("show_graph: false skips the 24 h curve query but keeps the tiles", async () => {
  const calls = [];
  const callWS = (msg) => { calls.push(msg); return Promise.resolve({ change: 1 }); };
  make(ZlinkyCard, zhaHass({ callWS }), { show_graph: false });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistic_during_period").length, 3);
  assert.equal(calls.filter((c) => c.type === "recorder/statistics_during_period").length, 0);
});

test("mini card fetches the 24 h curve only once unfolded", async () => {
  const calls = [];
  const callWS = (msg) => { calls.push(msg); return Promise.resolve(msg.statistic_ids ? {} : { change: 1 }); };
  const card = make(ZlinkyMiniCard, zhaHass({ callWS }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistics_during_period").length, 0);
  card._setZoom(true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistics_during_period").length, 1);
});

test("a failed stats fetch retries after 30 s instead of the full refresh window", async () => {
  const callWS = () => Promise.reject(new Error("recorder down"));
  const card = make(ZlinkyCard, zhaHass({ callWS }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(card._stats.today, null);
  // _statsAt was backdated so the fetch is stale again in ~30 s, not in 5 min.
  const age = Date.now() - card._statsAt;
  assert.ok(age >= 5 * 60000 - 30000 - 1000, `stats age ${age} ms`);
});

test("the main readout is a plain span when no power entity is resolved", () => {
  const hass = zhaHass();
  for (const id of Object.keys(hass.states)) {
    if (/puissance/.test(id)) { delete hass.states[id]; delete hass.entities[id]; }
  }
  const card = make(ZlinkyCard, hass);
  assert.match(card.shadowRoot.innerHTML, /<span class="big">/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<button class="big"/);
  const withPower = make(ZlinkyCard, zhaHass());
  assert.match(withPower.shadowRoot.innerHTML, /<button class="big" data-more="/);
});

test("entity role matching is cached until the registry or config changes", () => {
  const card = make(ZlinkyCard, zhaHass());
  const r1 = card._resolve();
  assert.equal(card._resolve(), r1);
  card.hass = { ...card._hass };
  assert.equal(card._resolve(), r1);
  card.hass = zhaHass();
  const r2 = card._resolve();
  assert.notEqual(r2, r1);
  assert.deepEqual(r2.ent, r1.ent);
  card.setConfig({ entities: { power: "sensor.other_power" } });
  card.hass = zhaHass();
  assert.equal(card._resolve().ent.power, "sensor.other_power");
});

test("mini card: compact, unfolds with the detail button", () => {
  const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  assert.match(card.shadowRoot.innerHTML, /class="mini"/);
  assert.match(card.shadowRoot.innerHTML, /data-action="zoom"/);
  assert.equal(card.getGridOptions().columns, 6);
  card._setZoom(true);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="mini"/);
  assert.equal(card.getGridOptions().columns, 12);
  const noZoom = make(ZlinkyMiniCard, zhaHass(), { zoom: false });
  assert.doesNotMatch(noZoom.shadowRoot.innerHTML, /data-action="zoom"/);
});

test("mini card: a tap elsewhere folds it (pointer, for iOS), not a tap on the card or in a dialog", () => {
  const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  const at = (...path) => ({ composedPath: () => path });
  card._setZoom(true);
  card._outside.tap(at(card));
  assert.equal(card._zoomed, true);
  card._outside.tap(at({ localName: "ha-more-info-dialog" }));
  assert.equal(card._zoomed, true);
  card._outside.tap(at({ localName: "div" }));
  assert.equal(card._zoomed, false);
});

test("escapes user text and registers the cards", () => {
  const html = make(ZlinkyCard, zhaHass(), { name: "<b>x</b>" }).shadowRoot.innerHTML;
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.ok(customElements.get("zlinky-card"));
  assert.ok(customElements.get("zlinky-mini-card"));
  assert.ok(customElements.get("zlinky-card-editor"));
});

test("sparkline needs at least two points", () => {
  assert.equal(zlSpark([{ t: 1, v: 2 }]), "");
  assert.match(zlSpark([{ t: 1, v: 2 }, { t: 2, v: 4 }]), /<path/);
});

test("I18N parity: every language has exactly the English keys and placeholders", () => {
  const ref = ZlI18n.en;
  const holes = (v) => (String(v).match(/\{\w+\}/g) || []).sort();
  for (const lang of ["fr", "de", "es", "sr", "sr-Latn", "it", "nl", "pt", "pl", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"]) {
    assert.ok(ZlI18n[lang], lang);
    assert.deepEqual(Object.keys(ZlI18n[lang]).sort(), Object.keys(ref).sort(), lang);
    for (const k of Object.keys(ref)) {
      assert.deepEqual(holes(ZlI18n[lang][k]), holes(ref[k]), `${lang}.${k}`);
      assert.ok(String(ZlI18n[lang][k]).trim(), `${lang}.${k} is empty`);
    }
  }
});

// Proper nouns, brands and units (Linky, ZLinky, LiXee, Tarif EDF, ZHA, kVA, kWh, VA, h, Home Assistant) are the only
// Latin words allowed in the Cyrillic dictionary; the Latin one has no Cyrillic at all.
const SR_LATIN_OK = /\b(HA Linky|PRM|Z?Linky|LiXee|Tarif EDF|ZLinky_TIC|ZHA|Zigbee2MQTT|Home Assistant|kVA|kWh|VA|h)\b|\{\w+\}/g;
test("Serbian: no Latin letters in sr (apart from names and units), no Cyrillic in sr-Latn", () => {
  for (const [k, v] of Object.entries(ZlI18n.sr)) {
    assert.doesNotMatch(v.replace(SR_LATIN_OK, ""), /[A-Za-z]/, `sr.${k}: ${v}`);
  }
  for (const [k, v] of Object.entries(ZlI18n["sr-Latn"])) assert.doesNotMatch(v, /[\u0400-\u04ff]/, `sr-Latn.${k}: ${v}`);
});

test("language resolution: full code, then its base, then English", () => {
  assert.equal(zlLang("fr-FR"), "fr");
  assert.equal(zlLang("sr-Latn"), "sr-Latn");
  assert.equal(zlLang("sr"), "sr");
  assert.equal(zlLang("pt-BR"), "pt");
  assert.equal(zlLang("ja"), "en");
  assert.equal(zlLang(undefined), "en");
  const Editor = customElements.get("zlinky-card-editor");
  for (const [code, want] of [["fr-FR", "fr"], ["sr-Latn", "sr-Latn"], ["sr", "sr"], ["pt-BR", "pt"], ["pl-PL", "pl"], ["ja", "en"]]) {
    // Home Assistant's language, no card option.
    assert.equal(make(ZlinkyCard, { ...zhaHass(), language: code })._lang(), want, `card hass ${code}`);
    const ed = new Editor();
    ed.setConfig({ type: "custom:zlinky-card" });
    ed.hass = { ...zhaHass(), language: code };
    assert.equal(ed._lang(), want, `editor hass ${code}`);
  }
  // The card option still wins over Home Assistant's language.
  assert.equal(make(ZlinkyCard, { ...zhaHass(), language: "sr-Latn" }, { language: "de" })._lang(), "de");
});

test("renders in Serbian, Cyrillic and Latin (numbers and money included)", () => {
  const cyr = make(ZlinkyCard, { ...zhaHass(), language: "sr" }).shadowRoot.innerHTML;
  assert.match(cyr, /Мало оптерећење/);
  assert.match(cyr, /од 6 kVA уговорене снаге/);
  const lat = make(ZlinkyCard, { ...zhaHass(), language: "sr-Latn" }).shadowRoot.innerHTML;
  assert.match(lat, /Malo opterećenje/);
  assert.match(lat, /od 6 kVA ugovorene snage/);
  assert.doesNotMatch(lat, /[\u0400-\u04ff]/);
  // Intl formatting in sr-Latn stays Latin.
  assert.doesNotMatch(`${zlNum("sr-Latn", 1234.5, 1)} ${zlMoney("sr-Latn", 12.5, "RSD")}`, /[\u0400-\u04ff]/);
});

test("editor: Serbian language options", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  const opts = ed._form.schema.find((s) => s.name === "language").selector.select.options;
  assert.ok(opts.some((o) => o.value === "sr" && o.label === "Српски"));
  assert.ok(opts.some((o) => o.value === "sr-Latn" && o.label === "Srpski (latinica)"));
});

test("language resolution: Italian, Dutch, Portuguese and Polish", () => {
  for (const [code, want] of [
    ["it-IT", "it"],
    ["nl-BE", "nl"],
    ["pt", "pt"],
    ["pt-BR", "pt"],
    ["pl-PL", "pl"],
    ["sr-Latn", "sr-Latn"],
    ["ja", "en"],
  ]) {
    assert.equal(zlLang(code), want, code);
  }
});

test("editor: Italian, Dutch, Portuguese and Polish language options", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  const opts = ed._form.schema.find((s) => s.name === "language").selector.select.options;
  for (const [value, label] of [["it", "Italiano"], ["nl", "Nederlands"], ["pt", "Português (Portugal)"], ["pl", "Polski"]]) {
    assert.ok(opts.some((o) => o.value === value && o.label === label), value);
  }
  // Every option has a dictionary, and every dictionary an option.
  assert.deepEqual([...opts.map((o) => o.value)].sort(), [...Object.keys(ZlI18n)].sort());
});

test("renders in Italian, Dutch, Portuguese and Polish", () => {
  const html = (language) => make(ZlinkyCard, zhaHass(), { language }).shadowRoot.innerHTML;
  assert.match(html("it"), /Ultime 24 h|Carico basso/);
  assert.match(html("nl"), /Laatste 24 u|Lage belasting/);
  assert.match(html("pt"), /Últimas 24 h|Carga baixa/);
  assert.match(html("pl"), /Ostatnie 24 h|Małe obciążenie/);
});

test("Intl formatting follows Home Assistant's full locale when it matches the card language", () => {
  const fmt = (hass, config = {}) => make(ZlinkyCard, { ...zhaHass(), ...hass }, config)._fmtLang();
  // A bare `pt` is European Portuguese: 2,38 € and 18 343, not the Brazilian € 2,38 and 18.343.
  assert.equal(fmt({ language: "pt" }), "pt-PT");
  assert.equal(zlMoney(fmt({ language: "pt" }), 2.38, "EUR").replace(/\s/g, " "), "2,38 €");
  // Romanian, Hungarian and Ukrainian get the € sign too, not Intl's default "EUR" code.
  for (const language of ["ro", "hu", "uk"]) {
    assert.equal(zlMoney(fmt({ language }), 2.38, "EUR").replace(/\s/g, " "), "2,38 €");
  }
  assert.equal(zlNum(fmt({ language: "pt" }), 18343, 0).replace(/\s/g, " "), "18 343");
  // HA's full locale is used when its base is the card language.
  assert.equal(fmt({ language: "pt-BR" }), "pt-BR");
  assert.equal(fmt({ language: "de", locale: { language: "de-CH" } }), "de-CH");
  // The card's language option still wins: a non-matching HA locale is ignored.
  assert.equal(fmt({ language: "pt-BR" }, { language: "pl" }), "pl");
  assert.equal(fmt({ language: "sr" }, { language: "sr-Latn" }), "sr-Latn");
  assert.equal(fmt({ language: "sr-Latn" }, { language: "sr" }), "sr");
});

test("language resolution: Romanian to Greek (12 more languages)", () => {
  for (const [code, want] of [
    ["ro-RO", "ro"],
    ["da-DK", "da"],
    ["sv-SE", "sv"],
    ["bg-BG", "bg"],
    ["ru-RU", "ru"],
    ["uk-UA", "uk"],
    ["hu-HU", "hu"],
    ["sk-SK", "sk"],
    ["cs-CZ", "cs"],
    ["sl-SI", "sl"],
    ["lv-LV", "lv"],
    ["el-GR", "el"],
    ["sr", "sr"],
    ["sr-Latn", "sr-Latn"],
  ]) {
    assert.equal(zlLang(code), want, code);
  }
});

test("editor: Romanian to Greek language options", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  const opts = ed._form.schema.find((s) => s.name === "language").selector.select.options;
  for (const [value, label] of [
    ["ro", "Română"],
    ["da", "Dansk"],
    ["sv", "Svenska"],
    ["bg", "Български"],
    ["ru", "Русский"],
    ["uk", "Українська"],
    ["hu", "Magyar"],
    ["sk", "Slovenčina"],
    ["cs", "Čeština"],
    ["sl", "Slovenščina"],
    ["lv", "Latviešu"],
    ["el", "Ελληνικά"],
  ]) {
    assert.ok(opts.some((o) => o.value === value && o.label === label), value);
  }
});

test("renders in Romanian to Greek", () => {
  const html = (language) => make(ZlinkyCard, zhaHass(), { language }).shadowRoot.innerHTML;
  assert.match(html("ro"), /Ultimele 24 h|Sarcină redusă/, "ro");
  assert.match(html("da"), /Seneste 24 t|Lav last/, "da");
  assert.match(html("sv"), /Senaste 24 h|Låg last/, "sv");
  assert.match(html("bg"), /Последните 24 h|Нисък товар/, "bg");
  assert.match(html("ru"), /Последние 24 h|Низкая нагрузка/, "ru");
  assert.match(html("uk"), /Останні 24 h|Низьке навантаження/, "uk");
  assert.match(html("hu"), /Elmúlt 24 h|Kis terhelés/, "hu");
  assert.match(html("sk"), /Posledných 24 h|Nízka záťaž/, "sk");
  assert.match(html("cs"), /Posledních 24 h|Nízké zatížení/, "cs");
  assert.match(html("sl"), /Zadnjih 24 h|Nizka obremenitev/, "sl");
  assert.match(html("lv"), /Pēdējās 24 h|Zema slodze/, "lv");
  assert.match(html("el"), /Τελευταίες 24 h|Χαμηλό φορτίο/, "el");
});

test("renders in German and Spanish", () => {
  assert.match(make(ZlinkyCard, zhaHass(), { language: "de" }).shadowRoot.innerHTML, /Letzte 24 h|Geringe Last/);
  assert.match(make(ZlinkyCard, zhaHass(), { language: "es" }).shadowRoot.innerHTML, /Últimas 24 h|Carga baja/);
});

test("finds Zigbee2MQTT entities carrying Home Assistant's _2 de-duplication suffix", () => {
  const z = "sensor.zlinky_";
  const states = {
    [`${z}east_2`]: st("1200", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}easf01_2`]: st("800", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}sinsts_2`]: st("1.2", { device_class: "apparent_power", unit_of_measurement: "kVA" }),
    [`${z}irms1_2`]: st("5", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}irms2_2`]: st("3", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}urms1_2`]: st("231", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${z}power_3`]: st("900", { device_class: "power", unit_of_measurement: "W" }),
  };
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "m1" };
  const hass = { language: "en", states, entities, devices: { m1: { name: "Linky", model: "ZLinky_TIC" } } };
  const card = make(ZlinkyCard, hass);
  const { ent } = card._resolve();
  assert.equal(ent.energy, `${z}east_2`);
  assert.equal(ent.tier1, `${z}easf01_2`);
  assert.equal(ent.apparent_power, `${z}sinsts_2`);
  assert.equal(ent.current, `${z}irms1_2`);
  assert.equal(ent.current_b, `${z}irms2_2`);
  assert.equal(ent.voltage, `${z}urms1_2`);
  assert.equal(ent.power, `${z}power_3`);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Offline/);
});

test("an entity whose state appears after the first resolve is picked up", () => {
  const hass = zhaHass();
  const id = "sensor.lixee_zlinky_tic_puissance_apparente";
  const saved = hass.states[id];
  delete hass.states[id];
  const card = make(ZlinkyCard, hass);
  assert.notEqual(card._resolve().ent.apparent_power, id);
  // Same registry object, the state now exists (HA finished starting).
  card.hass = { ...hass, states: { ...hass.states, [id]: saved } };
  assert.equal(card._resolve().ent.apparent_power, id);
});

test("the ZLinky device lookup is memoized per device registry object", () => {
  const hass = zhaHass();
  let scans = 0;
  const devices = new Proxy(hass.devices, { ownKeys: (t) => { scans++; return Reflect.ownKeys(t); } });
  const h = { ...hass, devices };
  assert.equal(zlFindDevice(h), "z1");
  assert.equal(zlFindDevice({ ...h }), "z1");
  assert.equal(scans, 1);
});

test("a partial stats failure keeps the previous values instead of dashes", async () => {
  let fail = false;
  const callWS = (msg) => {
    if (msg.type === "recorder/statistics_during_period") return Promise.resolve({});
    if (fail && msg.calendar.offset === -1) return Promise.reject(new Error("timeout"));
    return Promise.resolve({ change: msg.calendar.offset === -1 ? 9.8 : 4.2 });
  };
  const card = make(ZlinkyCard, zhaHass({ callWS }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(card._stats.yesterday, 9.8);
  fail = true;
  card._statsAt = 0;
  card.hass = zhaHass({ callWS });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(card._stats.yesterday, 9.8);
  assert.equal(card._stats.today, 4.2);
});

test("a stats reply for a previous config is ignored", async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    return calls.length <= 4 ? gate.then(() => ({ change: 111 })) : Promise.resolve({ change: 2 });
  };
  const card = make(ZlinkyCard, zhaHass({ callWS }));
  card.setConfig({ entities: { energy: "sensor.lixee_zlinky_tic_consommation_partie_1" } });
  release();
  await new Promise((r) => setTimeout(r, 10));
  assert.notEqual(card._stats.today, 111);
  assert.equal(card._stats.today, 2);
  assert.ok(calls.slice(4).some((c) => c.statistic_id === "sensor.lixee_zlinky_tic_consommation_partie_1"));
});

// Minimal DOM nodes, enough for zlMorph.
class FakeNode {
  constructor(name, attrs = {}, kids = [], text = null) {
    this.nodeName = name;
    this.nodeType = name === "#text" ? 3 : 1;
    this.nodeValue = text;
    this.attrs = { ...attrs };
    this.childNodes = [];
    for (const k of kids) this.appendChild(k);
  }
  get localName() { return this.nodeType === 1 ? this.nodeName.toLowerCase() : undefined; }
  get attributes() { return Object.entries(this.attrs).map(([name, value]) => ({ name, value })); }
  hasAttribute(n) { return n in this.attrs; }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  setAttribute(n, v) { this.attrs[n] = v; }
  removeAttribute(n) { delete this.attrs[n]; }
  appendChild(n) { n.parent?.removeChild(n); n.parent = this; this.childNodes.push(n); return n; }
  removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); n.parent = null; return n; }
  replaceChild(n, old) { n.parent?.removeChild(n); this.childNodes[this.childNodes.indexOf(old)] = n; n.parent = this; old.parent = null; return old; }
}
const txt = (v) => new FakeNode("#text", {}, [], v);

test("re-renders patch the DOM in place (meter and gauge nodes are kept)", () => {
  const picture = new FakeNode("DIV", { class: "picture live", style: "--zl-blink:2.00s" }, [txt("300 VA")]);
  const fill = new FakeNode("DIV", { class: "fill", style: "width:5%" });
  const chip = new FakeNode("BUTTON", { class: "chip" });
  const root = new FakeNode("ROOT", {}, [picture, fill, chip]);
  const next = new FakeNode("ROOT", {}, [
    new FakeNode("DIV", { class: "picture live", style: "--zl-blink:1.00s" }, [txt("4 200 VA")]),
    new FakeNode("DIV", { class: "fill", style: "width:70%" }),
    new FakeNode("SPAN", { class: "chip" }),
  ]);
  zlMorph(root, next);
  assert.equal(root.childNodes[0], picture);
  assert.equal(picture.attrs.style, "--zl-blink:1.00s");
  assert.equal(picture.childNodes[0].nodeValue, "4 200 VA");
  assert.equal(root.childNodes[1], fill);
  assert.equal(fill.attrs.style, "width:70%");
  assert.equal(root.childNodes[2].nodeName, "SPAN");
  zlMorph(root, new FakeNode("ROOT", {}, [new FakeNode("DIV", { class: "picture" })]));
  assert.equal(root.childNodes.length, 1);
  assert.equal(root.childNodes[0], picture);
  assert.deepEqual(picture.attrs, { class: "picture" });
  assert.equal(picture.childNodes.length, 0);
});

// Every leaf field of the editor schema, grids and expandables flattened.
function schemaLeaves(schema) {
  return schema.flatMap((s) => (s.schema ? schemaLeaves(s.schema) : [s]));
}

test("editor: every field has a translated label, and the device field its helper", () => {
  const Editor = customElements.get("zlinky-card-editor");
  for (const lang of ["en", "fr", "de", "es", "sr", "sr-Latn", "it", "nl", "pt", "pl", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"]) {
    for (const type of ["custom:zlinky-card", "custom:zlinky-mini-card"]) {
      const ed = new Editor();
      ed.setConfig({ type, language: lang });
      ed.hass = zhaHass();
      for (const s of schemaLeaves(ed._form.schema)) {
        const label = ed._form.computeLabel(s);
        assert.ok(label && !/^(ed|en)_/.test(label), `${lang} ${type} ${s.name}: ${label}`);
      }
      const helper = ed._form.computeHelper({ name: "device_id" });
      assert.ok(helper && !/^ed_/.test(helper), `${lang} device_id helper: ${helper}`);
    }
  }
});

test("mini card: show_stats: false hides today's line and skips the recorder query", async () => {
  const calls = [];
  const callWS = (msg) => { calls.push(msg); return Promise.resolve(msg.statistic_ids ? {} : { change: 2 }); };
  const card = make(ZlinkyMiniCard, zhaHass({ callWS }), { language: "en", show_stats: false });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.length, 0);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /mdi:calendar-today/);
  // Unfolded, the 24 h curve is still fetched since show_graph is on.
  card._setZoom(true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistics_during_period").length, 1);
});

test("mini card: today's line is shown by default", async () => {
  const callWS = (msg) => Promise.resolve(msg.statistic_ids ? {} : { change: 2 });
  const card = make(ZlinkyMiniCard, zhaHass({ callWS }), { language: "en" });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(card.shadowRoot.innerHTML, /mdi:calendar-today/);
});

test("full card: show_stats: false still fetches the 24 h curve and shows no tiles", async () => {
  const calls = [];
  const callWS = (msg) => { calls.push(msg); return Promise.resolve(msg.statistic_ids ? {} : { change: 2 }); };
  const card = make(ZlinkyCard, zhaHass({ callWS }), { show_stats: false });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistics_during_period").length, 1);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="tile"/);
});

test("mini card: turning show_stats back on fetches today's consumption", async () => {
  const calls = [];
  const callWS = (msg) => { calls.push(msg); return Promise.resolve(msg.statistic_ids ? {} : { change: 2 }); };
  const card = make(ZlinkyMiniCard, zhaHass({ callWS }), { language: "en", show_stats: false });
  await new Promise((r) => setTimeout(r, 10));
  card.setConfig({ language: "en", show_stats: true });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "recorder/statistic_during_period").length, 3);
  assert.match(card.shadowRoot.innerHTML, /mdi:calendar-today/);
});

// A custom element (ha-icon) draws its own content: the template never has it, so a re-render must not strip it.
test("re-renders keep what a custom element drew, but still update its attributes", () => {
  const svg = new FakeNode("svg", {});
  const icon = new FakeNode("HA-ICON", { icon: "mdi:arrow-expand" }, [svg]);
  const root = new FakeNode("ROOT", {}, [new FakeNode("BUTTON", { class: "zoom" }, [icon])]);
  zlMorph(root, new FakeNode("ROOT", {}, [new FakeNode("BUTTON", { class: "zoom" }, [new FakeNode("HA-ICON", { icon: "mdi:arrow-collapse" })])]));
  assert.equal(root.childNodes[0].childNodes[0], icon);
  assert.equal(icon.attrs.icon, "mdi:arrow-collapse");
  assert.deepEqual(icon.childNodes, [svg]);
});

test("re-renders still patch the children a custom element gets from the template (ha-card)", () => {
  const val = new FakeNode("SPAN", { class: "val" }, [txt("300 VA")]);
  const card = new FakeNode("HA-CARD", {}, [val, new FakeNode("DIV", { class: "old" })]);
  const root = new FakeNode("ROOT", {}, [card]);
  zlMorph(root, new FakeNode("ROOT", {}, [new FakeNode("HA-CARD", {}, [new FakeNode("SPAN", { class: "val" }, [txt("4 200 VA")])])]));
  assert.equal(root.childNodes[0], card);
  assert.equal(card.childNodes.length, 1);
  assert.equal(val.childNodes[0].nodeValue, "4 200 VA");
});

// WCAG 2.x relative luminance / contrast ratio, and CSS color-mix(in srgb, A p%, B) on opaque colors.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixRgb = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));
const lum = (c) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
// Home Assistant's default themes (and the README screenshots' tile background, #ececec).
const THEMES = {
  light: { text: "#212121", card: "#ffffff", tiles: ["#e5e5e5", "#ececec"] },
  dark: { text: "#e1e1e1", card: "#1c1c1c", tiles: ["#282828"] },
};
const LOAD = { low: "#43a047", mid: "#ffa600", high: "#db4437", off: "#9e9e9e" };
function cardCss() {
  return make(ZlinkyCard, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
}
function mixShare(css, re) {
  const m = css.match(re);
  assert.ok(m, `${re} not found in the card styles`);
  return Number(m[1]) / 100;
}

test("contrast: the tiles' cost text reaches 4.5:1 in light and dark themes", () => {
  const css = cardCss();
  assert.match(css, /\.tc \{[^}]*color: var\(--zl-green\)/);
  const p = mixShare(css, /--zl-green: color-mix\(in srgb, #9ab00f (\d+)%, var\(--primary-text-color/);
  for (const t of Object.values(THEMES)) {
    const fg = mixRgb(rgb("#9ab00f"), rgb(t.text), p);
    for (const bg of t.tiles) assert.ok(contrast(fg, rgb(bg)) >= 4.5, `${contrast(fg, rgb(bg)).toFixed(2)}:1 on ${bg}`);
  }
});

test("contrast: the status pill text reaches 4.5:1 for every load level, light and dark", () => {
  const css = cardCss();
  const st = css.match(/\.st \{[^}]*\}/)[0];
  const m = st.match(/color: color-mix\(in srgb, var\(--zl-color\) (\d+)%, var\(--primary-text-color/);
  const p = m ? Number(m[1]) / 100 : 1; // a plain var(--zl-color) is the load color itself
  for (const t of Object.values(THEMES)) {
    for (const [level, c] of Object.entries(LOAD)) {
      const fg = mixRgb(rgb(c), rgb(t.text), p);
      const bg = mixRgb(rgb(c), rgb(t.card), 0.15); // the pill's 15% tint over the card
      assert.ok(contrast(fg, bg) >= 4.5, `${level}: ${contrast(fg, bg).toFixed(2)}:1`);
    }
  }
});

test("prefers-reduced-motion also stops the load gauges' width transition", () => {
  const css = cardCss();
  const block = css.match(/@media \(prefers-reduced-motion: reduce\) \{(.*?\})\s*\}/);
  assert.ok(block, "no reduced-motion block");
  assert.match(block[1], /\.picture \*[^}]*animation: none/);
  assert.match(block[1], /\.fill \{[^}]*transition: none/);
});

// ── Review pass 9 ────────────────────────────────────────────────────────────

// The ZLinky device with only sensors the card does not use (link quality, RSSI): wrong device or unexpected naming.
function noRoleHass(withStates = true) {
  const ids = ["sensor.lixee_zlinky_tic_rssi", "sensor.lixee_zlinky_tic_lqi"];
  const states = {};
  const entities = {};
  for (const id of ids) {
    entities[id] = { entity_id: id, device_id: "z1" };
    if (withStates) states[id] = st("-60", { device_class: "signal_strength", unit_of_measurement: "dBm" });
  }
  return { language: "en", states, entities, devices: { z1: { name: "LiXee ZLinky_TIC", model: "ZLinky_TIC" } } };
}

test("a ZLinky without any recognised sensor says so instead of showing Offline", () => {
  for (const Card of [ZlinkyCard, ZlinkyMiniCard]) {
    const html = make(Card, noRoleHass()).shadowRoot.innerHTML;
    assert.doesNotMatch(html, /Offline/);
    assert.match(html, /No ZLinky sensor found/);
    // It points at the editor section where the entities can be set by hand.
    assert.match(html, /Entities \(advanced\)/);
  }
  // Translated, like the rest of the card.
  assert.match(make(ZlinkyCard, { ...noRoleHass(), language: "fr" }).shadowRoot.innerHTML, /Entités \(avancé\)/);
});

test("a ZLinky whose sensors have no state yet (integration still starting) is still Offline, not 'no sensor'", () => {
  const html = make(ZlinkyCard, noRoleHass(false)).shadowRoot.innerHTML;
  assert.match(html, /Offline/);
  assert.doesNotMatch(html, /No ZLinky sensor found/);
  // Once the sensors get their state and none is a meter reading, the card says so (re-rendered, not stuck on Offline).
  const card = make(ZlinkyCard, noRoleHass(false));
  card.hass = noRoleHass(true);
  assert.match(card.shadowRoot.innerHTML, /No ZLinky sensor found/);
  // And a recognised meter with every entity unavailable stays Offline too.
  const hass = zhaHass();
  for (const id of Object.keys(hass.states)) if (id.includes("zlinky")) hass.states[id] = st("unavailable");
  assert.doesNotMatch(make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML, /No ZLinky sensor found/);
});

test("the 24 h section title keeps the hour symbol in lower case (no 'LAST 24 H')", async () => {
  const callWS = (msg) => {
    if (msg.type === "recorder/statistic_during_period") return Promise.resolve({ change: 1 });
    const now = Date.now();
    return Promise.resolve({ [msg.statistic_ids[0]]: [{ start: now - 600000, mean: 300 }, { start: now - 300000, mean: 1500 }] });
  };
  for (const [language, unit] of [["en", "h"], ["pl", "h"], ["sr-Latn", "h"], ["nl", "u"]]) {
    const card = make(ZlinkyCard, zhaHass({ callWS }), { language });
    await new Promise((r) => setTimeout(r, 10));
    assert.match(card.shadowRoot.innerHTML, new RegExp(`24 <span class="unit">${unit}</span>`), language);
  }
  assert.match(cardCss(), /\.section-title \.unit \{ text-transform: none; \}/);
});

test("editor: the icon field says it replaces the meter illustration, in every language", () => {
  const Editor = customElements.get("zlinky-card-editor");
  for (const lang of Object.keys(ZlI18n)) {
    const ed = new Editor();
    ed.setConfig({ type: "custom:zlinky-card", language: lang });
    ed.hass = zhaHass();
    const helper = ed._form.computeHelper({ name: "icon" });
    assert.ok(helper && !/^ed_/.test(helper), `${lang}: ${helper}`);
  }
  assert.match(ZlI18n.en.ed_icon_helper, /illustration/);
});

// The CSS rules of a selector, as written in the card's <style> (several blocks are merged).
function rules(css, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...css.matchAll(new RegExp(`(?:^|[}>;])\\s*${esc} \\{([^}]*)\\}`, "g"))].map((m) => m[1]).join(";");
}

test("focus ring: the generic button rule does not square off the round detail button and chips", () => {
  const css = cardCss();
  assert.doesNotMatch(rules(css, "button:focus-visible"), /border-radius/);
  assert.match(rules(css, ".zoom"), /border-radius: 50%/);
  assert.match(rules(css, ".chip"), /border-radius: 12px/);
});

test("cost rows are flush with the card", () => {
  const css = cardCss();
  assert.match(rules(css, ".section > .row"), /padding: 2px 0/);
});

test("narrow header: the title keeps ~4 characters, the pill shrinks and turns into its dot, buttons never shrink", () => {
  const css = cardCss();
  assert.match(rules(css, "ha-card"), /container-type: inline-size/);
  const titles = rules(css, ".titles");
  assert.match(titles, /min-width: [4-6]ch/);
  const pill = rules(css, ".st");
  assert.match(pill, /flex: none/);
  assert.match(pill, /min-width: 0/);
  assert.match(pill, /max-width: 100%/);
  assert.match(rules(css, ".trow .name"), /flex: 0 1 auto; min-width: 0/);
  assert.match(rules(css, ".zoom"), /flex: none/);
  assert.match(css, /@container \(max-width: \d+px\) \{[^@]*\.stt \{ display: none; \}/);
  // Shown as a dot only, the status stays in the tooltip and for screen readers.
  for (const Card of [ZlinkyCard, ZlinkyMiniCard]) {
    const html = make(Card, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
    assert.match(html, /<span class="st" role="img" title="Low load" aria-label="Low load">/);
  }
});

test("the status pill sits right after the title, on its row; when it does not fit there it goes under the subtitle", () => {
  const css = cardCss();
  for (const config of [{}, { illustration: false }]) {
    const html = make(ZlinkyCard, zhaHass(), { language: "en", ...config }).shadowRoot.innerHTML;
    assert.match(html, /<div class="header sub2">/);
    assert.match(html, /<div class="titles"><div class="trow"><div class="name">[^<]*<\/div><span class="st" role="img" title="Low load"[\s\S]*?<\/span><\/span><\/div><div class="sub"[^>]*>/);
  }
  assert.doesNotMatch(make(ZlinkyMiniCard, zhaHass()).shadowRoot.innerHTML, /header sub2/);
  assert.match(rules(css, ".trow"), /display: flex; align-items: center; gap: 8px/);
  // Its place is measured (zlPlacePill), never by a width tier: data-wrap puts it under the subtitle, data-dot keeps its dot
  assert.match(css, /\[data-wrap\] \.trow \{ display: contents; \} \[data-wrap\] \.titles > \.sub \{ order: 2; \}/);
  assert.match(css, /\[data-wrap\] \.titles \.st \{ order: 3;/);
  assert.match(css, /\[data-dot\] \.stt \{ display: none; \}/);
  assert.doesNotMatch(css, /@container \(max-width: \d+px\) \{ (\.banner(\.zbtn)? )?\.trow \{ display: contents/);
  // On the banner: the pill as on the sky, day and night
  assert.match(rules(css, ".banner .st"), /background: color-mix\(in srgb, var\(--zl-color\) 18%, rgba\(255,255,255,\.78\)\); color: color-mix\(in srgb, var\(--zl-color\) 45%, #0d2a45\)/);
  assert.match(rules(css, ".banner.night .st"), /background: color-mix\(in srgb, var\(--zl-color\) 30%, rgba\(8,18,38,\.55\)\); color: color-mix\(in srgb, var\(--zl-color\) 35%, #ffffff\)/);
});

test("mini card: the detail button sits in the banner's top right corner, out of the header; the picture steps aside", () => {
  for (const zoomed of [false, true]) {
    const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
    if (zoomed) card._setZoom(true);
    const html = card.shadowRoot.innerHTML;
    assert.match(html, /class="banner zl-cons zbtn"/);
    assert.match(html, new RegExp(`<\\/div><\\/div><button class="zoom" data-action="zoom"[^>]*><ha-icon icon="mdi:arrow-${zoomed ? "collapse" : "expand"}"><\\/ha-icon><\\/button><\\/div>`));
    const zoom = rules(html, ".banner > .zoom");
    assert.match(zoom, /position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px;/);
    assert.match(zoom, /background: rgba\(255,255,255,\.55\)/);
    assert.match(rules(html, ".banner.night > .zoom"), /background: rgba\(255,255,255,\.12\); box-shadow: inset 0 0 0 1px rgba\(255,255,255,\.2\)/);
    assert.match(rules(html, ".banner.zbtn .zl-scene"), /right: 26px/);
  }
  // zoom: false, no button and no room kept for it
  assert.doesNotMatch(make(ZlinkyMiniCard, zhaHass(), { zoom: false }).shadowRoot.innerHTML, /class="banner[^"]*zbtn"|<button class="zoom"/);
});

test("narrow mini card: the meter shrinks, the reading ellipsizes and today's line wraps instead of being cut", async () => {
  const callWS = (msg) => Promise.resolve(msg.statistic_ids ? {} : { change: 11.8 });
  const card = make(ZlinkyMiniCard, { ...zhaHass({ callWS }), config: { currency: "EUR" } }, { language: "en", price: 0.2 });
  await new Promise((r) => setTimeout(r, 10));
  const html = card.shadowRoot.innerHTML;
  // Each part of today's line is kept whole: the line wraps between them.
  assert.match(html, /<span class="seg">Today ·<\/span> <span class="seg">11\.8 kWh ·<\/span> <span class="seg">€2\.36<\/span>/);
  // Without a price, no cost part and no trailing separator.
  const noPrice = make(ZlinkyMiniCard, zhaHass({ callWS }), { language: "en" });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(noPrice.shadowRoot.innerHTML, /<span class="seg">11\.8 kWh<\/span><\/span>/);
  const css = html;
  assert.doesNotMatch(rules(css, ".line > span"), /nowrap/);
  assert.match(rules(css, ".big .val"), /text-overflow: ellipsis/);
  assert.match(rules(css, ".big .val"), /font-size: clamp\(/);
  assert.match(css, /@container \(max-width: \d+px\) \{[^@]*ha-card\.mini \.picture \{ width: min\(calc\(\d+px \* var\(--zl-ms, 1\)\), 36cqi\); \}/);
  // Today's line takes the full width under the meter.
  assert.match(html, /<\/div><div class="extra"><div class="line">/);
  assert.match(css, /@container \(max-width: 260px\) \{ ha-card\.mini \.content \{ grid-template-areas: "pic info" "extra extra";/);
});

test("meter_size scales the illustration via --zl-ms, default stays implicit and out-of-range clamps", () => {
  // Default: no --zl-ms, the picture keeps its base size.
  const def = make(ZlinkyCard, zhaHass()).shadowRoot.innerHTML;
  assert.doesNotMatch(def, /--zl-ms:/);
  // A percentage becomes a scale factor on the picture.
  const big = make(ZlinkyCard, zhaHass(), { meter_size: 160 }).shadowRoot.innerHTML;
  assert.match(big, /class="picture[^"]*"[^>]*style="[^"]*--zl-ms:1\.6/);
  // Below the floor and above the ceiling clamp to 0.5 and 2.5.
  assert.match(make(ZlinkyCard, zhaHass(), { meter_size: 10 }).shadowRoot.innerHTML, /--zl-ms:0\.5/);
  assert.match(make(ZlinkyCard, zhaHass(), { meter_size: 999 }).shadowRoot.innerHTML, /--zl-ms:2\.5/);
});

test("narrow full card: the tiles' unit goes under the value, and the card asks for 9 columns at least", () => {
  const css = cardCss();
  assert.match(css, /@container \(max-width: \d+px\) \{[^@]*\.tv small \{ display: block; \}/);
  assert.deepEqual({ ...make(ZlinkyCard, zhaHass()).getGridOptions() }, { columns: 12, min_columns: 9 });
  // The mini card still fits 6 columns, and unfolded it follows the full card.
  const mini = make(ZlinkyMiniCard, zhaHass());
  assert.deepEqual({ ...mini.getGridOptions() }, { columns: 6, min_columns: 6 });
  mini._setZoom(true);
  assert.deepEqual({ ...mini.getGridOptions() }, { columns: 12, min_columns: 9 });
});

test("the status pill keeps its whole label while the name has room: the name block shares the line from a zero basis", () => {
  const css = cardCss();
  // flex: 1 1 auto let the name's own width win, so "Moderate load" became "Mod…" next to a long name at 245-320 px.
  assert.match(rules(css, ".titles"), /flex: 1 1 0[;\s]/);
  assert.doesNotMatch(rules(css, ".titles"), /flex: 1 1 auto/);
  assert.match(rules(css, ".st"), /flex: none; min-width: 0; max-width: 100%/);
});

test("narrowest mini card (156 px): the dot-only pill never shrinks below its 16 px, the name keeps 4 characters", () => {
  const css = make(ZlinkyMiniCard, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
  const m = css.match(/@container \(max-width: (\d+)px\) \{([^@]*\.stt \{ display: none; \}[^@]*)\}/);
  assert.ok(m, "no container tier hides the pill text");
  assert.ok(Number(m[1]) >= 156, "the tier covers the mini card's minimum width");
  assert.match(m[2], /\.st \{[^}]*flex: none/);
  assert.match(m[2], /\.titles \{ min-width: 4ch; \}/);
});

test("in a shrink-to-fit parent the card keeps a preferred width, yet still shrinks in a 1fr 1fr grid", () => {
  // container-type: inline-size gives ha-card no intrinsic width: it fell to ~24 px in an inline-block / layout-card.
  // contain-intrinsic-inline-size (or a px min-width on the host) fixed that but also made it the card's minimum
  // width, so in a 1fr 1fr grid or a horizontal stack the card refused to shrink and overflowed its column.
  for (const [Card, w] of [[ZlinkyCard, 40], [ZlinkyMiniCard, 24.5]]) {
    const html = make(Card, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
    assert.match(rules(html, "ha-card"), /container-type: inline-size/);
    assert.doesNotMatch(html, /contain-intrinsic/);
    assert.doesNotMatch(rules(html, ":host"), /min-width: *[1-9]/);
    // Outside the size container, 10 breakable boxes: preferred width 10 boxes, minimum width one box.
    const sizer = html.match(/<div class="sizer" aria-hidden="true">((?:<i><\/i> )+)<\/div><ha-card/);
    assert.ok(sizer, "no sizer before ha-card");
    assert.equal(sizer[1].match(/<i>/g).length, 10);
    assert.match(rules(html, ".sizer"), /height: 0;.*visibility: hidden/);
    assert.match(rules(html, ".sizer i"), new RegExp(`display: inline-block; width: ${w}px`));
  }
  // Unfolded, the mini card asks for the full card's width.
  const mini = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  mini._setZoom(true);
  assert.match(rules(mini.shadowRoot.innerHTML, ".sizer i"), /width: 40px/);
});

test("keyboard zoom: the focus moves to the new detail button without scrolling the page", () => {
  const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  const calls = [];
  const fake = { focus: (...args) => calls.push(args) };
  const query = card.shadowRoot.querySelector;
  card.shadowRoot.querySelector = (sel) => (sel === ".zoom" ? fake : query.call(card.shadowRoot, sel));
  card._toggleZoom({ detail: 0 });
  assert.equal(calls.length, 1);
  assert.deepEqual({ ...calls[0][0] }, { preventScroll: true });
  // A mouse click (detail >= 1) leaves the focus where the click put it.
  card._toggleZoom({ detail: 1 });
  assert.equal(calls.length, 1);
});

test("at 245 px the header's gaps tighten so a short status label (\"Moderate load\") stays whole next to the name", () => {
  // With 10 px gaps the mini card at 245 px had 90 px for the pill: "Moderate load" (97 px) became "Moderate l…".
  const css = make(ZlinkyMiniCard, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
  const tier = css.match(/@container \(max-width: 300px\) \{(.*?)\} \}/)[1];
  assert.match(tier, /\.header \{ gap: 6px; \}/);
  // No narrower tier widens the gap again.
  for (const m of css.matchAll(/@container \(max-width: (\d+)px\) \{(.*?)\} \}/g)) {
    if (Number(m[1]) < 300) assert.doesNotMatch(m[2], /\.header \{[^}]*gap/);
  }
});

test("Tempo: today's color from the tariff period, tomorrow's from DEMAIN", () => {
  const p = "sensor.lixee_zlinky_tic_";
  const card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ptec`]: st("HPJB"), [`${p}demain`]: st("ROUG") } }));
  const ent = card._resolve().ent;
  assert.equal(ent.tariff, `${p}ptec`);
  assert.equal(ent.tomorrow, `${p}demain`);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="tempo"/);
  assert.match(html, /Aujourd/);
  assert.match(html, /Bleu/);
  assert.match(html, /Demain/);
  assert.match(html, /Rouge/);
});

test("Tempo: tomorrow not announced yet, no section outside a Tempo contract, show_tempo: false", () => {
  const p = "sensor.lixee_zlinky_tic_";
  let card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ptec`]: st("HC JW"), [`${p}demain`]: st("----") } }));
  assert.match(card.shadowRoot.innerHTML, /Blanc/);
  assert.match(card.shadowRoot.innerHTML, /Pas encore connue/);
  card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ptec`]: st("HC..") } }));
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="tempo"/);
  card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ptec`]: st("HPJR") } }), { show_tempo: false });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="tempo"/);
  // Today's color from another sensor (an RTE Tempo integration), named in English.
  card = make(ZlinkyCard, { ...zhaHass({ extra: { "sensor.rte_tempo_today": st("White") } }), language: "en" }, { entities: { tempo: "sensor.rte_tempo_today" } });
  assert.match(card.shadowRoot.innerHTML, /White/);
});

test("Zen Flex: LTARF named …_periode_tarifaire_en_cours is the tariff, NGTF is not; day type from LTARF", () => {
  const p = "sensor.lixee_zlinky_tic_";
  let card = make(ZlinkyCard, zhaHass({ extra: { [`${p}periode_tarifaire_en_cours`]: st("HC Jnormal"), [`${p}nom_calendrier_tarifaire`]: st("pointe mobile") } }));
  assert.equal(card._resolve().ent.tariff, `${p}periode_tarifaire_en_cours`);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="tempo"/);
  assert.match(html, /Éco/);
  assert.doesNotMatch(html, /Pas encore connue/);
  // NGTF alone is never taken for the tariff period.
  card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ngtf`]: st("pointe mobile") } }));
  assert.equal(card._resolve().ent.tariff, undefined);
  // Any other "H. J…" label that names no Tempo color reads as a Sobriété day.
  card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ltarf`]: st("HP Jpointe") } }));
  assert.match(card.shadowRoot.innerHTML, /Sobriété/);
  // "HP JOUR" (a peak / off-peak label) is no Zen Flex day.
  card = make(ZlinkyCard, zhaHass({ extra: { [`${p}ltarf`]: st("HP JOUR") } }));
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="tempo"/);
});

test("Zen Flex: day types from a day-type sensor (edf-zen-flex, MyElectricalData, EDF codes)", () => {
  const extra = { "sensor.edf_zen_flex_aujourdhui": st("sobriete"), "sensor.edf_zen_flex_demain": st("NON_DETERMINE") };
  let card = make(ZlinkyCard, zhaHass({ extra }), { entities: { tempo: "sensor.edf_zen_flex_aujourdhui", tomorrow: "sensor.edf_zen_flex_demain" } });
  let html = card.shadowRoot.innerHTML;
  assert.match(html, /Sobriété/);
  assert.match(html, /Pas encore connue/);
  extra["sensor.edf_zen_flex_aujourdhui"] = st("ZENF_BONIF");
  extra["sensor.edf_zen_flex_demain"] = st("ECO");
  card = make(ZlinkyCard, { ...zhaHass({ extra }), language: "en" }, { entities: { tempo: "sensor.edf_zen_flex_aujourdhui", tomorrow: "sensor.edf_zen_flex_demain" } });
  html = card.shadowRoot.innerHTML;
  assert.match(html, /Bonus/);
  assert.match(html, /Eco/);
});

// ── Price per tier ──────────────────────────────────────────────────────────
const TP = "sensor.lixee_zlinky_tic_";
const kwhState = (v) => st(String(v), { device_class: "energy", unit_of_measurement: "kWh" });
// Recorder replies per statistic id: { id: [today, yesterday, month] }.
function statsWS(table, calls = []) {
  return (msg) => {
    calls.push(msg);
    if (msg.type !== "recorder/statistic_during_period") return Promise.resolve({});
    const row = table[msg.statistic_id];
    const i = msg.calendar.period === "month" ? 2 : msg.calendar.offset === 0 ? 0 : 1;
    return Promise.resolve({ change: row ? row[i] : null });
  };
}
const tick = () => new Promise((r) => setTimeout(r, 10));
const tileCosts = (html) => [...html.matchAll(/class="tc">([^<]*)</g)].map((m) => m[1]);

test("price per tier: a flat price is unchanged and fetches no tier statistics", async () => {
  const calls = [];
  const extra = { [`${TP}consommation_partie_2`]: kwhState(1000) };
  const card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ [`${TP}consommation`]: [4.2, 9.8, 210] }, calls) }), { price: 0.2, show_cost: false });
  await tick();
  assert.equal(calls.filter((c) => c.type === "recorder/statistic_during_period").length, 3);
  assert.deepEqual(tileCosts(card.shadowRoot.innerHTML).map((x) => x.replace(/\s/g, " ")), ["0,84 €", "1,96 €", "42,00 €"]);
});

test("price per tier: off-peak / peak cost sums each tier's kWh × its price", async () => {
  const calls = [];
  const extra = { [`${TP}consommation_partie_1`]: kwhState(1000), [`${TP}consommation_partie_2`]: kwhState(2000) };
  const table = { [`${TP}consommation`]: [5, 10, 100], [`${TP}consommation_partie_1`]: [2, 4, 40], [`${TP}consommation_partie_2`]: [3, 6, 60] };
  const card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS(table, calls) }), { price: [0.1696, 0.2146], show_cost: false });
  await tick();
  assert.equal(calls.filter((c) => c.type === "recorder/statistic_during_period").length, 9);
  // 2 × 0.1696 + 3 × 0.2146 = 0.983; 4 × … = 1.966; 40 × … = 19.66 (a flat 0.1696 would give 0.85 / 1.70 / 16.96).
  assert.deepEqual(tileCosts(card.shadowRoot.innerHTML).map((x) => x.replace(/\s/g, " ")), ["0,98 €", "1,97 €", "19,66 €"]);
  // The mini card's today line uses the same cost.
  const mini = make(ZlinkyMiniCard, zhaHass({ extra, callWS: statsWS(table) }), { price: [0.1696, 0.2146] });
  await tick();
  assert.match(mini.shadowRoot.innerHTML, /0,98/);
});

test("price per tier: Tempo, 6 tiers in the TIC order", async () => {
  const extra = {}, table = { [`${TP}consommation`]: [21, 21, 21] };
  for (let n = 1; n <= 6; n++) {
    extra[`${TP}consommation_partie_${n}`] = kwhState(100 * n);
    table[`${TP}consommation_partie_${n}`] = [n, n, n];
  }
  const price = [0.1296, 0.1609, 0.1486, 0.1894, 0.1568, 0.7562];
  const card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS(table) }), { price });
  await tick();
  // 1×HCJB + 2×HPJB + 3×HCJW + 4×HPJW + 5×HCJR + 6×HPJR = 6.976.
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "6,98 €");
});

test("price per tier: a sensor as the price, alone or in the list", async () => {
  const extra = { "sensor.edf_price": st("0.25"), "sensor.edf_peak": st("0.5") };
  let card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ [`${TP}consommation`]: [4, 4, 4] }) }), { price: "sensor.edf_price" });
  await tick();
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "1,00 €");
  // The price sensor changing re-renders the cost.
  card.hass = zhaHass({ extra: { ...extra, "sensor.edf_price": st("0.5") }, callWS: statsWS({ [`${TP}consommation`]: [4, 4, 4] }) });
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "2,00 €");
  const tiers = { ...extra, [`${TP}consommation_partie_1`]: kwhState(1000), [`${TP}consommation_partie_2`]: kwhState(2000) };
  const table = { [`${TP}consommation`]: [5, 5, 5], [`${TP}consommation_partie_1`]: [2, 2, 2], [`${TP}consommation_partie_2`]: [3, 3, 3] };
  card = make(ZlinkyCard, zhaHass({ extra: tiers, callWS: statsWS(table) }), { price: [0.1, "sensor.edf_peak"] });
  await tick();
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "1,70 €");
});

test("price per tier: missing or unknown prices fall back without NaN", async () => {
  const extra = {}, table = { [`${TP}consommation`]: [6, 6, 6] };
  for (let n = 1; n <= 3; n++) {
    extra[`${TP}consommation_partie_${n}`] = kwhState(100 * n);
    table[`${TP}consommation_partie_${n}`] = [n, n, n];
  }
  // Three tiers, two prices: the third uses the last one. 1×0.1 + 2×0.2 + 3×0.2 = 1.1.
  let card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS(table) }), { price: [0.1, 0.2] });
  await tick();
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "1,10 €");
  // An unavailable sensor: the first known price; junk: the closest one before it. (1 + 2 + 3) × 0.3 = 1.8.
  card = make(ZlinkyCard, zhaHass({ extra: { ...extra, "sensor.gone": st("unavailable") }, callWS: statsWS(table) }), { price: ["sensor.gone", 0.3, "junk"] });
  await tick();
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "1,80 €");
  // A tier's statistics missing: every kWh at the current tier's price, never NaN.
  card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ ...table, [`${TP}consommation_partie_3`]: [null, null, null] }) }), { price: [0.1, 0.2, 0.3] });
  await tick();
  const costs = tileCosts(card.shadowRoot.innerHTML);
  assert.equal(costs[0].replace(/\s/g, " "), "0,60 €");
  assert.ok(costs.every((x) => !/NaN/.test(x)), costs.join(" | "));
  // No usable price at all: no cost.
  card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS(table) }), { price: ["sensor.gone", ""] });
  await tick();
  assert.deepEqual(tileCosts(card.shadowRoot.innerHTML), []);
});

test("price per tier: with the total index only, the current tier's price from the tariff period", async () => {
  // Only tier 1 in use (the other indexes at 0): no split, the tariff period picks the price.
  const extra = { [`${TP}ptec`]: st("HPJW") };
  const card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ [`${TP}consommation`]: [10, 10, 10] }) }), { price: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] });
  await tick();
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "4,00 €");
  const tierOf = (t, names) => {
    const c = make(ZlinkyCard, zhaHass({ extra: { [`${TP}ptec`]: st(t) } }), { tiers: names });
    return c._tierNow() + 1;
  };
  assert.deepEqual(["HCJB", "HPJB", "HC JW", "HP BLANC", "HCJR", "HPJR"].map((t) => tierOf(t)), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(["HC..", "HP..", "HEURE CREUSE", "HEURE PLEINE", "HN..", "PM..", "TH..", "2"].map((t) => tierOf(t)), [1, 2, 1, 2, 1, 2, 1, 2]);
  assert.equal(tierOf("Nuit", ["Jour", "Nuit"]), 2);
  // Zen Flex: Éco days on tiers 1 / 2, Sobriété days on 3 / 4, Bonus days on 5 / 6.
  assert.deepEqual(["HC Jnormal", "HP Jnormal", "HC Jpointe", "HP JPM", "HC Jbonus", "HP JBONIF", "HP JOUR"].map((t) => tierOf(t)), [1, 2, 3, 4, 5, 6, 2]);
});

test("editor: one price per tier replaces the single price field, and back", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  const sent = [];
  ed.dispatchEvent = () => sent.push(ed._config);
  ed.setConfig({ type: "custom:zlinky-card", price: 0.2 });
  ed.hass = zhaHass();
  const names = () => schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(names().includes("price") && names().includes("prices"));
  const change = (v) => ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, ...v } } });
  change({ prices: ["0,1696", " 0.2146 ", "", "sensor.edf_price"] });
  assert.deepEqual([...sent.at(-1).price], [0.1696, 0.2146, "sensor.edf_price"]);
  assert.equal(sent.at(-1).prices, undefined);
  assert.ok(!names().includes("price"));
  assert.deepEqual([...ed._form.data.prices], ["0.1696", "0.2146", "sensor.edf_price"]);
  change({ prices: [] });
  assert.equal(sent.at(-1).price, undefined);
  assert.ok(names().includes("price"));
  // Editing the number field keeps a number.
  change({ price: 0.25 });
  assert.equal(sent.at(-1).price, 0.25);
});

test("mini card: the header badge keeps its 40 px, like the full card", () => {
  const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  const css = card.shadowRoot.innerHTML;
  assert.match(css, /\.hbadge \{ width: 40px; height: 40px;/);
  assert.doesNotMatch(css, /ha-card\.mini \.hbadge/);
});

test("sparkline: real time axis over the last 24 h, the line breaks across a gap", () => {
  const now = Date.parse("2026-11-07T12:00:00Z"), m5 = 5 * 60000;
  const path = (svg) => svg.match(/<path d="([^"]*)" fill="none"/)[1];
  // Two points in the last 10 minutes sit at the right end, not spread over the whole width.
  const recent = path(zlSpark([{ t: now - 2 * m5, v: 100 }, { t: now - m5, v: 200 }], now));
  const xs = [...recent.matchAll(/[ML]([\d.]+) /g)].map((m) => Number(m[1]));
  assert.ok(xs.every((x) => x > 290), recent);
  // 12 h ago → middle of the box.
  assert.match(path(zlSpark([{ t: now - 12 * 3600000, v: 1 }, { t: now - 12 * 3600000 + m5, v: 1 }], now)), /^M150\.0 /);
  // A 3-hour hole (meter off): two subpaths, the second starting with M; no segment joins across it.
  const pts = [0, 1, 2].map((i) => ({ t: now - 6 * 3600000 + i * m5, v: 300 }))
    .concat([0, 1, 2].map((i) => ({ t: now - 3 * 3600000 + i * m5, v: 300 })));
  const line = path(zlSpark(pts, now));
  assert.equal((line.match(/M/g) || []).length, 2, line);
  // Points exactly two periods apart (one missing sample) stay joined.
  const one = path(zlSpark([{ t: now - 3 * m5, v: 1 }, { t: now - m5, v: 1 }], now));
  assert.equal((one.match(/M/g) || []).length, 1, one);
});

test("price per tier: without the tiers' statistics, yesterday and this month get no cost (today keeps the current tier's)", async () => {
  // Off-peak / peak prices, only the total index has statistics: the current tier says nothing of yesterday.
  const extra = { [`${TP}ptec`]: st("HP..") };
  let card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ [`${TP}consommation`]: [10, 20, 300] }) }), { price: [0.1, 0.2] });
  await tick();
  assert.deepEqual(tileCosts(card.shadowRoot.innerHTML).map((x) => x.replace(/\s/g, " ")), ["2,00 €"]);
  // Same price for every tier: no estimate involved, every period keeps its cost.
  card = make(ZlinkyCard, zhaHass({ extra, callWS: statsWS({ [`${TP}consommation`]: [10, 20, 300] }) }), { price: [0.1, 0.1] });
  await tick();
  assert.deepEqual(tileCosts(card.shadowRoot.innerHTML).map((x) => x.replace(/\s/g, " ")), ["1,00 €", "2,00 €", "30,00 €"]);
});

test("subscribed_power: a sensor in kVA or in A (ISOUSC), 6 kVA while it has no state", () => {
  const va = { [`${TP}puissance_apparente`]: st("4500", { device_class: "apparent_power", unit_of_measurement: "VA" }) };
  const card = (extra, sp) => make(ZlinkyCard, zhaHass({ extra: { ...va, ...extra } }), { subscribed_power: sp, language: "en" });
  assert.match(card({ "sensor.pref": st("9", { unit_of_measurement: "kVA" }) }, "sensor.pref").shadowRoot.innerHTML, /50 % of 9 kVA subscribed/);
  assert.match(card({ "sensor.isousc": st("45", { unit_of_measurement: "A" }) }, "sensor.isousc").shadowRoot.innerHTML, /50 % of 9 kVA subscribed/);
  assert.match(card({ "sensor.pref": st("unavailable") }, "sensor.pref").shadowRoot.innerHTML, /75 % of 6 kVA subscribed/);
  assert.match(card({}, 9).shadowRoot.innerHTML, /50 % of 9 kVA subscribed/);
  // The sensor changing re-renders the gauge.
  const c = card({ "sensor.pref": st("9", { unit_of_measurement: "kVA" }) }, "sensor.pref");
  c.hass = zhaHass({ extra: { ...va, "sensor.pref": st("6", { unit_of_measurement: "kVA" }) } });
  assert.match(c.shadowRoot.innerHTML, /75 % of 6 kVA subscribed/);
});

test("editor: a subscribed power sensor replaces the number field, and back", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  const sent = [];
  ed.dispatchEvent = () => sent.push(ed._config);
  ed.setConfig({ type: "custom:zlinky-card", subscribed_power: 9 });
  ed.hass = zhaHass();
  const names = () => schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(names().includes("subscribed_power") && names().includes("subscribed_power_entity"));
  const change = (v) => ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, ...v } } });
  change({ subscribed_power_entity: "sensor.pref" });
  assert.equal(sent.at(-1).subscribed_power, "sensor.pref");
  assert.equal(sent.at(-1).subscribed_power_entity, undefined);
  assert.ok(!names().includes("subscribed_power"));
  assert.equal(ed._form.data.subscribed_power_entity, "sensor.pref");
  change({ subscribed_power_entity: "" });
  assert.equal(sent.at(-1).subscribed_power, undefined);
  assert.ok(names().includes("subscribed_power"));
  change({ subscribed_power: 12 });
  assert.equal(sent.at(-1).subscribed_power, 12);
});

test("24 h curve: the peak comes from the 5-minute max, not from the highest mean", async () => {
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistic_during_period") return Promise.resolve({ change: 1 });
    const now = Date.now();
    return Promise.resolve({ [msg.statistic_ids[0]]: [{ start: now - 600000, mean: 300, max: 2400 }, { start: now - 300000, mean: 1500, max: 1800 }] });
  };
  const card = make(ZlinkyCard, zhaHass({ callWS }));
  await tick();
  assert.deepEqual([...calls.find((c) => c.type === "recorder/statistics_during_period").types], ["mean", "max"]);
  assert.match(card.shadowRoot.innerHTML, /max 2[\s ]?400 VA/);
});

test("load_warning / load_critical move the load levels (50 / 80 % by default)", () => {
  const level = (pct, config) => {
    const hass = zhaHass();
    hass.states["sensor.lixee_zlinky_tic_puissance_apparente"] = st(String(pct * 60), { device_class: "apparent_power", unit_of_measurement: "VA" });
    return make(ZlinkyCard, hass, { subscribed_power: 6, language: "en", ...config }).shadowRoot.innerHTML.match(/class="stt">([^<]*)</)[1];
  };
  assert.equal(level(45), "Low load");
  assert.equal(level(55), "Moderate load");
  assert.equal(level(85), "High load");
  assert.equal(level(45, { load_warning: 40 }), "Moderate load");
  assert.equal(level(75, { load_critical: 70 }), "High load");
  assert.equal(level(85, { load_warning: 60, load_critical: 90 }), "Moderate load");
  // Not a number: the default.
  assert.equal(level(55, { load_warning: "x" }), "Moderate load");
});

test("editor: load thresholds at their default stay out of the YAML", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  const names = schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(names.includes("load_warning") && names.includes("load_critical"));
  assert.equal(ed._form.data.load_warning, 50);
  assert.equal(ed._form.data.load_critical, 80);
  let out;
  ed.dispatchEvent = () => { out = ed._config; };
  ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, load_critical: 90 } } });
  assert.equal(out.load_critical, 90);
  assert.ok(!("load_warning" in out));
});

test("mini card: Tempo dots for today and tomorrow, hidden with show_tempo: false", () => {
  const p = "sensor.lixee_zlinky_tic_";
  const hass = zhaHass({ extra: { [`${p}ptec`]: st("HPJB"), [`${p}demain`]: st("ROUG") } });
  let html = make(ZlinkyMiniCard, hass).shadowRoot.innerHTML;
  assert.match(html, /class="line tminis"/);
  assert.equal((html.match(/class="tmini"/g) || []).length, 2);
  assert.match(html, /aria-label="Aujourd[^"]*· Bleu"/);
  assert.match(html, /aria-label="Demain · Rouge"/);
  assert.match(html, new RegExp(`data-more="${p}demain"`));
  assert.doesNotMatch(html, /class="tempo"/);
  html = make(ZlinkyMiniCard, hass, { show_tempo: false }).shadowRoot.innerHTML;
  assert.doesNotMatch(html, /class="line tminis"/);
  // Outside a Tempo contract: no dots.
  assert.doesNotMatch(make(ZlinkyMiniCard, zhaHass()).shadowRoot.innerHTML, /class="line tminis"/);
});

// Zigbee2MQTT, historic TIC, three-phase (issue #5): IINST1/2/3 and PAPP, no voltage per phase.
function z2mHistoricHass({ phases = true, callWS } = {}) {
  const z = "sensor.zlinky_";
  const states = {
    [`${z}base`]: st("48210", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}papp`]: st("2350", { device_class: "apparent_power", unit_of_measurement: "VA" }),
    [`${z}iinst1`]: st("4", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}ptec`]: st("TH.."),
  };
  if (phases) {
    states[`${z}iinst2`] = st("3", { device_class: "current", unit_of_measurement: "A" });
    states[`${z}iinst3`] = st("0", { device_class: "current", unit_of_measurement: "A" });
  }
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "m1" };
  return { language: "en", states, entities, devices: { m1: { name: "Linky", model: "ZLinky_TIC" } }, callWS: callWS || (() => Promise.resolve({})) };
}

test("historic three-phase (Zigbee2MQTT IINST1/2/3, no phase voltage) shows the three phases", () => {
  const card = make(ZlinkyCard, z2mHistoricHass(), { subscribed_power: 15 });
  const { ent } = card._resolve();
  assert.equal(ent.current, "sensor.zlinky_iinst1");
  assert.equal(ent.current_b, "sensor.zlinky_iinst2");
  assert.equal(ent.current_c, "sensor.zlinky_iinst3");
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /Phases/);
  assert.match(html, /L1<[\s\S]*?>4(\.0)? A<[\s\S]*?L2<[\s\S]*?>3(\.0)? A<[\s\S]*?L3<[\s\S]*?>0(\.0)? A</);
  // No voltage per phase in the historic TIC: no "V" column
  assert.doesNotMatch(html, /\d V</);
  // Single-phase historic meter (IINST only): no phase section
  assert.doesNotMatch(make(ZlinkyCard, z2mHistoricHass({ phases: false })).shadowRoot.innerHTML, /Phases/);
  // show_phases: false hides it
  assert.doesNotMatch(make(ZlinkyCard, z2mHistoricHass(), { show_phases: false }).shadowRoot.innerHTML, /Phases/);
});

test("historic three-phase: ISOUSC in A is per phase, 1 A = 0.6 kVA (issue #45)", () => {
  const hass = z2mHistoricHass();
  hass.states["sensor.zlinky_isousc"] = st("25", { unit_of_measurement: "A" });
  hass.entities["sensor.zlinky_isousc"] = { entity_id: "sensor.zlinky_isousc", device_id: "m1" };
  const card = make(ZlinkyCard, hass, { subscribed_power: "sensor.zlinky_isousc" });
  assert.equal(card._subscribed(), 15);
  assert.match(card.shadowRoot.innerHTML, /of 15 kVA subscribed/);
  // Single-phase historic meter: 1 A = 0.2 kVA
  const mono = z2mHistoricHass({ phases: false });
  mono.states["sensor.zlinky_isousc"] = st("30", { unit_of_measurement: "A" });
  assert.equal(make(ZlinkyCard, mono, { subscribed_power: "sensor.zlinky_isousc" })._subscribed(), 6);
});

test("24 h curve from the state history when the power sensor has no statistics", async () => {
  const calls = [];
  const now = Date.now();
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistics_during_period") return Promise.resolve({});
    if (msg.type === "history/history_during_period")
      return Promise.resolve({
        "sensor.zlinky_papp": [
          { s: "800", lu: (now - 3600000) / 1000 },
          { s: "1200", lu: (now - 3590000) / 1000 },
          { s: "2350", lu: (now - 600000) / 1000 },
          { s: "unavailable", lu: (now - 300000) / 1000 },
        ],
      });
    return Promise.resolve({ change: 1 });
  };
  const card = make(ZlinkyCard, z2mHistoricHass({ callWS }));
  await new Promise((r) => setTimeout(r, 10));
  const hist = calls.find((c) => c.type === "history/history_during_period");
  assert.deepEqual([...hist.entity_ids], ["sensor.zlinky_papp"]);
  assert.equal(hist.minimal_response, true);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="spark"/);
  // The peak is the highest reading of a 5-minute step, the unavailable reading is skipped
  assert.match(html, /max 2[\s,.]?350 VA/);
});

test("the state history is not queried when the statistics give a curve", async () => {
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    const now = Date.now();
    if (msg.type === "recorder/statistics_during_period")
      return Promise.resolve({ [msg.statistic_ids[0]]: [{ start: now - 600000, mean: 300 }, { start: now - 300000, mean: 1500 }] });
    return Promise.resolve({ change: 1 });
  };
  make(ZlinkyCard, z2mHistoricHass({ callWS }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.type === "history/history_during_period").length, 0);
});

// Two days of 1 kWh every hour, from midnight in Paris (UTC+1 in winter).
const TWO_DAYS = Array.from({ length: 48 }, (_, i) => ({ start: Date.parse("2026-01-12T00:00:00+01:00") + i * 3600000, kwh: 1 }));
const PRICES = { compare_base: 0.2, compare_hc: 0.15, compare_hp: 0.25, hc_hours: "22:00-06:00" };

test("off-peak hours are read from the text, a range over midnight wraps", () => {
  assert.equal(JSON.stringify(zlHcRanges("22:30-06:30, 12h00-14h00; nonsense")), "[[1350,390],[720,840]]");
  assert.equal(zlHcRanges("").length, 0);
});

test("the comparison prices each hour as Base and as Off-peak / Peak, in the meter's time zone", () => {
  const res = zlCompare(TWO_DAYS, PRICES, "Europe/Paris");
  assert.equal(res.days, 2);
  assert.equal(res.total, 48);
  assert.equal(res.hc, 16);
  assert.equal(res.base.toFixed(2), "9.60");
  assert.equal(res.hchp.toFixed(2), "10.40");
  // Subscriptions, monthly, over the 2 days covered.
  const sub = zlCompare(TWO_DAYS, { ...PRICES, sub_base: 30.44, sub_hchp: 45.66 }, "Europe/Paris");
  assert.equal(sub.base.toFixed(2), "11.60");
  assert.equal(sub.hchp.toFixed(2), "13.40");
  // An hour counts as off-peak when its middle is: 22:30-06:30 takes 22:00-23:00 and 06:00-07:00 out.
  assert.equal(zlCompare(TWO_DAYS, { ...PRICES, hc_hours: "22:30-06:30" }, "Europe/Paris").hc, 16);
  assert.equal(zlCompare(TWO_DAYS, { ...PRICES, hc_hours: "23:00-06:00" }, "Europe/Paris").hc, 14);
});

test("full card: the comparison section, from one hourly statistics query", async () => {
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistics_during_period" && msg.period === "hour")
      return Promise.resolve({ [msg.statistic_ids[0]]: TWO_DAYS.map((h) => ({ start: h.start, change: h.kwh })) });
    return Promise.resolve({ change: 1 });
  };
  const hass = { ...zhaHass({ callWS }), config: { time_zone: "Europe/Paris", currency: "EUR" } };
  const card = make(ZlinkyCard, hass, { ...PRICES, language: "en" });
  await new Promise((r) => setTimeout(r, 10));
  const html = card.shadowRoot.innerHTML;
  const hourly = calls.filter((c) => c.period === "hour");
  assert.equal(hourly.length, 1);
  assert.equal(hourly[0].statistic_ids[0], "sensor.lixee_zlinky_tic_consommation");
  assert.match(html, /Base or Off-peak\?/);
  assert.match(html, /33 % off-peak/);
  assert.match(html, /Base saves €0\.80/);
  assert.match(html, /2 days/);
  // Under 2 % apart, no winner: 48 kWh × 0.215 = €10.32 against €10.40.
  const close = make(ZlinkyCard, hass, { ...PRICES, compare_base: 0.215, language: "en" });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(close.shadowRoot.innerHTML, /About the same: €0\.08 apart/);
  assert.doesNotMatch(close.shadowRoot.innerHTML, /saves/);
  // Without the off-peak hours: no section, no query.
  calls.length = 0;
  make(ZlinkyCard, hass, { compare_base: 0.2, compare_hc: 0.15, compare_hp: 0.25 });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.filter((c) => c.period === "hour").length, 0);
});

// ESPHome teleinfo, standard TIC, three-phase (issue #43): SINSTS and SINSTS1/2/3, IRMS1/2/3, URMS1/2/3.
function esphomeTriHass({ perPhaseVa = true } = {}) {
  const z = "sensor.linky_";
  const states = {
    [`${z}east`]: st("48210", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${z}sinsts`]: st("3450", { device_class: "apparent_power", unit_of_measurement: "VA" }),
    [`${z}irms1`]: st("8", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}irms2`]: st("4", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}irms3`]: st("3", { device_class: "current", unit_of_measurement: "A" }),
    [`${z}urms1`]: st("236", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${z}urms2`]: st("238", { device_class: "voltage", unit_of_measurement: "V" }),
    [`${z}urms3`]: st("234", { device_class: "voltage", unit_of_measurement: "V" }),
  };
  if (perPhaseVa) {
    states[`${z}sinsts1`] = st("1890", { device_class: "apparent_power", unit_of_measurement: "VA" });
    states[`${z}sinsts2`] = st("880", { device_class: "apparent_power", unit_of_measurement: "VA" });
    states[`${z}sinsts3`] = st("680", { device_class: "apparent_power", unit_of_measurement: "VA" });
  }
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "m1" };
  return { language: "en", states, entities, devices: { m1: { name: "Linky", model: "ZLinky_TIC" } }, callWS: () => Promise.resolve({}) };
}

test("three-phase standard TIC: phase rows in VA from SINSTS1/2/3, gauge against a third of the subscribed power", () => {
  const card = make(ZlinkyCard, esphomeTriHass(), { subscribed_power: 9 });
  const { ent } = card._resolve();
  // The per-phase VA are not taken for the total, which stays SINSTS.
  assert.equal(ent.apparent_power, "sensor.linky_sinsts");
  assert.equal(ent.apparent_power_a, "sensor.linky_sinsts1");
  assert.equal(ent.apparent_power_b, "sensor.linky_sinsts2");
  assert.equal(ent.apparent_power_c, "sensor.linky_sinsts3");
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /L1<[\s\S]*?width:63\.0%[\s\S]*?>1,?890 VA<[\s\S]*?236 V</);
  assert.match(html, /L2<[\s\S]*?>880 VA<[\s\S]*?L3<[\s\S]*?>680 VA</);
  assert.doesNotMatch(html, /class="pv">\d+ A</);
  // Hero: IRMS1 / URMS1 labelled as phase 1, in whole amperes.
  assert.match(html, /L1 8 A/);
  assert.match(html, /L1 236 V/);
});

test("three-phase without every phase's VA falls back to whole amperes", () => {
  const html = make(ZlinkyCard, esphomeTriHass({ perPhaseVa: false }), { subscribed_power: 9 }).shadowRoot.innerHTML;
  assert.match(html, /L1<[\s\S]*?>8 A<[\s\S]*?L2<[\s\S]*?>4 A<[\s\S]*?L3<[\s\S]*?>3 A</);
  assert.doesNotMatch(html, /\d VA<\/span><span class="pv dim">/);
  // A single phase missing its VA: no mix of units.
  const hass = esphomeTriHass();
  hass.states["sensor.linky_sinsts3"] = st("unavailable");
  assert.doesNotMatch(make(ZlinkyCard, hass, { subscribed_power: 9 }).shadowRoot.innerHTML, /\d VA<\/span><span class="pv dim">/);
});

test("single-phase hero current chip: no phase label, a decimal only when the source has one", () => {
  const hass = zhaHass();
  let html = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.doesNotMatch(html, /L1 /);
  assert.match(html, /mdi:current-ac"><\/ha-icon>2 A</);
  hass.states["sensor.lixee_zlinky_tic_courant"] = st("2.4", { device_class: "current", unit_of_measurement: "A" });
  html = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /mdi:current-ac"><\/ha-icon>2\.4 A</);
});

test("intensity_tap_action: none makes the current chip a plain span, not a more-info button", () => {
  const hass = zhaHass();
  const def = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.match(def, /<button class="chip" data-more="[^"]*courant[^"]*"><ha-icon icon="mdi:current-ac"/);
  const off = make(ZlinkyCard, hass, { language: "en", intensity_tap_action: "none" }).shadowRoot.innerHTML;
  assert.match(off, /<span class="chip"><ha-icon icon="mdi:current-ac"/);
  assert.doesNotMatch(off, /data-more="[^"]*courant/);
  // { action: 'none' } is accepted too, and the power/voltage chips keep their tap.
  const obj = make(ZlinkyCard, hass, { language: "en", intensity_tap_action: { action: "none" } }).shadowRoot.innerHTML;
  assert.match(obj, /<span class="chip"><ha-icon icon="mdi:current-ac"/);
  assert.match(obj, /<button class="chip" data-more="[^"]*tension[^"]*"><ha-icon icon="mdi:sine-wave"/);
});

// ESPHome `teleinfo` set up for Zen Flex with French names (#47): EAST, EASF01 to EASF06 in Wh, LTARF, NGTF.
test("Zen Flex over ESPHome: the six indexes by their French names, the total index, LTARF; not NGTF", () => {
  const z = "sensor.linky_zen_flex_";
  const wh = (v) => st(String(v), { device_class: "energy", unit_of_measurement: "Wh", state_class: "total_increasing" });
  const names = ["index_eco_heures_creuses", "index_eco_heures_pleines", "index_sobriete_heures_creuses",
    "index_sobriete_heures_pleines", "index_bonus_heures_creuses", "index_bonus_heures_pleines"];
  const states = {
    [`${z}puissance_apparente_totale`]: st("1240", { device_class: "apparent_power", unit_of_measurement: "VA" }),
    [`${z}nom_calendrier_tarifaire`]: st("pointe mobile"),
    [`${z}periode_tarifaire_en_cours`]: st("HC Jnormal"),
  };
  // The indexes first, so that the total index is not found by elimination only.
  names.forEach((n, i) => { states[`${z}${n}`] = wh(1000000 * (i + 1)); });
  states[`${z}index_energie_totale_soutiree`] = st("21000", { device_class: "energy", unit_of_measurement: "kWh", state_class: "total_increasing" });
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "e1" };
  const hass = { language: "fr", states, entities, devices: { e1: { name: "linky-zen-flex", model: "esp8266" } }, callWS: () => Promise.resolve({}) };
  const card = make(ZlinkyCard, hass, { device_id: "e1" });
  const { ent } = card._resolve();
  assert.equal(ent.energy, `${z}index_energie_totale_soutiree`);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => ent[`tier${n}`]), names.map((n) => `${z}${n}`));
  assert.equal(ent.tariff, `${z}periode_tarifaire_en_cours`);
  assert.equal(card._tierNow() + 1, 1);
  assert.match(card.shadowRoot.innerHTML, /Éco/);
});

test("editor: entity, the alternative to device_id, is YAML only and kept by the editor", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  const sent = [];
  ed.dispatchEvent = () => sent.push(ed._config);
  ed.setConfig({ type: "custom:zlinky-card", entity: "sensor.lixee_zlinky_tic_consommation" });
  ed.hass = zhaHass();
  const names = schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(names.includes("device_id") && !names.includes("entity"));
  ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, show_graph: false } } });
  assert.equal(sent.at(-1).entity, "sensor.lixee_zlinky_tic_consommation");
});

// The cost section: this week, last month and the month-end estimate, on a fixed clock.
// Recorder replies per statistic id: { id: { day0, day1, month0, month1, week0 } }.
function costWS(table, calls = []) {
  return (msg) => {
    calls.push(msg);
    if (msg.type !== "recorder/statistic_during_period") return Promise.resolve({});
    const row = table[msg.statistic_id];
    const k = `${msg.calendar.period}${Math.abs(msg.calendar.offset)}`;
    return Promise.resolve({ change: row ? row[k] ?? null : null });
  };
}
const costRows = (html) => {
  const sec = html.split('icon="mdi:cash-multiple"')[1] || "";
  return [...sec.split('<div class="section">')[0].matchAll(/<span>([^<]*)<\/span>(?:<span class="rv">([^<]*)<\/span>)?/g)]
    .map((m) => (m[2] ? `${m[1]}: ${m[2]}` : m[1]).replace(/\s/g, " "));
};

test("cost section: this week, last month and the month-end estimate with the subscription", async (t) => {
  // 15 Nov, 13:00 in Paris: 14 days and 13 hours of November's 30 gone.
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-15T12:00:00Z") });
  const calls = [];
  const hass = zhaHass({ callWS: costWS({ [`${TP}consommation`]: { day0: 4, day1: 9, month0: 210, month1: 300, week0: 20 } }, calls) });
  hass.config = { time_zone: "Europe/Paris", currency: "EUR" };
  const card = make(ZlinkyCard, hass, { price: 0.2, subscription: 15, language: "en" });
  await tick();
  const weeks = calls.filter((c) => c.calendar?.period === "week");
  assert.deepEqual(weeks.map((c) => c.calendar.offset), [0]);
  // 210 kWh × 0.2 = 42 € over 14.54 days → 86.65 € over 30, + 15 € = 101.65 €; last month 60 € + 15 € = 75 €.
  assert.deepEqual(costRows(card.shadowRoot.innerHTML), [
    "Cost", "This week: €4.00", "Last month: €75.00", "Month-end estimate: €101.65", "+36 % vs last month",
  ]);
  assert.match(card.shadowRoot.innerHTML, /class="aside">subscription incl\.</);
  assert.match(card.shadowRoot.innerHTML, /cost-trend up/);
});

test("cost section: no estimate on the first day of the month, nothing without a price", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-01T08:00:00Z") });
  const hass = zhaHass({ callWS: costWS({ [`${TP}consommation`]: { day0: 4, month0: 4, month1: 300, week0: 20 } }) });
  hass.config = { time_zone: "Europe/Paris", currency: "EUR" };
  const card = make(ZlinkyCard, hass, { price: 0.2, language: "en" });
  await tick();
  assert.deepEqual(costRows(card.shadowRoot.innerHTML), ["Cost", "This week: €4.00", "Last month: €60.00"]);
  assert.ok(!card.shadowRoot.innerHTML.includes("class=\"aside\">subscription"));
  const calls = [];
  const none = make(ZlinkyCard, zhaHass({ callWS: costWS({}, calls) }), {});
  await tick();
  assert.ok(!none.shadowRoot.innerHTML.includes("mdi:cash-multiple"));
  assert.ok(!calls.some((c) => c.calendar?.period === "week"));
});

test("billing_start_day: the months run from the bill's day, in Home Assistant's time zone (#114)", () => {
  const plain = (v) => JSON.parse(JSON.stringify(v));
  const span = (now, day, offset, tz = "Europe/Paris") => plain(zlBillingPeriod(Date.parse(now), tz, day, offset));
  // Before the day: the bill started last month; clocks change between its two ends.
  assert.deepEqual(span("2026-11-10T12:00:00Z", 15, 0), { start_time: "2026-10-14T22:00:00.000Z" });
  assert.deepEqual(span("2026-11-10T12:00:00Z", 15, -1), { start_time: "2026-09-14T22:00:00.000Z", end_time: "2026-10-14T22:00:00.000Z" });
  assert.deepEqual(span("2026-12-20T12:00:00Z", 15, -1), { start_time: "2026-11-14T23:00:00.000Z", end_time: "2026-12-14T23:00:00.000Z" });
  // The day itself, from midnight in Paris (23:00 UTC the day before); over the new year; west of Greenwich.
  assert.deepEqual(span("2026-12-14T23:30:00Z", 15, 0), { start_time: "2026-12-14T23:00:00.000Z" });
  assert.deepEqual(span("2027-01-03T12:00:00Z", 15, 0), { start_time: "2026-12-14T23:00:00.000Z" });
  assert.deepEqual(span("2026-12-20T12:00:00Z", 15, 0, "America/Toronto"), { start_time: "2026-12-15T05:00:00.000Z" });
  assert.deepEqual(plain(zlMonthProgress(Date.parse("2027-01-03T11:00:00Z"), "Europe/Paris", 15)), { elapsed: 19.5, days: 31 });
  assert.deepEqual(plain(zlMonthProgress(Date.parse("2026-11-15T11:00:00Z"), "Europe/Paris")), { elapsed: 14.5, days: 30 });
  assert.deepEqual([15, "15", 1, 0, 29, 31, 2.5, "x", undefined].map(zlBillingDay), [15, 15, 1, 1, 1, 1, 1, 1, 1]);
});

test("billing_start_day: the tiles, the cost and the estimate follow the bill and say so (#114)", async (t) => {
  // 25 Nov, midnight in Paris: 10 days of the 30 from 15 Nov to 15 Dec.
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-24T23:00:00Z") });
  const calls = [];
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type !== "recorder/statistic_during_period") return Promise.resolve({});
    if (msg.fixed_period) return Promise.resolve({ change: msg.fixed_period.end_time ? 300 : 100 });
    return Promise.resolve({ change: { day: 5, week: 20 }[msg.calendar.period] ?? 999 });
  };
  const hass = zhaHass({ callWS });
  hass.config = { time_zone: "Europe/Paris", currency: "EUR" };
  const card = make(ZlinkyCard, hass, { price: 0.2, billing_start_day: 15, language: "en" });
  await tick();
  assert.ok(!calls.some((c) => c.calendar?.period === "month"));
  assert.deepEqual(JSON.parse(JSON.stringify(calls.filter((c) => c.fixed_period).map((c) => c.fixed_period))), [
    { start_time: "2026-11-14T23:00:00.000Z" },
    { start_time: "2026-10-14T22:00:00.000Z", end_time: "2026-11-14T23:00:00.000Z" },
  ]);
  // 100 kWh × 0.2 = 20 € in 10 days → 60 € over 30.
  assert.deepEqual(costRows(card.shadowRoot.innerHTML), ["Cost", "This week: €4.00", "Last period: €60.00", "Period-end estimate: €60.00", "±0 % vs last period"]);
  assert.match(card.shadowRoot.innerHTML, /<span class="tl">This period<\/span><span class="tv">100/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /This month|Last month/);
});

test("cost section: tier prices price last month per tier, a subscription sensor, hidden on the mini card", async (t) => {
  // Midnight in Paris: 15 days of 30 gone.
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-15T23:00:00Z") });
  const extra = { [`${TP}consommation_partie_1`]: kwhState(1000), [`${TP}consommation_partie_2`]: kwhState(2000), "sensor.sub": st("12.5") };
  const table = {
    [`${TP}consommation`]: { day0: 1, month0: 150, month1: 300, week0: 50 },
    [`${TP}consommation_partie_1`]: { day0: 0, month0: 50, month1: 100, week0: 10 },
    [`${TP}consommation_partie_2`]: { day0: 1, month0: 100, month1: 200, week0: 40 },
  };
  const hass = zhaHass({ extra, callWS: costWS(table) });
  hass.config = { time_zone: "Europe/Paris", currency: "EUR" };
  const card = make(ZlinkyCard, hass, { price: [0.1, 0.2], subscription: "sensor.sub", language: "en" });
  await tick();
  // Week 10 × 0.1 + 40 × 0.2 = 9; last month 10 + 40 + 12.5 = 62.5; month 25 € over 15 days → 50 + 12.5 = 62.5.
  assert.deepEqual(costRows(card.shadowRoot.innerHTML), [
    "Cost", "This week: €9.00", "Last month: €62.50", "Month-end estimate: €62.50", "±0 % vs last month",
  ]);
  const mini = make(ZlinkyMiniCard, hass, { price: 0.2 });
  await tick();
  assert.ok(!mini.shadowRoot.innerHTML.includes("mdi:cash-multiple"));
});

test("editor: subscription field and show_cost toggle, a subscription sensor stays YAML only", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  const sent = [];
  ed.dispatchEvent = () => sent.push(ed._config);
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  let names = schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(names.includes("subscription") && names.includes("show_cost"));
  ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, subscription: 15.65 } } });
  assert.equal(sent.at(-1).subscription, 15.65);
  assert.ok(!("show_cost" in sent.at(-1)));
  ed.setConfig({ type: "custom:zlinky-card", subscription: "sensor.sub" });
  names = schemaLeaves(ed._form.schema).map((s) => s.name);
  assert.ok(!names.includes("subscription"));
});

// Tarif EDF (delphiki/hass-tarif-edf): prices, subscribed power and Tempo colors with `tarif_edf: true`.
function edfHass(extra, { platform = true, callWS } = {}) {
  const hass = zhaHass({ extra, callWS });
  for (const id of Object.keys(extra)) hass.entities[id] = { entity_id: id, device_id: "edf", ...(platform ? { platform: "tarif_edf" } : {}) };
  return hass;
}
const eur = (v) => st(String(v), { unit_of_measurement: "EUR/kWh" });

test("tarif_edf: Base price and subscribed power from the integration", async () => {
  const extra = { "sensor.tarif_base_ttc": eur(0.1985), "sensor.tarif_actuel_base_9kva_ttc": eur(0.1985),
    "sensor.puissance_souscrite_base_9kva": st("9", { unit_of_measurement: "kVA" }) };
  const hass = edfHass(extra, { callWS: statsWS({ [`${TP}consommation`]: [10, 10, 10] }) });
  const card = make(ZlinkyCard, hass, { tarif_edf: true });
  await tick();
  assert.deepEqual([...card._prices()], [0.1985]);
  assert.equal(card._subscribed(), 9);
  assert.equal(tileCosts(card.shadowRoot.innerHTML)[0].replace(/\s/g, " "), "1,99 €");
  // Without the option nothing changes; an explicit price or subscribed power still wins.
  assert.deepEqual([...make(ZlinkyCard, hass, {})._prices()], []);
  assert.equal(make(ZlinkyCard, hass, {})._subscribed(), 6);
  const own = make(ZlinkyCard, hass, { tarif_edf: true, price: 0.3, subscribed_power: 12 });
  assert.deepEqual([...own._prices()], [0.3]);
  assert.equal(own._subscribed(), 12);
});

test("tarif_edf: off-peak / peak and Tempo prices in the meter's index order, Tempo colors", () => {
  const hchp = edfHass({ "sensor.tarif_heures_pleines_ttc": eur(0.2146), "sensor.tarif_heures_creuses_ttc": eur(0.1696) });
  assert.deepEqual([...make(ZlinkyCard, hchp, { tarif_edf: true })._prices()], [0.1696, 0.2146]);
  const names = ["bleu_tempo_heures_creuses", "bleu_tempo_heures_pleines", "blanc_tempo_heures_creuses",
    "blanc_tempo_heures_pleines", "rouge_tempo_heures_creuses", "rouge_tempo_heures_pleines"];
  const extra = { "sensor.tarif_tempo_heures_creuses_ttc": eur(0.1), "sensor.tarif_tempo_couleur_aujourd_hui": st("rouge"),
    "sensor.tarif_tempo_couleur_demain": st("bleu") };
  names.forEach((n, i) => { extra[`sensor.tarif_${n}_ttc`] = eur((i + 1) / 10); });
  const card = make(ZlinkyCard, edfHass(extra), { tarif_edf: true, language: "en" });
  assert.deepEqual([...card._prices()], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  const { ent } = card._resolve();
  assert.equal(ent.tempo, "sensor.tarif_tempo_couleur_aujourd_hui");
  assert.equal(ent.tomorrow, "sensor.tarif_tempo_couleur_demain");
  assert.match(card.shadowRoot.innerHTML, /Red/);
  assert.match(card.shadowRoot.innerHTML, /Blue/);
});

test("tarif_edf: a second entry's suffix, and only the integration's sensors when the registry tells", () => {
  const suffixed = edfHass({ "sensor.tarif_base_ttc_2": eur(0.25) });
  assert.deepEqual([...make(ZlinkyCard, suffixed, { tarif_edf: true })._prices()], [0.25]);
  // A look-alike sensor of another integration is ignored once the registry names tarif_edf's own.
  const hass = edfHass({ "sensor.tarif_heures_creuses_ttc": eur(0.1), "sensor.tarif_heures_pleines_ttc": eur(0.2) });
  hass.states["sensor.tarif_base_ttc"] = eur(0.9);
  hass.entities["sensor.tarif_base_ttc"] = { entity_id: "sensor.tarif_base_ttc", device_id: "x", platform: "template" };
  assert.deepEqual([...make(ZlinkyCard, hass, { tarif_edf: true })._prices()], [0.1, 0.2]);
});

test("editor: tarif_edf toggle, off by default and not written", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  const sent = [];
  ed.dispatchEvent = () => sent.push(ed._config);
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  assert.ok(schemaLeaves(ed._form.schema).some((s) => s.name === "tarif_edf"));
  ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data } } });
  assert.ok(!("tarif_edf" in sent.at(-1)));
  ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, tarif_edf: true } } });
  assert.equal(sent.at(-1).tarif_edf, true);
});

// ── Illustrated header ───────────────────────────────────────────────────────

test("illustrated header: the meter is drawn in the body, big on the full card and the unfolded mini card, beside the reading on the compact mini card", () => {
  for (const Card of [ZlinkyCard, ZlinkyMiniCard]) {
    const html = make(Card, zhaHass(), { language: "en" }).shadowRoot.innerHTML;
    assert.match(html, /icon="mdi:flash"/);
    // The meter is drawn once.
    assert.equal(html.match(/class="picture/g).length, 1);
    // The banner draws the meter's cabinet under the overhead line; the big meter is under it, the readings beside it.
    const mini = Card === ZlinkyMiniCard;
    assert.match(html, mini ? /<div class="banner zl-cons zbtn"><svg class="zl-scene"/ : /<div class="banner zl-cons"><svg class="zl-scene"/);
    assert.match(html, /class="zl-flow" d=/);
    assert.match(html, /class="zl-led"/);
    assert.match(html, mini ? /<div class="content"><div class="picture live/ : /<div class="hero big"><div class="picture live/);
    for (const config of [{ illustration: false }, { icon: "mdi:home" }]) {
      const classic = make(Card, zhaHass(), { language: "en", ...config }).shadowRoot.innerHTML;
      assert.doesNotMatch(classic, /class="banner/);
      assert.doesNotMatch(classic, /class="hero big"/);
    }
  }
  const mini = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  mini._setZoom(true);
  const unfolded = mini.shadowRoot.innerHTML;
  assert.match(unfolded, /<div class="banner zl-cons zbtn">/);
  assert.match(unfolded, /<div class="hero big"><div class="picture live/);
  assert.equal(unfolded.match(/class="picture/g).length, 1);
  const css = cardCss();
  assert.match(rules(css, ".banner"), /height: 90px/);
  assert.match(rules(css, ".banner .ground"), /height: 10px/);
  // Big in the body: 110 to 165 px wide (about 36 % of the card), times meter_size; the reading and the tiles beside it,
  // the tiles below on a narrow card.
  assert.match(css, /\.hero\.big > \.picture \{ grid-area: pic; align-self: center; width: calc\(clamp\(110px, 36cqw, 165px\) \* var\(--zl-ms, 1\)\);/);
  assert.match(css, /grid-template-areas: "pic info" "pic tiles"/);
  assert.match(css, /@container \(max-width: 330px\) \{ \.hero\.big \{ grid-template-areas: "pic info" "tiles tiles";/);
});

test("illustrated header: producing, off-peak / peak and offline states", () => {
  const p = "sensor.lixee_zlinky_tic_";
  const hass = zhaHass({ extra: { [`${p}ptec`]: st("HC..") } });
  let html = make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /class="banner zl-cons zl-hc"/);
  assert.match(html, /<div class="sub" title="Off-peak">Off-peak<\/div>/);
  // Unfolded, the mini card's subtitle does not repeat the reading either.
  const mini = make(ZlinkyMiniCard, hass, { language: "en" });
  mini._setZoom(true);
  assert.match(mini.shadowRoot.innerHTML, /<div class="sub" title="Off-peak">Off-peak<\/div>/);
  assert.match(html, /class="zl-moon"/);
  hass.states[`${p}ptec`] = st("HPJR");
  assert.match(make(ZlinkyCard, hass, { language: "en" }).shadowRoot.innerHTML, /class="banner zl-cons zl-hp"/);
  // A negative active power: producing, in green, the solar panel instead of the bulb.
  const prod = zhaHass();
  prod.states[`${p}puissance`] = st("-900", { device_class: "power", unit_of_measurement: "W" });
  html = make(ZlinkyCard, prod, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /class="banner zl-prod"/);
  assert.match(html, /title="Producing"/);
  assert.match(html, /class="zl-panel"/);
  assert.match(html, /--zl-color: var\(--success-color/);
  // The injection index rising also means producing.
  const inj = zhaHass();
  const card = make(ZlinkyCard, inj, { language: "en" });
  assert.match(card.shadowRoot.innerHTML, /class="banner zl-cons"/);
  inj.states[`${p}summation_received`] = st("0.4", { device_class: "energy", unit_of_measurement: "kWh" });
  card.hass = { ...inj, states: { ...inj.states } };
  assert.match(card.shadowRoot.innerHTML, /class="banner zl-prod"/);
  // Offline: no flow, the icon in grey.
  const off = zhaHass();
  for (const id of Object.keys(off.states)) if (id.includes("zlinky")) off.states[id] = st("unavailable");
  html = make(ZlinkyCard, off, { language: "en" }).shadowRoot.innerHTML;
  assert.match(html, /class="banner zl-off"/);
  assert.doesNotMatch(html, /class="zl-flow"/);
  assert.match(html, /--zl-color: var\(--disabled-text-color/);
});

test("illustrated header: night from illustration_theme, else the dark mode alone; unique ids per card", () => {
  const night = (config, extra = {}) => /class="banner[^"]* night"/.test(make(ZlinkyCard, { ...zhaHass(), ...extra }, config).shadowRoot.innerHTML);
  assert.equal(night({}), false);
  assert.equal(night({}, { themes: { darkMode: true } }), true);
  const sun = (s, dark = true) => ({ states: { ...zhaHass().states, "sun.sun": st(s) }, themes: { darkMode: dark } });
  assert.equal(night({}, sun("above_horizon")), true, "dark theme while the sun is up: night");
  assert.equal(night({}, sun("above_horizon", false)), false, "light theme while the sun is up: day");
  assert.equal(night({}, sun("below_horizon", false)), false, "light theme after sunset: day");
  assert.equal(night({}, sun("below_horizon")), true);
  assert.equal(night({ illustration_theme: "night" }), true);
  assert.equal(night({ illustration_theme: "night" }, sun("above_horizon", false)), true, "forced night wins over the sun");
  assert.equal(night({ illustration_theme: "day" }, sun("above_horizon")), false, "forced day wins over the dark theme");
  assert.equal(night({ illustration_theme: "day" }, sun("below_horizon")), false);
  const a = make(ZlinkyCard, zhaHass()).shadowRoot.innerHTML;
  const b = make(ZlinkyCard, zhaHass()).shadowRoot.innerHTML;
  const ids = (h) => [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids(a).length >= 5);
  assert.equal(ids(a).filter((x) => ids(b).includes(x)).length, 0);
  assert.match(cardCss(), /prefers-reduced-motion: reduce\) \{ \.picture \*, \.zl-scene \* \{ animation: none/);
});

test("editor: illustration and its theme, on both cards", () => {
  const Editor = customElements.get("zlinky-card-editor");
  for (const type of ["custom:zlinky-card", "custom:zlinky-mini-card"]) {
    const ed = new Editor();
    ed.setConfig({ type, language: "fr" });
    ed.hass = zhaHass();
    const leaves = schemaLeaves(ed._form.schema);
    assert.ok(leaves.some((s) => s.name === "illustration"));
    const theme = leaves.find((s) => s.name === "illustration_theme");
    assert.deepEqual([...theme.selector.select.options.map((o) => o.label)], ["Automatique (suit le thème)", "Jour", "Nuit"]);
  }
});

test("screenshot harness: every MDI icon the card names has a path (the header's flash badge was drawn empty)", () => {
  const src = source;
  const shots = readFileSync(new URL("../scripts/screenshots.mjs", import.meta.url), "utf8");
  const have = new Set([...shots.matchAll(/^\s*"([a-z0-9-]+)":\s*"M/gm)].map((m) => m[1]));
  for (const [, name] of src.matchAll(/mdi:([a-z0-9-]+)/g)) assert.ok(have.has(name), `mdi:${name} has no path in scripts/screenshots.mjs`);
});

test("editor: the load pill can be hidden from the visual editor, its default left out of the YAML", () => {
  const Editor = customElements.get("zlinky-card-editor");
  const ed = new Editor();
  ed.setConfig({ type: "custom:zlinky-card" });
  ed.hass = zhaHass();
  assert.ok(schemaLeaves(ed._form.schema).some((s) => s.name === "show_load_pill"));
  assert.equal(ed._form.data.show_load_pill, true);
  let out;
  ed.dispatchEvent = () => { out = ed._config; };
  ed._valueChanged({ stopPropagation() {}, detail: { value: { show_load_pill: true } } });
  assert.equal(out.show_load_pill, undefined);
  ed._valueChanged({ stopPropagation() {}, detail: { value: { show_load_pill: false } } });
  assert.equal(out.show_load_pill, false);
});

test("a switch to the dark theme redraws the night picture without waiting for a new reading", () => {
  const hass = zhaHass();
  const card = make(ZlinkyCard, hass, { language: "en" });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="banner[^"]* night/);
  card.hass = { ...hass, themes: { darkMode: true } };
  assert.match(card.shadowRoot.innerHTML, /class="banner[^"]* night/);
});

test("mini card: back to the compact view once off the page", () => {
  const card = make(ZlinkyMiniCard, zhaHass(), { language: "en" });
  card._setZoom(true);
  assert.equal(card._zoomed, true);
  card.disconnectedCallback();
  assert.equal(card._zoomed, false);
});

// HA Linky (bokub/ha-linky): statistics only, `linky:<PRM>` in Wh and `linky:<PRM>_cost` in €, the day after.
function linkyCalls({ cost = true } = {}) {
  const calls = [];
  const day0 = Date.parse("2026-11-01T00:00:00Z");
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistic_during_period") {
      const { period, offset } = msg.calendar;
      if (msg.statistic_id.endsWith("_cost")) return Promise.resolve(cost ? { change: { day: 1.94, week: 11.9, month: offset ? 69.2 : 42.8 }[period] } : {});
      return Promise.resolve({ change: { day: 8.4, week: 52.1, month: offset ? 301 : 186 }[period] });
    }
    if (msg.period === "day") {
      return Promise.resolve({ [msg.statistic_ids[0]]: Array.from({ length: 32 }, (_, i) => ({ start: day0 + i * 86400000, change: 5 + (i % 7) })) });
    }
    const start = Date.parse(msg.start_time);
    return Promise.resolve({ [msg.statistic_ids[0]]: Array.from({ length: 26 }, (_, i) => ({ start: start + i * 3600000, change: i < 6 ? 0.8 : 0.3 })) });
  };
  return { calls, callWS };
}

test("HA Linky: statistics only — yesterday on the meter, week / month / last month tiles, own cost, 30 daily bars", async () => {
  const { calls, callWS } = linkyCalls();
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS };
  const card = make(ZlinkyCard, hass, { linky_prm: "123 456 789 01234" });
  await new Promise((r) => setTimeout(r, 10));
  const html = card.shadowRoot.innerHTML;
  const ids = new Set(calls.map((c) => c.statistic_id || c.statistic_ids[0]));
  assert.deepEqual([...ids].sort(), ["linky:12345678901234", "linky:12345678901234_cost"]);
  assert.doesNotMatch(html, /No ZLinky|class="empty"/);
  assert.match(html, /Data D-1/);
  assert.match(html, /HA Linky/);
  assert.match(html, /HIER/);
  assert.match(html, /8\.4 kWh/);
  assert.match(html, /Yesterday · €1\.94/);
  assert.match(html, /This week/);
  assert.match(html, /Last month/);
  assert.match(html, /€69\.20/);
  assert.doesNotMatch(html, /picture live/);
  assert.equal((html.match(/<rect class="dbar/g) || []).length, 30);
  assert.match(html, /Last 30 days/);
  assert.doesNotMatch(html, /hour by hour/);
});

test("HA Linky: a tap on a day bar opens its hours (off-peak share), a second tap closes them", async () => {
  const { calls, callWS } = linkyCalls();
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS };
  const card = make(ZlinkyCard, hass, { linky_prm: "12345678901234", hc_hours: "00:00-06:00" });
  await new Promise((r) => setTimeout(r, 10));
  const day = card._stats.days[29].start;
  card._pickDay(day);
  await new Promise((r) => setTimeout(r, 10));
  const q = calls.find((c) => c.period === "hour");
  assert.equal(Date.parse(q.start_time), day);
  let html = card.shadowRoot.innerHTML;
  assert.match(html, /hour by hour/);
  // 24 hours kept (the mock returns 26), the first 6 off-peak: 4.8 of 10.2 kWh.
  assert.equal((html.match(/class="hbar/g) || []).length, 24);
  assert.equal((html.match(/class="hbar hc"/g) || []).length, 6);
  assert.match(html, /47 % off-peak/);
  card._pickDay(day);
  html = card.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /hour by hour/);
});

test("HA Linky: without its cost statistic the price option prices the periods; the mini shows this month", async () => {
  const { callWS } = linkyCalls({ cost: false });
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS };
  const card = make(ZlinkyCard, hass, { linky_prm: "12345678901234", price: 0.25 });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(card.shadowRoot.innerHTML, /Yesterday · €2\.10/);
  const mini = make(ZlinkyMiniCard, hass, { linky_prm: "12345678901234", price: 0.25 });
  await new Promise((r) => setTimeout(r, 10));
  const m = mini.shadowRoot.innerHTML;
  assert.match(m, /This month/);
  assert.match(m, /186 kWh/);
  assert.doesNotMatch(m, /<rect class="dbar/);
});

// `linky_statistics` (e.g. MyElectricalData): an off-peak and a peak statistic, each with rows only for its own hours.
const MED_HC = "myelectricaldata:consumption_12345678901234_hc";
const MED_HP = "myelectricaldata:consumption_12345678901234_hp";
function medCalls() {
  const calls = [];
  const day0 = Date.parse("2026-11-01T00:00:00Z");
  const callWS = (msg) => {
    calls.push(msg);
    if (msg.type === "recorder/statistic_during_period") {
      const { period, offset } = msg.calendar;
      const hc = { day: 3, week: 20, month: offset ? 100 : 60 }[period];
      const hp = { day: 5.4, week: 32.1, month: offset ? 201 : 126 }[period];
      return Promise.resolve({ change: msg.statistic_id === MED_HC ? hc : hp });
    }
    if (msg.period === "day") {
      return Promise.resolve({
        [MED_HC]: Array.from({ length: 32 }, (_, i) => ({ start: day0 + i * 86400000, change: 2 })),
        // The peak statistic misses its first day: that day is the off-peak kWh alone.
        [MED_HP]: Array.from({ length: 31 }, (_, i) => ({ start: day0 + (i + 1) * 86400000, change: 3 })),
      });
    }
    const start = Date.parse(msg.start_time);
    const hours = (from, to, kwh) => Array.from({ length: to - from }, (_, i) => ({ start: start + (from + i) * 3600000, change: kwh }));
    return Promise.resolve({ [MED_HC]: hours(0, 6, 0.8), [MED_HP]: hours(6, 24, 0.3) });
  };
  return { calls, callWS };
}

test("linky_statistics: the statistics are added up — yesterday, the tiles, the daily bars and a day's hours", async () => {
  const { calls, callWS } = medCalls();
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS };
  const card = make(ZlinkyCard, hass, { linky_statistics: [MED_HC, MED_HP], hc_hours: "00:00-06:00" });
  await new Promise((r) => setTimeout(r, 10));
  const html = card.shadowRoot.innerHTML;
  const ids = new Set(calls.flatMap((c) => (c.statistic_id ? [c.statistic_id] : c.statistic_ids)));
  assert.deepEqual([...ids].sort(), [MED_HC, MED_HP]);
  assert.doesNotMatch(html, /No ZLinky|class="empty"|HA Linky/);
  assert.match(html, /Data D-1/);
  assert.match(html, /8\.4 kWh/);
  assert.equal(card._stats.week, 52.1);
  assert.equal(card._stats.last_month, 301);
  const days = card._stats.days;
  assert.equal(days.length, 30);
  assert.ok(days.every((d) => d.kwh === 5));
  card._pickDay(days[29].start);
  await new Promise((r) => setTimeout(r, 10));
  const hoursHtml = card.shadowRoot.innerHTML;
  assert.equal((hoursHtml.match(/class="hbar/g) || []).length, 24);
  // 4.8 off-peak of 10.2 kWh.
  assert.match(hoursHtml, /47 % off-peak/);
});

test("linky_statistics: one price per statistic prices each one's kWh; a single statistic reads alone", async () => {
  const { calls, callWS } = medCalls();
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS };
  const card = make(ZlinkyCard, hass, { linky_statistics: [MED_HC, MED_HP], price: [0.1, 0.2] });
  await new Promise((r) => setTimeout(r, 10));
  // 3 × 0.1 + 5.4 × 0.2
  assert.match(card.shadowRoot.innerHTML, /Yesterday · €1\.38/);
  assert.ok(!calls.some((c) => String(c.statistic_id).endsWith("_cost")));
  const one = medCalls();
  const single = make(ZlinkyCard, { ...hass, callWS: one.callWS }, { linky_statistics: MED_HP, linky_prm: "12345678901234" });
  await new Promise((r) => setTimeout(r, 10));
  assert.match(single.shadowRoot.innerHTML, /5\.4 kWh/);
  assert.ok(one.calls.every((c) => (c.statistic_id ? [c.statistic_id] : c.statistic_ids).every((id) => id === MED_HP)));
});

test("linky_statistics: an off-peak share tile beside this month, against the share of the day off-peak hours cover", async () => {
  const hass = { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" } };
  const tile = async (config) => {
    const card = make(ZlinkyCard, { ...hass, callWS: medCalls().callWS }, { linky_statistics: [MED_HC, MED_HP], ...config });
    await new Promise((r) => setTimeout(r, 10));
    return card.shadowRoot.innerHTML;
  };
  // 60 off-peak kWh of 186 this month: 32 %, above the 25 % that 6 h of 24 stand for.
  const above = await tile({ hc_hours: "00:00-06:00" });
  assert.match(above, /class="tiles four"/);
  assert.match(above, /Off-peak share<\/span><span class="tv">32<small> %<\/small><\/span><span class="tc">mark 25 %/);
  // Twelve off-peak hours: the 32 % falls short of their 50 %.
  assert.match(await tile({ hc_hours: "22:00-10:00" }), /<span class="tc low">mark 50 %/);
  // Without hc_hours the share stands alone; named by `tiers`, the off-peak statistic may come second.
  const plain = await tile({ tiers: ["Heures pleines", "Heures creuses"] });
  assert.match(plain, /Off-peak share<\/span><span class="tv">68<small> %<\/small><\/span><\/div>/);
  // A single statistic has no off-peak tier: three tiles.
  const single = make(ZlinkyCard, { ...hass, callWS: medCalls().callWS }, { linky_statistics: MED_HP });
  await new Promise((r) => setTimeout(r, 10));
  assert.doesNotMatch(single.shadowRoot.innerHTML, /Off-peak share|tiles four/);
});

test("linky_statistics: the off-peak share adds up every off-peak statistic (Tempo colors), with no request of its own", async () => {
  const p = "myelectricaldata:consumption_12345678901234_";
  const ids = ["blue_hc", "blue_hp", "white_hc", "white_hp", "red_hc", "red_hp"].map((x) => p + x);
  const render = async (config, kwh) => {
    const calls = [];
    const callWS = async (m) => {
      calls.push(m);
      return m.type === "recorder/statistic_during_period" ? { change: kwh[config.linky_statistics.indexOf(m.statistic_id)] } : {};
    };
    const card = make(ZlinkyCard, { language: "en", states: {}, entities: {}, devices: {}, config: { currency: "EUR", time_zone: "UTC" }, callWS }, config);
    await new Promise((r) => setTimeout(r, 10));
    return { html: card.shadowRoot.innerHTML, reads: calls.filter((m) => m.type === "recorder/statistic_during_period").length };
  };
  const share = (n) => new RegExp(`Off-peak share</span><span class="tv">${n}<small>`);
  // 100 off-peak kWh of 200, over three colors.
  const tempo = await render({ linky_statistics: ids, hc_hours: "22:00-06:00" }, [40, 60, 30, 30, 30, 10]);
  assert.match(tempo.html, share(50));
  assert.match(tempo.html, /<span class="tc">mark 33 %/);
  // Six statistics over four periods.
  assert.equal(tempo.reads, 24);
  // No red day this month: 70 of 160.
  assert.match((await render({ linky_statistics: ids }, [40, 60, 30, 30, null, null])).html, share(44));
  // Names that begin with HC / HP, on ids that say nothing.
  const named = { linky_statistics: ["sensor.a", "sensor.b"], tiers: ["HP (jour)", "HC (nuit)"] };
  assert.match((await render(named, [75, 25])).html, share(25));
  // No peak data at all, or nothing but off-peak statistics: no share.
  assert.doesNotMatch((await render(named, [null, 25])).html, /Off-peak share/);
  assert.doesNotMatch((await render({ linky_statistics: [ids[0], ids[2]] }, [40, 30])).html, /Off-peak share/);
});

test("editor: off-peak hours sit beside the tier names in D-1 mode, in the comparison otherwise", () => {
  const schemaOf = (config) => {
    const ed = new (customElements.get("zlinky-card-editor"))();
    ed.setConfig({ type: "custom:zlinky-card", ...config });
    ed.hass = { language: "en", states: {}, entities: {}, devices: {} };
    return ed._form.schema;
  };
  const top = (schema) => schema.some((f) => f.name === "hc_hours");
  const compared = (schema) => schema.find((f) => f.name === "compare").schema.some((f) => f.name === "hc_hours");
  for (const config of [{ linky_statistics: [MED_HC, MED_HP] }, { linky_prm: "12345678901234" }]) {
    const d1 = schemaOf(config);
    assert.ok(top(d1) && !compared(d1));
  }
  const live = schemaOf({});
  assert.ok(!top(live) && compared(live));
});

test("charter: no filled button, neutral tiles with a 10 px radius", () => {
  const css = cardCss();
  // The card has no action button: its buttons open more-info (index, tiles, rows, reading) and are never filled
  // with an accent color; the info chips and the Tempo days keep their tint.
  for (const [, sel, body] of css.matchAll(/([^{}]*\b(?:button|\.index|\.row|\.big|\.zoom)\b[^{}]*)\{([^}]*)\}/g)) {
    if (/:hover/.test(sel)) continue;
    const bg = body.match(/background(?:-color)?:\s*([^;]+)/);
    if (bg) assert.doesNotMatch(bg[1], /var\(--(?:zl-color|zl-green|primary-color)\)\s*$/, `${sel.trim()} is filled: ${bg[1]}`);
  }
  assert.match(rules(css, ".tile"), /border-radius: 10px/);
  assert.match(rules(css, ".index"), /border-radius: 10px/);
});

test("tariff period from a tier number or an English label: off-peak / peak in the illustrated header", () => {
  const p = "sensor.lixee_zlinky_tic_";
  const two = { [`${p}consommation_partie_1`]: st("1200.0", { device_class: "energy", unit_of_measurement: "kWh" }),
    [`${p}consommation_partie_2`]: st("3400.0", { device_class: "energy", unit_of_measurement: "kWh" }) };
  const sub = (card) => /<div class="sub" title="([^"]*)">/.exec(card.shadowRoot.innerHTML)?.[1];
  const en = (extra, config) => make(ZlinkyCard, { ...zhaHass({ extra }), language: "en" }, config);
  // Two indexes in use: odd tier off-peak, even tier peak.
  assert.equal(sub(en({ ...two, [`${p}ptec`]: st("1") })), "Off-peak");
  assert.equal(sub(en({ ...two, [`${p}ptec`]: st("2") })), "Peak");
  // A configured tier name wins (EJP: neither).
  assert.equal(sub(en({ ...two, [`${p}ptec`]: st("2") }, { tiers: ["HC", "HP"] })), "Peak");
  assert.notEqual(sub(en({ ...two, [`${p}ptec`]: st("1") }, { tiers: ["HN", "PM"] })), "Off-peak");
  // Base (a single index in use): a tier number names no period.
  assert.notEqual(sub(en({ [`${p}ptec`]: st("1") })), "Off-peak");
  // English labels.
  assert.equal(sub(en({ [`${p}ptec`]: st("OFF PEAK") })), "Off-peak");
  assert.equal(sub(en({ [`${p}ptec`]: st("PEAK") })), "Peak");
});

test("D-1: a failed tier never replaces a complete total or cost with a partial reading", async () => {
  const { callWS } = medCalls();
  let fail = true;
  const hass = zhaHass({ callWS: (msg) => fail && msg.statistic_id === MED_HP && msg.calendar.period === "day"
    ? Promise.reject(new Error("offline")) : callWS(msg) });
  const card = make(ZlinkyCard, hass, { linky_statistics: [MED_HC, MED_HP], price: [0.1, 0.2] });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(card._stats.yesterday, null);
  assert.equal(card._stats.week, 52.1);
  for (fail of [false, true]) {
    card._statsAt = 0;
    card._update();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(card._stats.yesterday, 8.4);
    assert.equal(card._costValue(card._stats.yesterday, "yesterday").toFixed(2), "1.38");
  }
});

test("D-1: seven tiers priced once each, including after duplicate IDs", async () => {
  const ids = Array.from({ length: 7 }, (_, i) => `meter:t${i}`);
  const calls = [];
  const hass = zhaHass({ callWS: async (msg) => {
    calls.push([msg.statistic_id, msg.calendar.period, msg.calendar.offset].join("/"));
    return { change: 1 };
  } });
  const card = make(ZlinkyCard, hass, { show_graph: false, linky_statistics: [ids[0], ...ids],
    price: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 28);
  assert.equal(new Set(calls).size, 28);
  assert.equal(card._stats.yesterday, 7);
  assert.equal(card._costValue(7, "yesterday").toFixed(2), "2.80");
});

test("D-1: comparison combines coincident and sparse hours without double counting IDs", async () => {
  const { callWS } = medCalls();
  const hass = zhaHass({ callWS: async (msg) => msg.period === "hour" ? {
    [MED_HC]: [{ start: 1000, change: 2 }],
    [MED_HP]: [{ start: 1000, change: 3 }, { start: 2000, change: 1 }],
  } : callWS(msg) });
  const card = make(ZlinkyCard, hass, { linky_statistics: [MED_HC, MED_HP, MED_HP],
    compare_base: 0.2, compare_hc: 0.1, compare_hp: 0.3, hc_hours: "00:00-06:00" });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(Array.from(card._cmp, (p) => p.kwh), [5, 1]);
});

test("editor: choose, order and switch energy sources on both cards", async () => {
  const Editor = customElements.get("zlinky-card-editor");
  for (const type of ["custom:zlinky-card", "custom:zlinky-mini-card"]) {
    const ed = new Editor();
    ed.dispatchEvent = () => {};
    ed.setConfig({ type, linky_prm: "12345678901234", price: [0.1, 0.2] });
    ed.hass = zhaHass({ callWS: async () => [
      { statistic_id: MED_HC, unit_of_measurement: "kWh" },
      { statistic_id: MED_HP, unit_class: "energy" },
      { statistic_id: "sensor.gas", unit_of_measurement: "m³" },
    ] });
    const field = (name) => schemaLeaves(ed._form.schema).find((s) => s.name === name);
    const change = (v) => ed._valueChanged({ stopPropagation() {}, detail: { value: { ...ed._form.data, ...v } } });
    assert.ok(field("linky_prm") && !field("device_id"));
    change({ data_source: "statistics" });
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual([...field("linky_statistics").selector.select.options], [MED_HC, MED_HP]);
    assert.ok(!field("linky_prm") && !field("load_warning"));
    change({ linky_statistics: [MED_HP, MED_HC] });
    change({ move_up: MED_HC });
    assert.deepEqual([...ed._config.linky_statistics], [MED_HC, MED_HP]);
    assert.deepEqual([...ed._config.price], [0.1, 0.2]);
    for (const key of ["data_source", "move_up", "linky_prm"]) assert.ok(!(key in ed._config));
    change({ data_source: "device" });
    assert.ok(field("device_id") && !ed._config.linky_statistics);
    ed.setConfig({ type, linky_statistics: MED_HP });
    assert.deepEqual([...ed._form.data.linky_statistics], [MED_HP]);
    change({ data_source: "prm" });
    change({ linky_prm: "12345678901234" });
    assert.ok(ed._config.linky_prm && !ed._config.linky_statistics);
  }
});

// Zigbee2MQTT, standard mode (#112): NGTF, the contract, is `current_tarif`; LTARF, the current period, `current_price`.
const z2mTariff = (labels, config, lang = "en") => {
  const states = { "sensor.linky_sinsts": st("1.2", { device_class: "apparent_power", unit_of_measurement: "kVA" }) };
  for (const [k, v] of Object.entries(labels)) states[`sensor.linky_${k}`] = typeof v === "string" ? st(v) : v;
  const entities = {};
  for (const id of Object.keys(states)) entities[id] = { entity_id: id, device_id: "m1" };
  return { hass: { language: lang, states, entities, devices: { m1: { name: "Linky", model: "ZLinky_TIC" } } }, config };
};
const z2mCard = (labels, config) => { const x = z2mTariff(labels, config); return make(ZlinkyCard, x.hass, x.config); };
const subtitle = (card) => /<div class="sub" title="([^"]*)">/.exec(card.shadowRoot.innerHTML)?.[1];
const tarifScreen = (card) => {
  const { ent } = card._resolve();
  return card._screens({ ent, lang: "en", online: true, tariff: card._st(ent.tariff).state }).find((s) => s.l === "TARIF").v;
};

test("Zigbee2MQTT: the tariff period is LTARF (current_price), not the contract's name (current_tarif)", () => {
  let card = z2mCard({ current_tarif: "H PLEINE/CREUSE", current_price: "HEURE  PLEINE" });
  assert.equal(card._resolve().ent.tariff, "sensor.linky_current_price");
  assert.equal(subtitle(card), "Peak");
  assert.equal(tarifScreen(card), "H PLEIN");
  assert.equal(card._tierNow(), 1);
  card = z2mCard({ current_tarif: "H PLEINE/CREUSE", current_price: "HEURE CREUSE" });
  assert.equal(subtitle(card), "Off-peak");
  assert.equal(tarifScreen(card), "H CREUS");
  assert.equal(card._tierNow(), 0);
  // An override still wins.
  card = z2mCard({ current_tarif: "H PLEINE/CREUSE", current_price: "HEURE PLEINE" }, { entities: { tariff: "sensor.linky_current_tarif" } });
  assert.equal(card._resolve().ent.tariff, "sensor.linky_current_tarif");
});

test("Zigbee2MQTT, Tempo: the day's color and the current tier come from LTARF", () => {
  const card = z2mCard({ current_tarif: "TEMPO", current_price: "HP  ROUGE" });
  assert.equal(subtitle(card), "Peak");
  assert.equal(card._tierNow(), 5);
  assert.match(card.shadowRoot.innerHTML, /class="tempo"/);
  assert.equal(tarifScreen(card), "HP ROUG");
});

test("Zigbee2MQTT, historical mode: PTEC, the labels of the standard mode staying unknown", () => {
  const card = z2mCard({ current_tarif: "HC..", current_price: "unknown", active_register_tier_delivered: "HP.." });
  assert.equal(card._resolve().ent.tariff, "sensor.linky_active_register_tier_delivered");
  assert.equal(subtitle(card), "Peak");
});

test("tariff period: a contract's name alone names no period, a price in a unit is not LTARF", () => {
  let card = z2mCard({ current_tarif: "H PLEINE/CREUSE" });
  assert.equal(card._resolve().ent.tariff, "sensor.linky_current_tarif");
  assert.equal(subtitle(card), "H PLEINE/CREUSE");
  for (const label of ["H PLEINE-CREUSE", "HP/HC"]) assert.equal(zlPeriod(label), null);
  assert.equal(zlTierOf("H PLEINE/CREUSE"), null);
  card = z2mCard({ current_price: st("0.21", { unit_of_measurement: "EUR/kWh" }), ltarf: "HEURE PLEINE" });
  assert.equal(card._resolve().ent.tariff, "sensor.linky_ltarf");
});

test("tariff period: LTARF is taken as soon as it has a value", () => {
  const { hass } = z2mTariff({ current_tarif: "H PLEINE/CREUSE", current_price: "unavailable" });
  const card = make(ZlinkyCard, hass);
  assert.equal(card._resolve().ent.tariff, "sensor.linky_current_tarif");
  card.hass = { ...hass, states: { ...hass.states, "sensor.linky_current_price": st("HEURE PLEINE") } };
  assert.equal(card._resolve().ent.tariff, "sensor.linky_current_price");
  assert.equal(subtitle(card), "Peak");
});
