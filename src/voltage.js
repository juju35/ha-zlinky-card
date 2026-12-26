// ── Voltage over 30 days ─────────────────────────────────────────────────────
// The mains voltage day by day, against the limits it should stay within (230 V ± 10 %: 207 to 253 V in France), from the
// recorder's hourly statistics: the only trace Home Assistant keeps that long. Each hour gives its lowest, mean and highest
// reading, not the averages over ten minutes of the regulations: an indication, not a measurement.
import { zlEsc } from "./i18n-helpers.js";
import { zlDayLabel, zlNum } from "./formatting.js";

export var ZL_VOLT_DAYS = 30;
export var ZL_VOLT_LIMITS = [207, 253];
var ZL_VOLT_REFRESH = 3600000;
var ZL_VOLT_RETRY = 5 * 60000;
var ZL_VOLT_HOUR = 3600000;

// `voltage_limits: [low, high]`, the usual ones when they make no sense.
export function zlVoltLimits(c) {
  var l = Array.isArray(c?.voltage_limits) ? c.voltage_limits.map(Number) : [];
  return l.length === 2 && l.every((v) => Number.isFinite(v) && v > 0) && l[0] < l[1] ? l : ZL_VOLT_LIMITS;
}

// The day of an instant (YYYY-MM-DD) in Home Assistant's time zone.
function zlDayKeyFmt(tz) {
  var o = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...o, timeZone: tz || undefined });
  } catch (_e) {
    return new Intl.DateTimeFormat('en-CA', o);
  }
}

// Hourly statistics ({ phase id: rows }) as { lo, hi, days: [{ key, t, lo, hi, hours }], out }, null without any. `out`: the
// excursions, the latest first; the hours in a row past the same limit on the same phase are one, with its furthest value.
export function zlVoltage(byId, ids, [low, high], tz) {
  var fmt = zlDayKeyFmt(tz);
  var days = new Map(), out = [], lo = Infinity, hi = -Infinity;
  ids.forEach((id, phase) => {
    var open = {};
    (byId?.[id] || []).forEach((p) => {
      var t = typeof p.start === 'number' ? p.start : Date.parse(p.start);
      // A meter that restarts reads 0 V for a moment: a cut, not a voltage
      var min = Number(p.min), max = Number(p.max), mean = Number(p.mean);
      if (!Number.isFinite(t) || !(max > 0) || p.min == null) return;
      if (!(min > low / 2)) min = mean > low / 2 ? Math.min(mean, max) : max;
      if (!(max > low / 2)) return;
      if (!(mean >= min && mean <= max)) mean = (min + max) / 2;
      var key = fmt.format(t);
      var d = days.get(key);
      if (!d) { d = { key, t, lo: Infinity, hi: -Infinity, hours: [] }; days.set(key, d); }
      d.t = Math.min(d.t, t);
      d.lo = Math.min(d.lo, min);
      d.hi = Math.max(d.hi, max);
      d.hours.push({ t, lo: min, mean, hi: max, phase });
      lo = Math.min(lo, min);
      hi = Math.max(hi, max);
      [['hi', max > high, max - high, max], ['lo', min < low, min - low, min]].forEach(([kind, past, by, v]) => {
        if (!past) { open[kind] = null; return; }
        var e = open[kind];
        if (e && e.end === t) {
          e.end = t + ZL_VOLT_HOUR;
          if (Math.abs(by) > Math.abs(e.by)) { e.by = by; e.v = v; }
          return;
        }
        open[kind] = { kind, t, end: t + ZL_VOLT_HOUR, v, by, phase };
        out.push(open[kind]);
      });
    });
  });
  if (!days.size) return null;
  return { lo, hi, days: [...days.values()].sort((a, b) => a.t - b.t).slice(-ZL_VOLT_DAYS), out: out.sort((a, b) => b.t - a.t) };
}

// The answers stay from one card to the next: Home Assistant builds the cards again at every change of view, and a section
// coming in late would move the page.
var ZL_VOLT_CACHE = new Map();

// Volts rounded away from the limits: 206.6 V is under 207, and must not read "207 V".
function zlVolts(lang, v, [low, high]) {
  return `${zlNum(lang, v < low ? Math.floor(v) : v > high ? Math.ceil(v) : v, 0)} V`;
}

// Added to the card's class (base-card.js).
export var ZlVoltageMixin = {
  _voltIds(r) {
    if (r.linky || this._config.show_voltage === false) return [];
    var ent = r.ent;
    var ids = this._threePhase(ent) ? [ent.voltage, ent.voltage_b, ent.voltage_c] : [ent.voltage];
    return ids.filter((id) => id && this._st(id));
  },

  // 30 days of hourly statistics, one query an hour.
  _fetchVoltage(r) {
    var ids = this._voltIds(r);
    var limits = zlVoltLimits(this._config);
    var tz = this._hass.config?.time_zone;
    var key = ids.length && this._hass.callWS ? ids.join(',') : null;
    var hit = key && ZL_VOLT_CACHE.get(key);
    if (key && !hit?.wait && !(hit && Date.now() < hit.until)) {
      var entry = { rows: hit?.rows || null, until: Date.now() + ZL_VOLT_REFRESH };
      ZL_VOLT_CACHE.set(key, entry);
      entry.wait = Promise.resolve(this._hass.callWS({ type: 'recorder/statistics_during_period', statistic_ids: ids, period: 'hour', types: ['min', 'mean', 'max'],
        start_time: new Date(Math.floor(Date.now() / ZL_VOLT_HOUR) * ZL_VOLT_HOUR - (ZL_VOLT_DAYS - 1) * 86400000).toISOString(), units: { voltage: 'V' } }))
        .then((x) => { entry.rows = x || {}; })
        .catch(() => { entry.until = Date.now() + ZL_VOLT_RETRY; })
        .finally(() => { entry.wait = null; });
      hit = entry;
    }
    if (hit?.wait && this._voltWait !== hit.wait) {
      this._voltWait = hit.wait;
      hit.wait.then(() => this._update());
    }
    var rows = hit?.rows || null;
    if (this._voltFor?.rows === rows && this._voltFor.limits === String(limits) && this._voltFor.tz === tz) return;
    this._voltFor = { rows, limits: String(limits), tz };
    this._volt = rows ? zlVoltage(rows, ids, limits, tz) : null;
    this._voltVer = (this._voltVer || 0) + 1;
    if (!this._volt?.days.some((d) => d.key === this._voltDay)) this._voltDay = null;
  },

  // What of it is drawn, for the card's signature.
  _voltSig() { return [this._voltVer, this._voltOpen, this._voltDay, !!this._voltCopied]; },

  // "2 excursions in 30 days", when there are some.
  _voltStatus() {
    var n = this._volt?.out.length;
    return n ? this._t(n === 1 ? 'volt_out_one' : 'volt_out').replace('{n}', zlNum(this._fmtLang(), n, 0)) : '';
  },

  // The mini card's chip: the latest excursion and its day, else the voltage now.
  _voltChip(ent, volts) {
    var e = this._volt?.out[0];
    if (!e) {
      if (!(volts > 0)) return '';
      return `<button class="chip vchip" data-more="${zlEsc(ent.voltage)}"><ha-icon icon="mdi:sine-wave"></ha-icon>${zlEsc(zlNum(this._fmtLang(), volts, 0))} V</button>`;
    }
    var day = this._voltDate(e.t, { day: 'numeric', month: 'short' });
    var text = `${zlVolts(this._fmtLang(), e.v, zlVoltLimits(this._config))} · ${day}`;
    return `<button class="chip vchip ${e.kind}" data-more="${zlEsc(ent.voltage)}" title="${zlEsc(this._voltStatus())}"><ha-icon icon="mdi:sine-wave"></ha-icon>${zlEsc(text)}</button>`;
  },

  _voltDate(t, o) {
    var tz = this._hass.config?.time_zone;
    try {
      return new Intl.DateTimeFormat(this._fmtLang(), { ...o, timeZone: tz || undefined }).format(t);
    } catch (_e) {
      return new Intl.DateTimeFormat(this._fmtLang(), o).format(t);
    }
  },

  _voltTime(t) {
    var f = this._hass.locale?.time_format;
    return this._voltDate(t, { hour: 'numeric', minute: '2-digit', hour12: f === '12' ? true : f === '24' ? false : undefined });
  },

  // One line while all is well, open by itself with an excursion; a tap says otherwise.
  _voltHtml(ent) {
    var v = this._volt;
    if (!v) return '';
    var lang = this._fmtLang(), limits = zlVoltLimits(this._config);
    var V = (x) => zlVolts(lang, x, limits);
    var open = this._voltOpen ?? v.out.length > 0;
    var range = this._t('volt_range').replace('{lo}', zlNum(lang, v.lo < limits[0] ? Math.floor(v.lo) : v.lo, 0)).replace('{hi}', V(v.hi));
    var head = `<button class="vhead" data-action="volt" aria-expanded="${open}"><ha-icon icon="mdi:sine-wave"></ha-icon><span class="vt">${zlEsc(this._t('volt_title'))}</span>` +
      `<span class="va">${zlEsc(range)}</span><ha-icon class="chev" icon="${open ? 'mdi:chevron-down' : 'mdi:chevron-right'}"></ha-icon></button>`;
    if (!open) return `<div class="section volt">${head}</div>`;
    var day = v.days.find((d) => d.key === this._voltDay);
    return `<div class="section volt">${head}${day ? this._voltDayHtml(day, limits, V) : this._voltMonthHtml(v, limits, V)}` +
      this._voltListHtml(v, V, this._threePhase(ent)) + '</div>';
  },

  // The scale of a chart: a little past the limits, or past what went further. Returns the % from the top of a voltage.
  _voltScale(lo, hi, [low, high]) {
    var a = Math.min(low - 6, lo - 3), b = Math.max(high + 6, hi + 3);
    return (x) => (((b - x) / (b - a)) * 100).toFixed(2);
  },

  // 30 days: a bar per day from its lowest to its highest reading, what is past a limit in its colour. A tap opens a day.
  _voltMonthHtml(v, limits, V) {
    var y = this._voltScale(v.lo, v.hi, limits);
    var [low, high] = limits;
    var n = v.days.length;
    var bar = (cls, top, bottom) => `<i class="${cls}" style="top:${y(top)}%;height:${(y(bottom) - y(top)).toFixed(2)}%"></i>`;
    var bars = v.days.map((d) => {
      var label = zlEsc(`${zlDayLabel(this._fmtLang(), d.t, this._hass.config?.time_zone)} · ${V(d.lo)} – ${V(d.hi)}`);
      // A whole day past a limit has nothing between them: its bar stops at its own nearest reading
      var past = (d.hi > high ? bar('hi', d.hi, Math.max(d.lo, high)) + `<b class="hi" style="bottom:${(100 - y(d.hi)).toFixed(2)}%">${zlEsc(V(d.hi).replace(' V', ''))}</b>` : '') +
        (d.lo < low ? bar('lo', Math.min(d.hi, low), d.lo) + `<b class="lo" style="top:${y(d.lo)}%">${zlEsc(V(d.lo).replace(' V', ''))}</b>` : '');
      return `<button class="vday" data-action="volt-day" data-key="${d.key}" title="${label}" aria-label="${label}">${d.lo <= high && d.hi >= low ? bar('in', Math.min(d.hi, high), Math.max(d.lo, low)) : ''}${past}</button>`;
    }).join('');
    var at = n < 8 ? [0, n - 1] : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
    // The meter may have been silent for days: the last one is then a date as the others
    var today = zlDayKeyFmt(this._hass.config?.time_zone).format(Date.now());
    var marks = [...new Set(at)].map((i) => `<span style="left:${(((i + 0.5) / n) * 100).toFixed(1)}%">${zlEsc(v.days[i].key === today ? this._t('today') : this._voltDate(v.days[i].t, { day: 'numeric', month: 'short' }))}</span>`).join('');
    return this._voltFrame(y, limits, `<div class="vbars">${bars}</div>`, marks);
  },

  _voltFrame(y, [low, high], body, marks) {
    var mid = Math.round((low + high) / 2);
    return `<div class="vchart"><div class="vplot"><span class="vband" style="top:${y(high)}%;height:${(y(low) - y(high)).toFixed(2)}%"></span>` +
      [[high, 'lim'], [mid, ''], [low, 'lim']].map(([x, cls]) => `<span class="vline ${cls}" style="top:${y(x)}%"><em>${zlEsc(zlNum(this._fmtLang(), x, 0))}</em></span>`).join('') +
      `${body}</div><div class="vaxis">${marks}</div></div>`;
  },

  // One day hour by hour: the mean as a line, the lowest and highest readings as a band.
  _voltDayHtml(d, limits, V) {
    var lo = d.lo, hi = d.hi, [low, high] = limits;
    var y = this._voltScale(lo, hi, limits);
    // The three phases together: the lowest, the mean of the means, the highest of each hour
    var hours = new Map();
    d.hours.forEach((h) => {
      var x = hours.get(h.t) || { t: h.t, lo: h.lo, hi: h.hi, sum: 0, n: 0 };
      x.lo = Math.min(x.lo, h.lo);
      x.hi = Math.max(x.hi, h.hi);
      x.sum += h.mean;
      x.n += 1;
      hours.set(h.t, x);
    });
    var hourOf = (t) => Number(this._voltDate(t, { hour: '2-digit', hourCycle: 'h23' }).replace(/\D/g, '')) % 24;
    var pts = [...hours.values()].sort((a, b) => a.t - b.t).map((h) => ({ ...h, x: ((hourOf(h.t) + 0.5) / 24) * 100, mean: h.sum / h.n }));
    var path = (k) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${y(p[k])}`).join('');
    var back = [...pts].reverse().map((p) => `L${p.x.toFixed(2)} ${y(p.lo)}`).join('');
    var svg = `<svg class="vsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="varea" d="${path('hi')}${back}Z"/><path class="vmean" d="${path('mean')}"/></svg>`;
    var dots = [[hi > high && 'hi', 'hi', hi], [lo < low && 'lo', 'lo', lo]].filter(([on]) => on).map(([cls, k, x]) => {
      var p = pts.find((h) => h[k] === x);
      return `<span class="vdot ${cls}${p.x > 80 ? ' end' : ''}" style="left:${p.x.toFixed(2)}%;top:${y(x)}%"><em>${zlEsc(V(x))}</em></span>`;
    }).join('');
    var marks = [0, 6, 12, 18, 24].map((h) => `<span style="left:${((h / 24) * 100).toFixed(1)}%">${h} h</span>`).join('');
    var mean = pts.reduce((s, p) => s + p.mean, 0) / pts.length;
    var tile = (k, x, cls) => `<div class="tile"><span class="tl">${zlEsc(this._t(k))}</span><span class="tv ${cls}">${zlEsc(V(x))}</span></div>`;
    return `<div class="vdhead"><b>${zlEsc(this._voltDate(d.t, { weekday: 'long', day: 'numeric', month: 'long' }))}</b>` +
      `<button class="vbtn" data-action="volt-day" data-key="${d.key}"><ha-icon icon="mdi:close"></ha-icon>${zlEsc(this._t('volt_close'))}</button></div>` +
      this._voltFrame(y, limits, svg + dots, marks) +
      `<div class="tiles">${tile('volt_low', lo, lo < low ? 'lo' : '')}${tile('volt_mean', mean, '')}${tile('volt_high', hi, hi > high ? 'hi' : '')}</div>`;
  },

  _voltSlot(e) {
    return this._t('volt_slot').replace('{d}', zlDayLabel(this._fmtLang(), e.t, this._hass.config?.time_zone))
      .replace('{a}', this._voltTime(e.t)).replace('{b}', this._voltTime(e.end));
  },

  _voltName(e, V, phases) {
    return this._t(e.kind === 'hi' ? 'volt_peak' : 'volt_dip').replace('{v}', V(e.v)) + (phases ? ` · L${e.phase + 1}` : '');
  },

  _voltBy(e) {
    return `${e.by > 0 ? '+' : '−'}${zlNum(this._fmtLang(), Math.max(1, Math.ceil(Math.abs(e.by))), 0)} V`;
  },

  // The latest excursions, and the whole record to copy for the grid operator.
  _voltListHtml(v, V, phases) {
    if (!v.out.length) return '';
    var rows = v.out.slice(0, 4).map((e) => `<div class="vout ${e.kind}"><span class="vic"><ha-icon icon="${e.kind === 'hi' ? 'mdi:arrow-up-bold' : 'mdi:arrow-down-bold'}"></ha-icon></span>` +
      `<span class="vtx"><b>${zlEsc(this._voltName(e, V, phases))}</b><small>${zlEsc(this._voltSlot(e))}</small></span><span class="vby">${zlEsc(this._voltBy(e))}</span></div>`).join('');
    var more = v.out.length > 4 ? `<div class="vmore">${zlEsc(this._t('volt_more').replace('{n}', zlNum(this._fmtLang(), v.out.length - 4, 0)))}</div>` : '';
    return `<div class="vouts">${rows}${more}</div><div class="vcopy"><button class="vbtn acc" data-action="volt-copy"><ha-icon icon="${this._voltCopied ? 'mdi:check' : 'mdi:content-copy'}"></ha-icon>` +
      `${zlEsc(this._t(this._voltCopied ? 'volt_copied' : 'volt_copy'))}</button><span>${zlEsc(this._t('volt_note'))}</span></div>`;
  },

  // The record as text: the period, the limits, every excursion, what the figures are.
  _voltText() {
    var v = this._volt, limits = zlVoltLimits(this._config), lang = this._fmtLang();
    var V = (x) => zlVolts(lang, x, limits);
    var phases = this._threePhase(this._r.ent);
    var day = (t) => this._voltDate(t, { day: 'numeric', month: 'long', year: 'numeric' });
    return [
      `${this._config.name || this._t('title')} · ${this._t('volt_title')}`,
      `${day(v.days[0].t)} – ${day(v.days[v.days.length - 1].t)}`,
      this._t('volt_limits').replace('{lo}', zlNum(lang, limits[0], 0)).replace('{hi}', `${zlNum(lang, limits[1], 0)} V`),
      this._t('volt_range').replace('{lo}', zlNum(lang, Math.floor(v.lo), 0)).replace('{hi}', V(v.hi)),
      '',
      ...[...v.out].reverse().map((e) => `- ${this._voltSlot(e)} : ${this._voltName(e, V, phases)} (${this._voltBy(e)})`),
      '',
      this._t('volt_note_long'),
    ].join('\n');
  },

  // Home Assistant opened over http has no clipboard API: a hidden field then, without moving the page.
  async _voltCopy() {
    var text = this._voltText();
    try {
      await navigator.clipboard.writeText(text);
    } catch (_e) {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(area);
      area.focus({ preventScroll: true });
      area.select();
      var ok = document.execCommand('copy');
      area.remove();
      if (!ok) return;
    }
    this._voltCopied = true;
    this._update();
    clearTimeout(this._voltTimer);
    this._voltTimer = setTimeout(() => { this._voltCopied = false; this._update(); }, 2500);
  },

  // The section's own taps; true when it was one of them.
  _voltAction(el) {
    var a = el.dataset.action;
    if (a === 'volt') {
      this._voltOpen = el.getAttribute('aria-expanded') !== 'true';
      this._voltDay = null;
    } else if (a === 'volt-day') this._voltDay = this._voltDay === el.dataset.key ? null : el.dataset.key;
    else if (a === 'volt-copy') { this._voltCopy(); return true; }
    else return false;
    this._update();
    return true;
  },
};

export var ZL_VOLT_STYLES =
  '.vhead { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; font-size: 12px; color: var(--secondary-text-color); }' +
  '.vhead ha-icon { --mdc-icon-size: 16px; flex: none; } .vhead .chev { --mdc-icon-size: 18px; }' +
  '.vhead .vt { font-weight: 500; text-transform: uppercase; letter-spacing: .04em; } .vhead .va { flex: 1; min-width: 0; text-align: right; font-size: 11px; font-variant-numeric: tabular-nums; }' +
  '.volt { --v-ok: var(--success-color, #43a047); }' +
  '.hi { --v: var(--error-color, #db4437); } .lo { --v: var(--warning-color, #ffa600); }' +
  '.vchart { padding: 8px 0 0 30px; }' +
  '.vplot { position: relative; height: 128px; } .vplot > * { position: absolute; }' +
  '.vband { left: 0; right: 0; background: color-mix(in srgb, var(--v-ok) 9%, transparent); }' +
  '.vline { left: 0; right: 0; border-top: 1px dotted var(--divider-color, rgba(127,127,127,.3)); }' +
  '.vline.lim { border-top: 1px dashed color-mix(in srgb, var(--error-color, #db4437) 60%, transparent); }' +
  '.vline em { position: absolute; right: 100%; top: 0; transform: translateY(-50%); margin-right: 6px; font-style: normal; font-size: 10px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }' +
  '.vbars { inset: 0; display: flex; }' +
  '.vday { flex: 1; min-width: 0; position: relative; height: 100%; border-radius: 3px; } .vday:hover { background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); }' +
  '.vday i { position: absolute; left: 22%; right: 22%; min-height: 3px; border-radius: 3px; background: var(--v, var(--v-ok)); }' +
  '.vday b { position: absolute; left: 50%; transform: translateX(-50%); font-size: 10px; line-height: 14px; color: color-mix(in srgb, var(--v) 72%, var(--primary-text-color)); }' +
  '.vaxis { position: relative; height: 14px; margin-top: 6px; font-size: 10px; color: var(--secondary-text-color); }' +
  '.vaxis span { position: absolute; transform: translateX(-50%); white-space: nowrap; } .vaxis span:first-child { left: 0 !important; transform: none; } .vaxis span:last-child { left: auto !important; right: 0; transform: none; }' +
  '.vsvg { inset: 0; width: 100%; height: 100%; overflow: visible; } .varea { fill: color-mix(in srgb, var(--v-ok) 30%, transparent); }' +
  '.vmean { fill: none; stroke: var(--v-ok); stroke-width: 2px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }' +
  '.vdot { width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--v); }' +
  '.vdot em { position: absolute; left: 13px; top: -4px; font: 600 11px/16px inherit; font-style: normal; font-size: 11px; line-height: 16px; font-weight: 600; white-space: nowrap; color: color-mix(in srgb, var(--v) 72%, var(--primary-text-color)); }' +
  '.vdot.end em { left: auto; right: 13px; }' +
  '.tv.hi, .tv.lo { color: color-mix(in srgb, var(--v) 72%, var(--primary-text-color)); }' +
  '.vdhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 14px; } .vdhead b { font-weight: 500; } .vdhead b::first-letter { text-transform: uppercase; }' +
  '.vbtn { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 4px 12px; border-radius: 16px; font-size: 12px; font-weight: 500; border: 1px solid color-mix(in srgb, var(--primary-text-color) 24%, transparent); }' +
  '.vbtn:hover { background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); } .vbtn ha-icon { --mdc-icon-size: 16px; }' +
  '.vbtn.acc { flex: none; border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 60%, transparent); color: color-mix(in srgb, var(--primary-color, #03a9f4) 65%, var(--primary-text-color)); }' +
  '.vouts { display: flex; flex-direction: column; } .vout { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.2)); }' +
  '.vic { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; --mdc-icon-size: 16px; color: var(--v); background: color-mix(in srgb, var(--v) 16%, transparent); }' +
  '.vtx { flex: 1; min-width: 0; } .vtx > * { display: block; } .vtx b { font-size: 13px; font-weight: 500; } .vtx small { font-size: 11px; color: var(--secondary-text-color); }' +
  '.vby { font-size: 13px; font-weight: 500; white-space: nowrap; color: color-mix(in srgb, var(--v) 72%, var(--primary-text-color)); }' +
  '.vmore { padding: 7px 0 0; font-size: 11px; color: var(--secondary-text-color); }' +
  '.vcopy { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 4px; font-size: 11px; color: var(--secondary-text-color); }' +
  '.vrow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; }' +
  '.chip.vchip { --v: var(--success-color, #43a047); background: color-mix(in srgb, var(--v) 14%, transparent); color: color-mix(in srgb, var(--v) 60%, var(--primary-text-color)); }' +
  '.chip.vchip.hi { --v: var(--error-color, #db4437); } .chip.vchip.lo { --v: var(--warning-color, #ffa600); }' +
  // The header's icon and pill speak of the excursions, the readings keep the load's colour.
  '.zl-volt { --zl-color: var(--warning-color, #ffa600); }';
