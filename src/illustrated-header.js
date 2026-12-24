import { zlEsc } from "./i18n-helpers.js";

// A contract's label that names both periods (`H PLEINE/CREUSE`, `HP/HC`), in upper case: not the current one (#112).
export function zlNamesBoth(t) {
  return (/CREUS/.test(t) && /PLEIN/.test(t)) || (/\bHC\b/.test(t) && /\bHP\b/.test(t));
}

// ── Illustrated header ───────────────────────────────────────────────────────
// Tariff period from the meter's label: off-peak (`HC..`, `HEURE CREUSE`, `HCJB`…), peak (`HP..`, `HPJR`,
// `HEURES PLEINES`…), English labels (`OFF PEAK`, `PEAK`), else null (Base, EJP, a tier number, an unknown label).
export function zlPeriod(text) {
  var t = String(text || '').trim().toUpperCase();
  if (!t || zlNamesBoth(t)) return null;
  if (/^HC|\bHC\b|CREUS|OFF.?PEAK/.test(t)) return 'hc';
  if (/^HP|\bHP\b|PLEIN|PEAK/.test(t)) return 'hp';
  return null;
}

// The tariff on the meter's own screen, 7 characters: `H PLEIN` / `H CREUS` for LTARF's `HEURE PLEINE` / `HEURE CREUSE`,
// as the Linky writes them.
export function zlTariffLabel(text) {
  return String(text || '').toUpperCase().trim().replace(/\s+/g, ' ').replace(/^HEURES? (?=PLEIN|CREUS)/, 'H ').slice(0, 7);
}

// Night picture: forced by illustration_theme, else Home Assistant's dark theme alone (a light theme keeps the day
// picture after sunset).
export function zlIsNight(hass, config) {
  var theme = config?.illustration_theme;
  if (theme === 'night') return true;
  if (theme === 'day') return false;
  return !!hass?.themes?.darkMode;
}


// The banner's picture, 230 × 80 (x 200 to 430; 1 unit = 1 px) at the right of the banner, fading in after the title: the
// meter in its cabinet on the garden wall, under the overhead line. By state: the current comes from the line while
// consuming, in the status color; from the solar panels on the hedge, and back to the line, while producing; the meter is
// grey with a red cross offline. The off-peak / peak badge (moon or sun) hangs beside the cabinet. `reading`: what its small
// screen shows. The big meter is drawn in the card's body. No ids: several cards on a page cannot clash.
export function zlSceneSvg(state, period, night, reading) {
  var k = (day, dark) => (night ? dark : day);
  var off = state === 'off', prod = state === 'prod';
  var stars = night ? '<g fill="#fff" opacity=".8"><circle cx="210" cy="28" r=".7"/><circle cx="222" cy="6" r=".6"/><circle cx="258" cy="34" r=".6"/><circle cx="308" cy="8" r=".7"/><circle cx="324" cy="26" r=".6"/><circle cx="394" cy="30" r=".6"/></g>' : '';
  var badge = period
    ? '<g class="zl-contactor"><circle cx="412" cy="63" r="9.5" fill="#24384f" stroke="#fff" stroke-width="1.2"/>' +
      (period === 'hc'
        ? '<path class="zl-moon" d="M414.6 57.200a6.5 6.5 0 1 0 3 9.400a5.6 5.6 0 0 1 -3 -9.400Z"/>'
        : `<circle class="zl-sun" cx="412" cy="63" r="3.2"/><g class="zl-rays">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M412 58v-1.8" transform="rotate(${a} 412 63)"/>`).join('')}</g>`) +
      '</g>'
    : '';
  var panels = prod ? `<g class="zl-panel"><path d="M222 52h20l-8 -20h-20Z" fill="${k("#2a6be0", "#1f4a9a")}" stroke="#cfe0ff" stroke-width=".9"/><path d="M232 52l-8 -20M218 42h20" stroke="#9fc0ff" stroke-width="0.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M246 52h20l-8 -20h-20Z" fill="${k("#2a6be0", "#1f4a9a")}" stroke="#cfe0ff" stroke-width=".9"/><path d="M256 52l-8 -20M242 42h20" stroke="#9fc0ff" stroke-width="0.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M270 52h20l-8 -20h-20Z" fill="${k("#2a6be0", "#1f4a9a")}" stroke="#cfe0ff" stroke-width=".9"/><path d="M280 52l-8 -20M266 42h20" stroke="#9fc0ff" stroke-width="0.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="zl-pvflow" d="M292 42Q318 38 344 40"/></g>` : '';
  var line = off ? '' : prod ? '<path class="zl-flow out" d="M392 16Q398 16 403 10"/>' : '<path class="zl-flow" d="M404 9Q392 24 378 22"/>';
  var value = String(reading || '');
  var meter = `<g transform="translate(30 0)"><rect x="302" y="14" width="60" height="66" fill="${k("#eceae1", "#7b8592")}" rx="2" stroke="#b3ad9d"/><rect x="306" y="18" width="52" height="58" fill="${k("#c9c5b8", "#46505c")}" rx="1"/>` +
    `<rect x="316" y="22" width="32" height="48" rx="3" fill="${off ? '#a2aab3' : '#b6ce35'}"/>` +
    '<text x="332" y="31" text-anchor="middle" font-size="6.5" font-weight="700" fill="#3d4a10">Linky</text><rect x="320" y="34" width="24" height="12" fill="#26331a" rx="1"/>' +
    `<text x="332" y="42.3" text-anchor="middle" font-size="${value.length > 5 ? 5.5 : 7}" font-weight="700" fill="${off ? '#8b98a8' : '#d5f07a'}">${zlEsc(off ? '- - -' : value)}</text>` +
    `<g fill="${off ? '#7d8691' : '#7a9418'}"><circle cx="325" cy="53" r="2.2"/><circle cx="339" cy="53" r="2.2"/><path d="M326 61h12v1.600H326Z"/></g>` +
    `<circle class="${off ? '' : 'zl-led'}" cx="344" cy="26" r="1.5" fill="${off ? '#7d8691' : '#2fb457'}"/>` +
    `<path d="M362 14l13 -5V74l-13 6Z" fill="${k("#efece2", "#7b8592")}" stroke="#b3ad9d" stroke-width=".8"/><path d="M368 34l-4 7h3l-1 6l5 -8h-3.5Z" fill="#ffb400"/>` +
    (off ? '<circle cx="332" cy="56" r="8" fill="#e5383b" stroke="#fff" stroke-width="1.5"/><path d="M328.96 52.96l6.08 6.08M335.04 52.96l-6.08 6.08" stroke="#fff" stroke-width="2.16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</g>';
  return `<svg class="zl-scene" viewBox="200 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">${stars}${night ? `<circle cx="238" cy="17" r="19.5" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="238" cy="17" r="6.5" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="236" cy="15.5" r="1.56"/><circle cx="240.2" cy="18.4" r="1.95"/><circle cx="237.4" cy="20.4" r="0.97"/></g>` : `<circle cx="238" cy="17" r="22.5" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="238" cy="17" r="7.5" fill="#ffb400"/>`}<g transform="translate(276 16) scale(0.7)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><path d="M200 68Q230 65 268 56T372 58T430 52V80H200Z" fill="${k("#b2daa4", "#214250")}"/><path d="M200 76T330 70T430 73V80H200Z" fill="${k("#85c366", "#1e4536")}"/><path d="M414 80V6M402 12h24" stroke="${k("#8a6038", "#5b4130")}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M404 12V8" stroke="#5fb8d8" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M424 12V8" stroke="#5fb8d8" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M404 9Q392 26 366 24" stroke="${k("#4c5c6e", "#9fb0c8")}" stroke-width="1.1" fill="none" stroke-linecap="round"/><g transform="translate(206 66) scale(1.7)" fill="${k("#73b22f", "#2b5539")}"><circle cx="-6" cy="-3.5" r="4.5"/><circle cx="0" cy="-6" r="5.5"/><circle cx="6.5" cy="-4" r="5"/><rect x="-10.5" y="-4" width="22" height="4" rx="2"/></g><g transform="translate(226 66) scale(1.7)" fill="${k("#73b22f", "#2b5539")}"><circle cx="-6" cy="-3.5" r="4.5"/><circle cx="0" cy="-6" r="5.5"/><circle cx="6.5" cy="-4" r="5"/><rect x="-10.5" y="-4" width="22" height="4" rx="2"/></g><g transform="translate(246 66) scale(1.7)" fill="${k("#73b22f", "#2b5539")}"><circle cx="-6" cy="-3.5" r="4.5"/><circle cx="0" cy="-6" r="5.5"/><circle cx="6.5" cy="-4" r="5"/><rect x="-10.5" y="-4" width="22" height="4" rx="2"/></g><g transform="translate(266 66) scale(1.7)" fill="${k("#73b22f", "#2b5539")}"><circle cx="-6" cy="-3.5" r="4.5"/><circle cx="0" cy="-6" r="5.5"/><circle cx="6.5" cy="-4" r="5"/><rect x="-10.5" y="-4" width="22" height="4" rx="2"/></g><g transform="translate(286 66) scale(1.7)" fill="${k("#73b22f", "#2b5539")}"><circle cx="-6" cy="-3.5" r="4.5"/><circle cx="0" cy="-6" r="5.5"/><circle cx="6.5" cy="-4" r="5"/><rect x="-10.5" y="-4" width="22" height="4" rx="2"/></g>
    ${panels}<rect x="200" y="56" width="230" height="24" fill="${k("#d9ceba", "#4e4a3e")}"/><rect x="198" y="53" width="234" height="4" fill="${k("#a9a296", "#4a463d")}" rx="1"/><path d="M${Array.from({ length: 10 }, (_, i) => `${206 + i * 24} 57v11M${218 + i * 24} 68v12`).join('M')}M200 68H430" stroke="${k("#b9ad95", "#3d3a30")}" stroke-width=".8" fill="none"/>
    ${meter}${line}${badge}</svg>`;
}

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".zl-scene")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};
