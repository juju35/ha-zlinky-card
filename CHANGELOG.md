# Changelog

## 1.31.0 - 2027-01-02

### Features
- **Voltage by point**: `voltage_points` puts up to four voltage sensors on one chart, over 24 hours or 7 days, with the current value and the lowest reading of the day for each, on the mini card too. Holes stay holes, and a difference is only given between readings less than 5 minutes apart (#124).

## 1.30.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.29.0 - 2026-12-26

### Features
- **`billing_start_day`**: the day of the month your bill starts on, 1 to 28. This month, last month, the month-end estimate and the off-peak share then follow the bill, from the 15th to the 15th for example, instead of the calendar month; also with HA Linky and in the visual editor (#114).

## 1.28.0 - 2026-12-26

### Features
- **Voltage over 30 days**: a bar per day against the limits (207 to 253 V, `voltage_limits` for others). One line while all is well; with a peak or a dip, the section opens by itself with its day, its hour and by how much, and the header's pill counts them. A tap on a day shows it hour by hour.
- **Copy the record**: every excursion of the 30 days as text, for your grid operator.
- Mini card: the voltage beside the reading, or its latest peak or dip and the day.
- `show_voltage: false` removes the section and the chip.

## 1.27.1 - 2026-12-24

### Fixes
- Zigbee2MQTT: the header, the current tier, its price and the Tempo color follow the current tariff period (LTARF, `current_price`, or PTEC in historical mode), no longer the contract's name (`current_tarif`: `H PLEINE/CREUSE`, `TEMPO`), which read "Off-peak" all day (#112).
- A label that names both periods (`H PLEINE/CREUSE`, `HP/HC`) is no longer taken for off-peak.
- The meter's TARIF screen reads `H PLEIN` / `H CREUS` for `HEURE PLEINE` / `HEURE CREUSE`, instead of `HEURE P`.

## 1.27.0 - 2026-12-22

### Features
- The illustrated header is redrawn, day and night: the Linky meter in its cabinet on the garden wall, under the overhead line, its small screen showing the live power.
- The states stay: the current comes from the line while consuming, from solar panels and back to the line while producing, a moon or a sun tells the off-peak and peak hours, and the meter turns grey with a red cross offline.
- The picture fades in right of the text, whatever the length of the title and the width of the card.

## 1.26.0 - 2026-12-22

### Features
- Mini card: the Linky meter moves from the banner to the card's body, at the left of the reading, the load gauge, today's line and the Tempo dots, its screen easier to read. The banner draws the distribution board, the bulb (or the solar panel) and the off-peak / peak contactor, like the full card's. On a narrow card, today's line and the Tempo dots take the full width under the meter.
- Mini card: `meter_size` scales the meter in the body, up to 36 % of the card's width; the banner keeps its 90 px.

## 1.25.0 - 2026-12-21

### Features
- D-1 statistics (`linky_statistics`): a fourth tile gives this month's off-peak share when some of the statistics are off-peak (named so in `tiers`, else ids ending in `_hc`), all colors added up on Tempo. With `hc_hours`, it is set against the share of the day the off-peak hours cover, in green above it.
- Visual editor: with HA Linky or energy statistics, the off-peak hours are set next to the tier names.

## 1.24.0 - 2026-12-21

### Features
- `linky_statistics`: read any long-term energy statistics in the D-1 mode of HA Linky, such as MyElectricalData's off-peak and peak ones. The statistics are added up for yesterday, the tiles, the 30 daily bars, a day hour by hour and the contract comparison; with several, the n-th is tier n, so one price per tier prices each one's kWh. Available in the visual editor.

## 1.23.6 - 2026-12-14

### Fixes
- Illustrated header: the off-peak / peak period (moon or sun, "Off-peak" / "Peak" label) is now shown when the meter gives a tier number (ZHA's `active_register_tier_delivered`) — through the configured `tiers` name, else, with more than one index in use, off-peak on the odd indexes and peak on the even ones; a single index in use (Base) names no period. English labels (`OFF PEAK`, `PEAK`) are recognized too.

## 1.23.5 - 2026-12-10

### Fixes
- Translations: a card built before its language file had loaded (masonry view, cached view, cold start of the companion app) is now redrawn in its language too, attached to the page or not. A language file that fails to load is fetched again (after 1, 2, 4, 8 then 16 s), and the language picked in Home Assistant is preloaded along with the page's.
- Tiles: the index and summary tiles use the 10 px radius of the other ha-* cards.

## 1.23.4 - 2026-12-10

### Fixes
- Status pill: placed again whenever the card's width changes, even by a fraction of a pixel. The width was rounded, so a card crossing a CSS breakpoint by a quarter of a pixel kept the old placement, the title cut beside the label.
- Status pill: a title or a label cut by less than a pixel is now seen — their whole widths are measured from their text (fractional), not from the whole-pixel scroll and client widths.

## 1.23.3 - 2026-11-24

### Maintenance
- The card source is split into ES modules: `src/` (entry `src/index.js`), cut at its sections, with the translations in one file per language (`i18n/<lang>.js`). `scripts/bundle.mjs` concatenates them back, in their original order, into the same single file and per-language files as before; the tests evaluate that bundle.

## 1.23.2 - 2026-11-22

### Performance
- Card picker: the previews are back (`preview: true`), and light. Each card's preview is drawn only once it scrolls into view of Home Assistant's card picker, which otherwise builds the preview of every card at once: until then it holds Home Assistant's state (no render, no history request, no animation). On a dashboard or in the card editor the card is drawn as before.

## 1.23.1 - 2026-11-22

### Performance
- Card picker: the cards no longer ask Home Assistant for a live preview (`preview: false` in `window.customCards`). The picker drew every card at once (history requests, animations), which made the list slow to open; it now shows each card's description instead.

## 1.23.0 - 2026-11-22

### Features
- HA Linky support (#77): `linky_prm` points the card at the statistics the [HA Linky](https://github.com/bokub/ha-linky) app imports (`linky:<PRM>`, and `linky:<PRM>_cost` for the cost), for setups without a ZLinky. The meter shows yesterday, this week, this month and last month, the pill says *Data D-1*, the tiles show this week, this month and last month, the last 30 days are drawn as bars and a tap on a bar opens that day hour by hour (off-peak hours tinted with `hc_hours`). The cost section and the contract comparison work on these statistics too. Translated in every language, and in the visual editor.

### Maintenance
- README: HA Linky in the supported integrations, with its logo, a section and its screenshots (`card-linky`, light and dark).

## 1.22.0 - 2026-11-20

### Features
- Visual editor: *Load pill* toggle (`show_load_pill`), translated in every language.

### Fixes
- Switching Home Assistant to the dark theme (or back) redraws the illustrated header at once, instead of at the next meter reading.
- The mini card goes back to its compact view when it leaves the page (another view, a conditional card hidden), as the other mini cards.
- Frosted chips on the banner get the `-webkit-backdrop-filter` prefix for older Safari and the iOS companion app.
- The status pill is measured again once Home Assistant's card frame has drawn its content (it has no size before), so that it is in its place from the first frame instead of moving at the next resize.
- The unfolded mini card folds back on a tap anywhere else on iOS too (Safari and the companion app send no click for a tap on a non-clickable spot): a press and a release outside the card are caught on the pointer, as on the other mini cards.

### Maintenance
- README: the options table has a *Card* column (both / full / mini) like the other ha-* cards, instead of a *Required* column.
- Browser test that state updates never replace the card's nodes nor change its height (an unrelated entity changes nothing; the card's own readings are patched in place).

## 1.21.1 - 2026-11-18

### Fixes
- Illustrated header: `auto` now follows the Home Assistant theme alone — a light theme keeps the day picture after sunset, a dark theme still shows the night one.

## 1.21.0 - 2026-11-17

### Features
- **Illustrated header** (both cards): a 90 px animated banner edge to edge at the top of the card, the enlarged Linky meter (the card's own drawing, its live screen and blinking LED) in its technical-sheath panel on the right, a tiled floor strip along the bottom, the title, subtitle and status pill on the wall at the left. The scene follows the meter: **consuming** (current flowing to a lit bulb, faster as the load rises), **producing** (current flowing back from a solar panel, in green — a negative active power or the injection index rising), and the **off-peak / peak** contactor (moon or sun, from the tariff period, also named in the subtitle). The header icon (a flash) always takes the status color: green / orange / red load, green while producing, grey offline. On the full card and the unfolded mini card the meter is no longer drawn in the banner: it stands big in the card's body (about 165 px wide on a 460 px card, 110 px on a narrow one, scaled by `meter_size`), its screen readable, with the reading, its chips, the load bar and the today / yesterday / this month tiles beside it (the tiles under them on a narrow card), so the card is shorter; the banner draws a distribution board (breakers, the off-peak / peak contactor, the main breaker) feeding the bulb or fed by the solar panel, smaller on narrow cards (the board alone at 270 px or less), and the title and the status pill get the rest of its width. The compact mini card keeps the meter in its panel on the banner.
- **Night mode** for the illustration: night when `sun.sun` is below the horizon or Home Assistant's theme is dark; force it with `illustration_theme: day | night`. `illustration: false` keeps the classic header with the meter beside the reading (as does `icon`). Both options are in the visual editor of both cards. `meter_size` scales the banner's meter; above 100 the banner grows with it.
- **Status pill** right after the title on its row (8 px gap, centred on the title), in the icon's status colour, frosted on the banner day and night; its place is measured in every language: right after the title only when the whole title and the whole label fit there, otherwise on its own line under the subtitle (then kept to one line); when the label would still be cut or leave the banner above its floor strip, and on a card of 200 px or less, only its dot shows. Below 340 px the meter and its panel are drawn smaller (80 %, then 65 %) so that the title stays whole and the pill keeps its label.
- Mini card: the expand / collapse button sits in the banner's top right corner (24 px, frosted), the meter's panel steps aside from it.
- The banner's title block now stops at the meter's picture instead of running under it.
- Screenshots: the header's flash icon (and the comparison section's scale icon) were drawn empty by the screenshot script, which lacked their paths.
- Night picture with the dark theme even while the sun is up.

### Fixes
- Header: the banner's Linky meter no longer touches the top of the banner (6 px clear, still standing on the strip); the Cost and Base-or-off-peak rows line up with the rest of the card instead of being indented.
- **No repeated reading**: the banner's subtitle tells the tariff period (else the meter's label) without the live power, which the body shows big just below (full card, unfolded mini card).

## 1.20.0 - 2026-11-15

### Features
- **Meter size** (`meter_size`, in the visual editor too): the drawn Linky meter is larger by default so its on-screen readout stays legible, and a new option scales it from 50 % to 250 % on every layout (full card, compact and expanded mini).

## 1.19.0 - 2026-11-15

### Features
- **Apparent-power unit label** (`power_unit`, in the visual editor too): sets the unit shown next to the apparent power, on the big readout and the drawn meter screen — e.g. `power_unit: W` to read it as watts. Empty keeps **VA**. It only relabels the unit — the value stays the meter's apparent power (`SINSTS` / `PAPP`), with no conversion ([#65](https://github.com/juju35/ha-zlinky-card/issues/65), suggested by @thomasfav28).

## 1.18.0 - 2026-11-15

### Features
- **Disable the intensity tap** (`intensity_tap_action: none`): a tap on the current (intensity) chip no longer opens the more-info dialog ([#63](https://github.com/juju35/ha-zlinky-card/issues/63), suggested by @thomasfav28).

## 1.17.0 - 2026-11-15

### Features
- **Redesigned meter illustration**, true to a real Linky: anise-green body, a status LED on top that still blinks with the load, the "Linky" mark and a light recessed LCD.
- **Scrolling meter screens**: tap (or press Enter) on the meter to cycle through its screens, like the scroll button on a real Linky — apparent (or active) power, total index, each tariff index in use, injection, current, voltage, subscribed power and the tariff in use. Only the screens the ZLinky actually exposes are shown.

## 1.16.0 - 2026-11-15

### Features
- **Hide the load pill** (`show_load_pill: false`): removes the Low / Moderate / High load status pill at the top right of the header ([#60](https://github.com/juju35/ha-zlinky-card/issues/60), suggested by @thomasfav28).
- **Disable the power tap** (`power_tap_action: none`): a tap on the big power readout no longer opens the more-info dialog ([#60](https://github.com/juju35/ha-zlinky-card/issues/60), suggested by @thomasfav28).

## 1.15.0 - 2026-11-14

### Features
- **Tarif EDF integration** (delphiki/hass-tarif-edf): `tarif_edf: true` (also in the visual editor) takes the prices per kWh from it — Base, Off-peak / Peak, or Tempo's six prices in the meter's index order — and the subscribed power, plus today's and tomorrow's Tempo colors when the meter gives none. `price`, `subscribed_power` and `entities.tempo` / `entities.tomorrow` set by hand still win.

## 1.14.0 - 2026-11-14

### Features
- **Cost section** (full card): with a `price`, this week's and last month's cost and a month-end estimate (this month's pace spread over the whole month, in Home Assistant's time zone, from the second day of the month), compared with last month. Priced per tier like the consumption tiles.
- `subscription` option (number, or a sensor in YAML): the monthly subscription, added to last month and to the estimate. `show_cost` hides the section. Both in the visual editor.

## 1.13.1 - 2026-11-14

### Fixes
- README: `entity`, the alternative to `device_id`, is documented as YAML only; the visual editor sets `device_id` and keeps an `entity` set in YAML.

## 1.13.0 - 2026-11-13

### Features
- **EDF Zen Flex** ([#47](https://github.com/juju35/ha-zlinky-card/issues/47), asked by @mickael13160): the card shows today's day type, Éco, Sobriété or Bonus, as it shows the Tempo color, and tomorrow's from a day-type sensor. The day type comes from the tariff period (`HC Jnormal` / `HP Jnormal` on Éco days; any other `HC J…` / `HP J…` label taken for Sobriété until the meter's label is confirmed) or from a sensor given as `entities.tempo` / `entities.tomorrow` (edf-zen-flex, MyElectricalData, EDF's codes). The tariff period picks the tier of the day type for the price of the current tier: Éco on tiers 1 / 2 (`EASF01` / `EASF02`), Sobriété on 3 / 4 (`EASF03` / `EASF04`), Bonus on 5 / 6 (`EASF05` / `EASF06`), off-peak then peak, as an ESPHome `teleinfo` setup reads them.
- ESPHome `teleinfo` indexes named after the Zen Flex periods (`…_index_eco_heures_creuses`, `…_index_sobriete_heures_pleines`, `…_index_bonus_heures_creuses`…) are detected as tiers 1 to 6.

### Fixes
- The tariff period of ESPHome's `teleinfo` named in French (`…_periode_tarifaire_en_cours`) is now detected.
- The calendar's name (`NGTF`, e.g. *pointe mobile*) is no longer taken for the tariff period.

## 1.12.0 - 2026-11-12

### Features
- `show_title` and `show_subtitle` options (also in the visual editor) hide the header's title and its subtitle, separately, for a card placed under a section heading of its own (asked in juju35/ha-vehicle-card#72).

## 1.11.1 - 2026-11-10

### Fixes
- **Three-phase, subscribed power from ISOUSC** ([#45](https://github.com/juju35/ha-zlinky-card/issues/45), reported by @julll190): on a three-phase meter, a `subscribed_power` sensor in amperes (the historic TIC's ISOUSC) is the current subscribed per phase, so 1 A now counts 0.6 kVA instead of 0.2 (25 A reads 15 kVA, not 5). The load gauge and the phase rows follow.

## 1.11.0 - 2026-11-10

### Features
- **Three-phase, apparent power per phase** ([#43](https://github.com/juju35/ha-zlinky-card/issues/43), suggested by @FredM67): with the standard TIC's SINSTS1/2/3, the phase rows show each phase's apparent power in VA and the gauge measures it against a third of the subscribed power, as the meter does, instead of the current converted at a fixed 230 V. New overridable entities `apparent_power_a`, `apparent_power_b`, `apparent_power_c`, detected from `_sinsts1|2|3` (and ZHA's phase B / C apparent power). Without the three of them (historic TIC, ZHA) the rows stay in amperes.

### Improvements
- Currents read in whole amperes, as the meter reports them (IRMS, IINST); one decimal only when the source has one.
- Three-phase: the hero's current and voltage chips are labelled *L1*, since they are phase 1's (IRMS1, URMS1), not totals.

## 1.10.2 - 2026-11-09

### Improvements
- Contract comparison: when Base and Off-peak / Peak are less than 2 % apart, the verdict reads *About the same: €4.56 apart* instead of naming a winner over a few euros a year.

## 1.10.1 - 2026-11-09

### Maintenance
- No code change: released again to check the installation from the Marketplace.

## 1.10.0 - 2026-11-09

### Features
- **Contract comparison**: with both contracts' prices and your off-peak hours (`compare_base`, `compare_hc`, `compare_hp`, `hc_hours`, and optionally the monthly `sub_base` / `sub_hchp`), the full card prices your last 12 months of hourly consumption as Base and as Off-peak / Peak, and says which one saves how much, with the share of your consumption in off-peak hours. One hourly statistics query every 6 hours; hours read in Home Assistant's time zone.

## 1.9.1 - 2026-11-09

### Fixes
- Translations: the cards are defined once the page's language file has arrived (at most 1.5 s; Home Assistant builds a card when its element gets defined), so the first render is already translated instead of English then redrawn; until a language file is in, a missing text reads the English one wherever the card has no fallback of its own.

## 1.9.0 - 2026-11-09

### Performance
- **Translations load on demand**: the bundle keeps English only (134 KB → 72 KB) and each other language is its own `zlinky-card.i18n.<lang>.js` file next to it, fetched the first time a card needs it. Home Assistant loads every dashboard resource on every dashboard, so each page used to download and parse all 22 languages to use one. Until a language file has arrived (a few milliseconds), texts fall back to English, and the cards redraw once it is there.

### Maintenance
- Build: `scripts/i18n-split.mjs` splits the built bundle and rebuilds every table from the split files to check them (the build fails on any difference); `src/` keeps every language as before.
- Release: every file of `dist/` is attached. Manual installation copies the translation files too.

## 1.8.1 - 2026-11-09

### Fixes
- **Historic TIC, three-phase** ([#5](https://github.com/juju35/ha-zlinky-card/issues/5)): the phase section now shows the three phases' currents when the meter gives no voltage per phase (Zigbee2MQTT `IINST1` / `IINST2` / `IINST3`), instead of staying hidden; a single-phase meter whose phase B / C sensors read 0 V still shows none.
- **24 h curve without statistics**: when the power sensor has no long-term statistics (no `state_class`, as the `PAPP` of some Zigbee2MQTT setups), the curve and its peak are built from the recorder's state history, in the same 5-minute steps, instead of not showing.

### Maintenance
- Tests: historic three-phase meter (Zigbee2MQTT), the history fallback of the curve and its peak, no history query when the statistics give a curve.

## 1.8.0 - 2026-11-08

### What's new
- The mini card shows today's and tomorrow's Tempo colors as two dots (with `show_tempo`), each opening its sensor.
- `load_warning` and `load_critical` set the load gauge's moderate and high thresholds (50 % and 80 % of the subscribed power by default), also in the visual editor.

### Fixes
- The 24 h curve's "max" is now the highest reading of the day, read from the recorder's 5-minute maximums, instead of the highest 5-minute mean.

## 1.7.0 - 2026-11-07

### What's new
- `subscribed_power` also takes a sensor giving the subscribed power (in kVA, or in A like the historic TIC's `ISOUSC`), with a **Subscribed power sensor** entity picker in the visual editor.

### Fixes
- The 24 h curve now uses a real time axis over the last 24 hours and breaks the line where the recorder has no data for more than 10 minutes, instead of spreading the points evenly and joining them across gaps.
- With one price per tier but no statistics for the tiers, yesterday's and this month's tiles no longer show a cost priced at the current tier's price.
- The mini card's header icon keeps its 40 px badge, like the other mini cards.

## 1.6.0 - 2026-11-07

### What's new
- Price per tier: `price` takes one price per tier (off-peak / peak, the 6 Tempo tiers, EJP) or a sensor giving the price per kWh, alone or in the list. The costs of today, yesterday and this month (full and mini card) add up each tier's kWh × its price; with only the total index, they use the current tier's price. The visual editor gets a **Price per tier** field.

## 1.5.0 - 2026-11-07

### Features
- Tempo contract: today's color (read from the tariff period, `HPJB`, `HP BLEU`…) and tomorrow's (`DEMAIN`, *Not known yet* until it is announced) under the live power. `entities.tempo` / `entities.tomorrow` take any sensor naming a color (an RTE Tempo integration), `show_tempo: false` hides them (also in the visual editor).

## 1.4.8 - 2026-11-04

### Documentation
- README: images and links use absolute URLs, so the screenshots, icons, badges and links display in HACS (relative paths broke there).
- README: screenshots get a display size, so cards no longer show oversized in HACS and on GitHub.

## 1.4.7 - 2026-11-04
### Features
- Added Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek translations of both cards and the visual editor; the editor's language option now offers Română (`ro`), Dansk (`da`), Svenska (`sv`), Български (`bg`), Русский (`ru`), Українська (`uk`), Magyar (`hu`), Slovenčina (`sk`), Čeština (`cs`), Slovenščina (`sl`), Latviešu (`lv`) and Ελληνικά (`el`). Regional variants such as `ro-RO`, `sv-SE` or `el-GR` pick them automatically.

## 1.4.6 - 2026-11-01
### Fixes
- Mini card on a phone (6 columns, about 156 to 186 px): the live reading no longer runs past the card's edge, the meter gets smaller, today's line wraps instead of cutting off the cost, and the status pill keeps its colored dot with the status in its tooltip.
- Narrow full card: the consumption tiles put their unit under the value and let their label wrap instead of overflowing; the full card now needs 9 columns at least in the Sections view (6 columns left too little room for the meter, the reading and the three tiles).
- The status pill stays on the title's line (it sat between the title and the subtitle), keeps its whole label while the title still has room ("Moderate load" no longer turns into "Mod…" next to a long name) and, on the narrowest mini card, keeps a round, uncut dot.
- Inside layout-card, button-card or any parent that sizes the card to its content, the card no longer collapses to a thin strip: it takes its usual width (and still shrinks to fit a two-column grid or a horizontal stack).
- A ZLinky on which none of the meter's sensors is recognised now says "No ZLinky sensor found" and points to **Entities (advanced)**, instead of showing the meter "Offline".
- The 24 h curve's title no longer capitalises the hour symbol ("LAST 24 h", not "LAST 24 H").
- The keyboard focus ring follows the round detail button and the chips; opening or closing the mini card's detail from the keyboard no longer scrolls the page to the button.
- Visual editor: the **Icon** field now explains that it replaces the meter illustration (all languages).

## 1.4.5 - 2026-11-01
### Features
- Added Italian, Dutch, European Portuguese and Polish translations of both cards and the visual editor; the editor's language option now offers Italiano (`it`), Nederlands (`nl`), Português (Portugal) (`pt`) and Polski (`pl`). Regional variants such as `it-IT`, `nl-BE`, `pt-BR` or `pl-PL` pick them automatically (`pt-BR` uses the European Portuguese texts, with Home Assistant's number and currency format).

## 1.4.4 - 2026-11-01
### Features
- Added Serbian (Cyrillic and Latin) translations of both cards and the visual editor; the editor's language option now offers Српски (`sr`) and Srpski (latinica) (`sr-Latn`), and `sr-Latn` is picked automatically when Home Assistant uses it.

## 1.4.3 - 2026-11-01
### Fixes
- Better contrast in the light theme: the cost under each consumption tile and the load status text ("Low load", "High load"…) are now easy to read; the status dot and badge keep the load color.
- With "reduce motion" enabled in the system settings, the load and phase gauges no longer animate (the meter's LED already stopped blinking).
- The card's in-place updates no longer touch the content of the icon elements it contains (no visible change in Home Assistant, where icons draw in their own shadow DOM; the README screenshots got their icons back).

## 1.4.2 - 2026-10-29
### Fixes
- Visual editor: the device field now shows its translated label ("ZLinky") and help text instead of "ed_device_id".
- Mini card: `show_stats: false` now hides today's consumption on the folded card, and the recorder is no longer queried for it.

## 1.4.1 - 2026-10-29
### Fixes
- Discovery: entities renamed by Home Assistant with a `_2` / `_3` suffix (re-paired ZLinky, second ZLinky) are found again; on Zigbee2MQTT the card could show "Offline" with no values.
- The card now updates its content in place: the meter's LED no longer restarts its blink on every power reading, the load and phase gauges animate, and the keyboard focus stays on the selected value.
- An entity that only gets its state after the card first loads (Home Assistant still starting) is now picked up without waiting for a registry change.
- When only part of the recorder statistics fails to load, the other consumption tiles keep their previous values instead of showing "—".
- After a config change, a statistics reply for the previous config no longer briefly shows the old values.
- German: the tariff indexes are consistently called "Zählwerk" (the total stays "Zählerstand").
- Without a `device_id`, the ZLinky lookup is no longer repeated on every state update.

### Documentation
- README: Translations table.

## 1.4.0 - 2026-10-28
### Features
- German and Spanish translations of both cards and the visual editor; the editor's language option now offers Deutsch and Español.

## 1.3.0 - 2026-10-28
### Features
- Visual editor: the `tiers` option (names of the meter indexes) can now be set from the editor, as a multiple text field; it is dropped from the config when left empty.

### Fixes
- The 24 h power curve is only fetched from the recorder when the graph is shown (not with `show_graph: false`, nor while the mini card is folded); unfolding the mini card loads it immediately.
- Entity role matching is cached and only recomputed when the entity registry, the device or the config changes, instead of on every Home Assistant state update.
- After a failed recorder call, the consumption tiles retry after about 30 s instead of showing a dash for the whole 5 min refresh window.
- The main power value is no longer a clickable more-info button when no power entity is resolved.

### Documentation
- README: live animation GIFs (normal and high load), HACS "Dashboard" category naming, note on the Zigbee2MQTT EASF07-EASF10 distributor indexes not covered by `tier1`-`tier6`.

## 1.2.0 - 2026-10-26
### Fixes
- Visual editor: the device picker only listed devices from the "LiXee" manufacturer, so ZLinky_TIC meters exposed through Zigbee2MQTT (which often lack that manufacturer but carry the `ZLinky_TIC` model) were missing from the dropdown. A second filter on the model is added, so both LiXee and Zigbee2MQTT ZLinky devices now appear. No impact on automatic discovery.

## 1.1.0
### Changes
- Header icon: the drawn Linky tile is replaced by an electric meter icon in a round badge tinted with the load color, like the other cards (40 px, 32 px on the mini card). `show_logo: false` still hides it.
- The Last 24 h and Phases section titles have a leading 16 px icon, like the other cards' section titles; the peak ("max 2,405 VA") stays on the right.
- The main power value is 30 px (was 32 px), like the other cards' main value; 24 px on the mini card as before.
- Header geometry: the body starts 8 px under the header (was 12 px); badge 12 px from the top and left edges, status pill 12 px from the right edge (detail button 8 px on the mini card).

## 1.0.0

### Features
- First release: `zlinky-card` and its compact version `zlinky-mini-card` for the LiXee ZLinky_TIC (ZHA or Zigbee2MQTT).
- Automatic discovery of the meter and its entities, each one can be overridden.
- Live apparent / active power, current and voltage, load gauge against the subscribed power.
- Today, yesterday and this month's consumption from the recorder statistics, with an optional cost per kWh.
- 24 h power curve, meter index with the tiers in use (named with `tiers`), injection index, three-phase details.
- Animated Linky meter illustration whose screen shows the live power and whose LED blinks with the load.
- Visual editor, English and French, light and dark themes.
