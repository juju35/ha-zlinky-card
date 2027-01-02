// ── Voltage by point (#124) ──────────────────────────────────────────────────
// Several voltage sensors on one chart (`voltage_points`), over 24 hours (the readings themselves, for the lowest one and
// its time) or 7 days (the recorder's hourly statistics). What was not read stays a hole. The difference between two points
// is given for now only, and only when both were read within five minutes of each other.
import { zlEsc } from "./i18n-helpers.js";
import { zlNum } from "./formatting.js";

var ZL_PTS_MAX = 4;
var ZL_PTS_NEAR = 5 * 60000;
var ZL_PTS_HOUR = 3600000;
var ZL_PTS_DAY = 86400000;
var ZL_PTS_REFRESH = { day: 5 * 60000, week: ZL_PTS_HOUR };
var ZL_PTS_CACHE = new Map();

// `voltage_points`: entity ids, or { entity, name }; the first four, each once.
export function zlPoints(c) {
  var seen = new Set();
  return (Array.isArray(c?.voltage_points) ? c.voltage_points : [])
    .map((p) => (typeof p === 'string' ? { entity: p } : p))
    .filter((p) => p && typeof p.entity === 'string' && p.entity.includes('.') && !seen.has(p.entity) && seen.add(p.entity))
    .slice(0, ZL_PTS_MAX);
}

// The state history of a sensor as { lines, lo, at }: the runs of readings without a hole, averaged by 5 minutes, and the
// lowest reading with its time. A state that is no voltage (unavailable, unknown, 0 V of a meter that restarts) ends a run.
export function zlPointDay(rows, start, end) {
  var lines = [], run = null, lo = null, at = null;
  (rows || []).forEach((h) => {
    var s = h.s ?? h.state;
    var v = s === '' || s == null ? NaN : Number(s);
    var t = Math.max(start, h.lu != null ? h.lu * 1000 : Date.parse(h.last_updated || h.last_changed));
    if (!Number.isFinite(t) || t > end) return;
    var last = run?.[run.length - 1];
    if (!(v > 0)) {
      // The last reading held until then
      if (last) run.push({ t, sum: last.sum, n: last.n });
      run = null;
      return;
    }
    if (lo === null || v < lo) { lo = v; at = t; }
    if (!run) lines.push((run = []));
    if (last && Math.floor(last.t / 300000) === Math.floor(t / 300000)) { last.sum += v; last.n += 1; }
    else run.push({ t, sum: v, n: 1 });
  });
  if (run) { var e = run[run.length - 1]; if (e.t < end) run.push({ t: end, sum: e.sum, n: e.n }); }
  return { lines: lines.map((l) => l.map((p) => ({ t: p.t, v: p.sum / p.n }))), lo, at };
}

// Hourly statistics as the same runs: an hour without a row is a hole.
export function zlPointWeek(rows) {
  var lines = [], run = null, before = null;
  (rows || []).forEach((p) => {
    var t = typeof p.start === 'number' ? p.start : Date.parse(p.start);
    var v = p.mean == null ? NaN : Number(p.mean);
    if (!Number.isFinite(t) || !(v > 0)) return;
    if (!run || t - before > ZL_PTS_HOUR * 1.5) lines.push((run = []));
    run.push({ t: t + ZL_PTS_HOUR / 2, v });
    before = t;
  });
  return { lines };
}

// Added to the card's class (base-card.js).
export var ZlPointsMixin = {
  _ptsRead(key, ids, week) {
    var now = Date.now();
    var start = week ? Math.floor(now / ZL_PTS_HOUR) * ZL_PTS_HOUR - 7 * ZL_PTS_DAY : now - ZL_PTS_DAY;
    var ask = week
      ? { type: 'recorder/statistics_during_period', statistic_ids: ids, period: 'hour', types: ['mean'], start_time: new Date(start).toISOString(), units: { voltage: 'V' } }
      : { type: 'history/history_during_period', start_time: new Date(start).toISOString(), end_time: new Date(now).toISOString(), entity_ids: ids,
        minimal_response: true, no_attributes: true, significant_changes_only: false };
    var entry = { data: ZL_PTS_CACHE.get(key)?.data || null, until: now + ZL_PTS_REFRESH[week ? 'week' : 'day'] };
    ZL_PTS_CACHE.set(key, entry);
    entry.wait = Promise.resolve(this._hass.callWS(ask))
      .then((x) => { entry.data = { start, end: now, by: Object.fromEntries(ids.map((id) => [id, week ? zlPointWeek(x?.[id]) : zlPointDay(x?.[id], start, now)])) }; })
      .catch(() => {})
      .finally(() => { entry.wait = null; });
    return entry;
  },

  // The 24 hours are always needed, for the lowest reading; the 7 days once they are asked for.
  _fetchPoints() {
    var pts = zlPoints(this._config);
    if (!pts.length || !this._hass.callWS) return;
    var ids = pts.map((p) => p.entity);
    for (var span of this._ptsWeek && !this._compact() ? ['day', 'week'] : ['day']) {
      var key = `${span}|${ids.join(',')}`;
      var hit = ZL_PTS_CACHE.get(key);
      if (!hit || (!hit.wait && Date.now() >= hit.until)) hit = this._ptsRead(key, ids, span === 'week');
      this._ptsWaits ??= new Set();
      if (hit.wait && !this._ptsWaits.has(hit.wait)) {
        var wait = hit.wait;
        this._ptsWaits.add(wait);
        wait.then(() => { this._ptsWaits.delete(wait); this._update(); });
      }
      var name = span === 'week' ? '_ptsW' : '_ptsD';
      if (this[name] !== hit.data) { this[name] = hit.data; this._ptsVer = (this._ptsVer || 0) + 1; }
    }
  },

  // What of it is drawn, for the card's signature.
  _ptsSig() {
    var pts = zlPoints(this._config);
    return pts.length ? [this._ptsVer, !!this._ptsWeek, pts.map((p) => this._st(p.entity)?.state ?? null), this._ptsGaps(pts)] : null;
  },

  _ptsName(p) { return p.name || this._st(p.entity)?.attributes?.friendly_name || p.entity; },

  // The difference of each other point with the first one, in V; null when the two were not read close enough in time.
  _ptsGaps(pts) {
    var read = pts.map((p) => {
      var s = this._st(p.entity), v = this._numv(p.entity);
      return { v, t: Date.parse(s?.last_updated || s?.last_changed) };
    });
    return read.slice(1).map((x) => (x.v > 0 && read[0].v > 0 && Math.abs(x.t - read[0].t) <= ZL_PTS_NEAR ? x.v - read[0].v : null));
  },

  // A line per point: its name, what it reads, its lowest reading of the last 24 hours and when.
  _ptsRows(pts) {
    var lang = this._fmtLang();
    return pts.map((p, i) => {
      var v = this._numv(p.entity), d = this._ptsD?.by[p.entity];
      var low = d?.lo != null ? this._t('pts_min').replace('{v}', `${zlNum(lang, d.lo, 0)} V`).replace('{t}', this._voltTime(d.at)) : '';
      return `<button class="prow" data-more="${zlEsc(p.entity)}"><i class="pc${i}"></i><span class="pnm">${zlEsc(this._ptsName(p))}</span>` +
        `<b>${v > 0 ? `${zlEsc(zlNum(lang, v, 0))} V` : '—'}</b><span class="pmn">${zlEsc(low)}</span></button>`;
    }).join('');
  },

  _ptsDiff(pts) {
    var gaps = this._ptsGaps(pts);
    if (!gaps.length) return '';
    var near = gaps.map((g, i) => [g, i]).filter(([g]) => g !== null)
      .map(([g, i]) => `${this._ptsName(pts[i + 1])} ${Math.round(g) > 0 ? '+' : Math.round(g) < 0 ? '−' : ''}${zlNum(this._fmtLang(), Math.abs(Math.round(g)), 0)} V`);
    return `<div class="pdiff">${zlEsc(near.length ? `${this._t('pts_diff').replace('{n}', this._ptsName(pts[0]))} ${near.join(' · ')}` : this._t('pts_far'))}</div>`;
  },

  _ptsMini() {
    var pts = zlPoints(this._config);
    return pts.length ? `<div class="pts mini-pts">${this._ptsRows(pts)}</div>` : '';
  },

  _ptsHtml() {
    var pts = zlPoints(this._config);
    if (!pts.length) return '';
    var week = !!this._ptsWeek;
    var tab = (on, key) => `<button class="ptab" data-action="pts" data-span="${key}" aria-pressed="${on}">${zlEsc(this._t(key))}</button>`;
    return `<div class="section pts"><div class="section-title"><ha-icon icon="mdi:chart-line"></ha-icon><span>${zlEsc(this._t('pts_title'))}</span>` +
      `<span class="ptabs">${tab(!week, 'pts_24h')}${tab(week, 'pts_7d')}</span></div>${this._ptsChart(pts, week ? this._ptsW : this._ptsD, week)}${this._ptsRows(pts)}${this._ptsDiff(pts)}</div>`;
  },

  // The frame keeps its height before the answer and without any reading, so that nothing under it moves.
  _ptsChart(pts, data, week) {
    var all = data ? pts.flatMap((p) => data.by[p.entity]?.lines.flat() || []) : [];
    if (!all.length) return `<div class="vchart"><div class="vplot pnone">${data ? zlEsc(this._t('pts_none')) : ''}</div><div class="vaxis"></div></div>`;
    var lo = Math.min(...all.map((p) => p.v)), hi = Math.max(...all.map((p) => p.v));
    var pad = Math.max(1, (10 - (hi - lo)) / 2);
    var a = Math.floor(lo - pad), b = Math.ceil(hi + pad);
    var x = (t) => (((t - data.start) / (data.end - data.start)) * 100).toFixed(2);
    var y = (v) => (((b - v) / (b - a)) * 100).toFixed(2);
    var paths = pts.map((p, i) => (data.by[p.entity]?.lines || []).map((l) =>
      `<path class="pl pc${i}" d="${l.map((q, k) => `${k ? 'L' : 'M'}${x(q.t)} ${y(q.v)}`).join('')}${l.length === 1 ? 'h.01' : ''}"/>`).join('')).join('');
    var grid = [b, Math.round((a + b) / 2), a].map((v) => `<span class="vline" style="top:${y(v)}%"><em>${zlEsc(zlNum(this._fmtLang(), v, 0))}</em></span>`).join('');
    var n = week ? 7 : 4;
    var marks = Array.from({ length: n + 1 }, (_, k) => {
      var t = data.start + ((data.end - data.start) * k) / n;
      return `<span style="left:${((k / n) * 100).toFixed(1)}%">${zlEsc(week ? this._voltDate(t, { weekday: 'short' }) : this._voltTime(t))}</span>`;
    }).join('');
    return `<div class="vchart"><div class="vplot">${grid}<svg class="vsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg></div><div class="vaxis">${marks}</div></div>`;
  },

  // The section's own taps; true when it was one of them.
  _ptsAction(el) {
    if (el.dataset.action !== 'pts') return false;
    this._ptsWeek = el.dataset.span === 'pts_7d';
    this._update();
    return true;
  },
};

export var ZL_PTS_STYLES =
  '.pc0 { --pc: #1e88e5; } .pc1 { --pc: #f4511e; } .pc2 { --pc: #ab47bc; } .pc3 { --pc: #26a69a; }' +
  '.pl { fill: none; stroke: var(--pc); stroke-width: 2px; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; }' +
  '.pts .vsvg { overflow: hidden; } .vplot.pnone { display: grid; place-items: center; font-size: 12px; color: var(--secondary-text-color); }' +
  '.ptabs { margin-left: auto; display: flex; gap: 4px; } .ptab { min-height: 28px; padding: 2px 10px; border-radius: 14px; font-size: 12px; text-transform: none; letter-spacing: 0; color: var(--secondary-text-color); }' +
  '.ptab[aria-pressed="true"] { color: var(--primary-text-color); font-weight: 500; background: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }' +
  '.prow { display: flex; align-items: center; gap: 4px 8px; width: 100%; min-height: 32px; font-size: 13px; text-align: left; }' +
  '.prow i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--pc); } .prow b { font-weight: 500; white-space: nowrap; font-variant-numeric: tabular-nums; }' +
  '.prow .pnm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }' +
  '.prow .pmn { flex: none; min-width: 124px; text-align: right; font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; }' +
  '.mini-pts { display: flex; flex-direction: column; gap: 4px; } .mini-pts .prow { flex-wrap: wrap; min-height: 28px; } .mini-pts .pmn { min-width: 0; margin-left: auto; } .mini-pts .pnm { flex: 1 0 auto; max-width: 60%; margin-right: auto; }' +
  '.pdiff { font-size: 12px; color: var(--secondary-text-color); }';
