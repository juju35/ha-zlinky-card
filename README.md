# ha-zlinky-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-zlinky-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-zlinky-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-zlinky-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-zlinky-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-zlinky-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-zlinky-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-zlinky-card)](https://github.com/juju35/ha-zlinky-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-zlinky-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/icon.svg" alt="ZLinky Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-zlinky-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.home-assistant.io/integrations/zha/"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/zha.png" alt="ZHA" width="64"></a>
  <a href="https://www.zigbee2mqtt.io/devices/ZLinky_TIC.html"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/zigbee2mqtt.png" alt="Zigbee2MQTT" width="64"></a>
  <a href="https://github.com/bokub/ha-linky"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/ha-linky.png" alt="HA Linky" width="64"></a>
  <a href="https://github.com/MyElectricalData/myelectricaldata_new"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/myelectricaldata.png" alt="MyElectricalData" width="64"></a>
  <a href="https://github.com/delphiki/hass-tarif-edf"><img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/tarif_edf.png" alt="Tarif EDF" width="64"></a>
</p>

Custom Lovelace card for the [LiXee ZLinky_TIC](https://lixee.fr/) Zigbee module, which reads the French **Linky** smart meter's TIC output, in Home Assistant (through [ZHA](https://www.home-assistant.io/integrations/zha/) or [Zigbee2MQTT](https://www.zigbee2mqtt.io/devices/ZLinky_TIC.html)).

Pick the ZLinky, the card finds all its entities by itself. No ZLinky? The card also reads the statistics imported by the [HA Linky](https://github.com/bokub/ha-linky) app — see [HA Linky](#ha-linky).

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-zlinky-card&category=plugin)

The card opens on an illustrated header (the meter in its cabinet on the garden wall, fed by the overhead line, or by solar panels), with the Linky meter drawn big in the card's body beside the reading and the consumption tiles, its live screen readable (smaller, beside the reading, on the compact mini card). While the meter is online, it animates: the LED blinks and glows and the current flows along the line — to the meter while consuming, from the solar panels and back to the line while producing — and a badge shows off-peak (moon) or peak (sun) hours. The header icon takes the status color, and the scene turns to night after sunset or with Home Assistant's dark mode. It settles to a still card when offline (and honours `prefers-reduced-motion`).

| | Light | Dark |
|---|---|---|
| Normal load — green gauge, slow LED blink | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/live.gif" alt="ZLinky card, live meter animation at normal load" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/live-dark.gif" alt="ZLinky card, live meter animation at normal load, dark theme" width="400"> |
| High load — red gauge, fast LED blink near the subscribed power | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/live-high.gif" alt="ZLinky card, live meter animation at high load" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/live-high-dark.gif" alt="ZLinky card, live meter animation at high load, dark theme" width="400"> |

| Card | Dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card.png" alt="ZLinky card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-dark.png" alt="ZLinky card, dark theme" width="400"> |

| Tempo contract | Tempo contract, dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-tempo.png" alt="ZLinky card with the Tempo colors of today and tomorrow" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-tempo-dark.png" alt="ZLinky card with the Tempo colors, dark theme" width="400"> |

| Mini card | Mini card, dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini.png" alt="ZLinky mini card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-dark.png" alt="ZLinky mini card, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-tempo.png" alt="ZLinky mini card with the Tempo dots of today and tomorrow" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-tempo-dark.png" alt="ZLinky mini card with the Tempo dots, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-zoom.png" alt="ZLinky mini card expanded to the full card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-zoom-dark.png" alt="ZLinky mini card expanded to the full card, dark theme" width="400"> |

## Features

- Two cards: `zlinky-card` and its mini version `zlinky-mini-card` (compact, a detail button unfolds the full card)
- Automatic discovery of the ZLinky and its entities (ZHA with English or French entity IDs, Zigbee2MQTT TIC labels), each entity can be overridden
- Live apparent power (or active power), with active power, current and voltage
- Load gauge against your subscribed power (kVA, a number or a sensor), colored green / orange / red (thresholds adjustable)
- **Today**, **yesterday** and **this month**'s consumption from Home Assistant's long-term statistics, with the cost when a price per kWh is set
- 24 h power curve with its peak (the highest reading, not the highest 5-minute mean), on a real time axis (a gap in the recorder's data shows as a break in the line)
- **Voltage over 30 days**, day by day against its limits (207 to 253 V): one line while all is well, open with each peak and dip otherwise, any day hour by hour, and the record to copy for your grid operator
- Tempo contract: today's color (from the tariff period) and tomorrow's once announced (from `DEMAIN`, or any sensor naming a color)
- EDF Zen Flex contract: today's day type, Éco, Sobriété or Bonus (from the tariff period, or a day-type sensor such as [edf-zen-flex](https://github.com/AuroreVgn/edf-zen-flex)'s) and tomorrow's
- Cost section: this week, last month and a month-end estimate (this month's pace spread over the whole month, plus your subscription), with the change against last month
- Contract comparison: your last 12 months of hourly consumption priced as Base and as Off-peak / Peak, with your prices and off-peak hours — which contract would have cost less, and by how much
- Meter index, the tiers in use (off-peak / peak, Tempo… named as you like) and the injection index when you produce
- Three-phase details on three-phase meters: apparent power (VA) and voltage per phase with the standard TIC (`SINSTS1`–`SINSTS3`), else current per phase, currents only with the historic TIC (`IINST1`–`IINST3`)
- An illustrated, animated header (consuming / producing / off-peak and peak states, day and night) and the Linky meter drawn big in the body (its screen shows the live power, its LED blinks faster as the load rises); the compact mini card draws it smaller, beside the reading
- HA Linky mode (no ZLinky): the statistics imported by the [HA Linky](https://github.com/bokub/ha-linky) app, the day after — yesterday on the meter, this week / this month / last month, the cost, the last 30 days as bars and any day hour by hour; the same from any other energy statistics, such as [MyElectricalData](https://github.com/MyElectricalData/myelectricaldata_new)'s off-peak and peak ones, added up
- Tap any value to open its history
- Visual editor in the dashboard UI (no YAML needed)
- English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek, follows the Home Assistant language
- Light and dark theme compatible
- Single file, no dependencies, ready for the Marketplace

## Supported integrations

| Integration | What the cards read |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/zha.png" alt="" width="16"> [ZHA](https://www.home-assistant.io/integrations/zha/) (built in) | The ZLinky_TIC entities, English or French entity ids |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/zigbee2mqtt.png" alt="" width="16"> [Zigbee2MQTT](https://www.zigbee2mqtt.io/devices/ZLinky_TIC.html) | The ZLinky_TIC entities, by their TIC labels |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/ha-linky.png" alt="" width="16"> [HA Linky](https://github.com/bokub/ha-linky) (app, `linky_prm`) | The `linky:<PRM>` statistics (and `linky:<PRM>_cost`) it imports from Enedis, the day after — no entity, no live data — see [HA Linky](#ha-linky) |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/myelectricaldata.png" alt="" width="16"> [MyElectricalData](https://github.com/MyElectricalData/myelectricaldata_new) (or any other source, `linky_statistics`) | Any long-term energy statistics, such as its off-peak and peak ones, added up, the day after — see [Other D-1 statistics](#other-d-1-statistics) |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/images/tarif_edf.png" alt="" width="16"> [Tarif EDF](https://github.com/delphiki/hass-tarif-edf) (optional, `tarif_edf: true`) | The prices per kWh (Base, Off-peak / Peak or Tempo), the subscribed power and the Tempo colors — see [Tarif EDF](#tarif-edf) |

ZHA and Zigbee2MQTT expose the same data to the cards: live power, current and voltage, load against the subscribed power, consumption and cost from the long-term statistics, meter index and tiers, injection, three-phase details.

## Prerequisites

- Home Assistant 2024.8 or later
- A ZLinky_TIC paired with ZHA or Zigbee2MQTT, or the [HA Linky](https://github.com/bokub/ha-linky) app syncing your meter, or other long-term energy statistics of your meter (such as [MyElectricalData](https://github.com/MyElectricalData/myelectricaldata_new)'s)
- The consumption tiles use the recorder's statistics: the energy sensors need a `state_class` (the ZLinky's have one). The curve uses the power sensor's statistics too, or, when it has none, its state history from the recorder

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-zlinky-card&category=plugin)

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-zlinky-card` — Category: **Dashboard** (Lovelace)
3. Open **ZLinky Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-zlinky-card/zlinky-card.js`.

### Manual

1. Download `zlinky-card.js` and the `zlinky-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-zlinky-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/zlinky-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Add the card from the dashboard (**Add card** → **ZLinky Card**). The first ZLinky found is picked automatically; change it with the **ZLinky** field, then set the subscribed power, the price and the sections to show. The **Entities (advanced)** panel lets you force any entity if auto-detection picks the wrong one: when none of the meter's sensors is recognised, the card says so ("No ZLinky sensor found") instead of showing the meter offline. Options left at their default are not written to the YAML.

### Minimal

```yaml
type: custom:zlinky-card
```

### Mini card

```yaml
type: custom:zlinky-mini-card
subscribed_power: 9
```

The mini card shows, under its header, the meter and beside it the live power, the load gauge, today's consumption (hidden with `show_stats: false`) and, on a Tempo contract, today's and tomorrow's colors as two dots (hidden with `show_tempo: false`). The detail button (top right) unfolds the full card; a click anywhere else on the page folds it back. It takes the same options as the full card, plus `zoom`.

In the Sections view, the mini card fits 6 columns (half a section, down to about 156 px on a phone): on a narrow card the banner keeps only the distribution board (and, narrowest, drops the round icon), the meter and the reading scale down, today's line and the Tempo dots go under them at full width and the status pill keeps its colored dot only (the status stays in its tooltip). The full card needs 9 columns at least.

| Mini card, 180 px | Dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-narrow.png" alt="ZLinky mini card at 180 px" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-narrow-dark.png" alt="ZLinky mini card at 180 px, dark theme" width="400"> |

### Full options

```yaml
type: custom:zlinky-card
device_id: a9b4cb527f0afb6cf4988dd5a3eee88b
name: Linky
subscribed_power: 9
load_warning: 50
load_critical: 80
price: 0.2016
subscription: 15.65
tiers:
  - Off-peak
  - Peak
show_stats: true
show_graph: true
show_index: true
show_phases: true
show_logo: true
show_cost: true
show_voltage: true
voltage_limits: [207, 253]
illustration: true
illustration_theme: auto
language: en
entities:
  apparent_power: sensor.lixee_zlinky_tic_puissance_apparente
  energy: sensor.lixee_zlinky_tic_consommation
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `device_id` | both | Auto | ZLinky device (the first ZLinky found is used if missing) |
| `linky_prm` | both | — | [HA Linky](#ha-linky): the 14-digit PRM whose statistics the app imports (`linky:<PRM>`); the card then reads them instead of a ZLinky |
| `linky_statistics` | both | — | [Other D-1 statistics](#other-d-1-statistics): one or more long-term energy statistic ids, added up, read like HA Linky's (wins over `linky_prm`). With several, the n-th is tier n for [one price per tier](#price-per-tier). Available in the visual editor |
| `entity` | both | — | Any entity of the ZLinky, used to find the device when `device_id` is not set. YAML only (the visual editor sets `device_id` and keeps `entity`) |
| `name` | both | `Linky` | Card title |
| `show_title` | both | `true` | Show the title in the header (e.g. `false` under a section heading of your own) |
| `show_subtitle` | both | `true` | Show the subtitle under the title |
| `icon` | both | Illustration | Replaces the meter illustration with an icon (with the classic header) |
| `illustration` | both | `true` | Illustrated header: a 90 px banner with the consuming / producing / off-peak and peak states, the meter in the body, big on the full card. `false` keeps the classic header, the meter beside the reading. Set from the visual editor too (both cards) |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night`. Set from the visual editor too (both cards) |
| `subscribed_power` | both | `6` | Subscribed power for the load gauge: a number in kVA, or a sensor giving it (in kVA, or in A like the historic TIC's `ISOUSC`: 1 A = 0.2 kVA, per phase on a three-phase meter so 1 A = 0.6 kVA there). In the visual editor, the **Subscribed power sensor** field replaces the number |
| `load_warning` | both | `50` | Share of the subscribed power (%) from which the load is moderate (orange) |
| `load_critical` | both | `80` | Share of the subscribed power (%) from which the load is high (red) |
| `tarif_edf` | both | `false` | Take the prices per kWh, the subscribed power and the Tempo colors from the [Tarif EDF](#tarif-edf) integration (each only when you don't set it yourself) |
| `price` | both | — | Price per kWh, shows the cost of each consumption (currency from Home Assistant): a number, a sensor giving the current price per kWh, or [one price per tier](#price-per-tier) |
| `subscription` | both | — | Monthly subscription, a number or a sensor giving it (sensor: YAML only), added to last month and the month-end estimate of the [cost section](#cost-section) |
| `billing_start_day` | both | `1` | The day of the month your bill starts on, 1 to 28: the monthly amounts run from it instead of the 1st (see [Cost section](#cost-section)) |
| `tiers` | both | `Index 1`… | Names of the tiers, in order (`[Off-peak, Peak]`, Tempo colors…) |
| `show_stats` | both | `true` | Today / yesterday / this month |
| `show_graph` | both | `true` | 24 h power curve |
| `show_index` | both | `true` | Meter index, tiers and injection |
| `show_phases` | both | `true` | Per-phase details (three-phase meters only) |
| `show_logo` | both | `true` | Round status icon in the header (a flash on the illustrated header, in the status color) |
| `show_cost` | full | `true` | The [cost section](#cost-section) (needs a `price`) |
| `show_voltage` | both | `true` | The [voltage over 30 days](#voltage-over-30-days) (the mini card's voltage chip) |
| `voltage_limits` | both | `[207, 253]` | The lowest and highest voltage, in V (230 V ± 10 % by default). YAML only |
| `voltage_points` | both | — | Up to four voltage sensors to [compare](#voltage-by-point), each `{entity, name}`. YAML only |
| `show_tempo` | both | `true` | Tempo colors, or Zen Flex day types, of today and tomorrow (only on those contracts; two dots on the mini card) |
| `show_load_pill` | both | `true` | Load status pill at the top right of the header (Low / Moderate / High load). `false` hides it. Set from the visual editor too |
| `power_unit` | both | `VA` | Label of the apparent-power unit, on the big readout and the drawn meter (e.g. `W` to read it as watts). Only relabels the unit — the value stays the meter's apparent power (`SINSTS` / `PAPP`), with no conversion |
| `meter_size` | both | `100` | Size of the drawn meter illustration, as a percentage of its default (50–250). Raise it to make the on-screen readout easier to read; on the compact mini card the meter takes at most 36 % of the width. Set from the visual editor too (both cards) |
| `power_tap_action` | both | `more-info` | Tap on the big power readout. `none` disables it (it stops opening the more-info dialog). YAML only |
| `intensity_tap_action` | full | `more-info` | Tap on the current (intensity) chip. `none` disables it (it stops opening the more-info dialog). YAML only |
| `compare_base` / `compare_hc` / `compare_hp` | full | — | The Base price and the Off-peak and Peak prices per kWh, for the [contract comparison](#contract-comparison) (all three and `hc_hours` turn it on) |
| `hc_hours` | full | — | Off-peak hours, such as `22:30-06:30` or `01:00-07:00, 12:30-14:30`: for the contract comparison and, in D-1 mode, a day's off-peak hours and the mark of the [off-peak share](#other-d-1-statistics) |
| `sub_base` / `sub_hchp` | full | — | Monthly subscription of each contract, added to the comparison |
| `zoom` | mini | `true` | Detail button that unfolds the full card |
| `language` | both | HA language | `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |
| `entities` | both | Auto | Override any detected entity: `energy`, `power`, `apparent_power`, `current`, `voltage`, `current_b`, `current_c`, `voltage_b`, `voltage_c`, `apparent_power_a`, `apparent_power_b`, `apparent_power_c` (apparent power per phase, SINSTS1…3), `injection`, `tariff` (the current tariff period: LTARF, `current_price` in Zigbee2MQTT, or PTEC), `tempo` (today's Tempo color or Zen Flex day type, e.g. from an RTE Tempo or edf-zen-flex integration), `tomorrow` (tomorrow's), `tier1`…`tier6` |

### Price per tier

On an off-peak / peak, Tempo or EJP contract, give `price` one price per tier, in the order of the meter's indexes (the same order as `tiers` and `tier1`…`tier6`). Each consumption tile then adds up each tier's kWh × its price, from the long-term statistics of each tier's index. An entry can also be a sensor giving the price per kWh (e.g. from your energy provider's integration). In the visual editor, the **Price per tier** field takes one value per line and replaces the single **Price per kWh** field.

```yaml
# Off-peak / peak (HC, HP)
price: [0.1696, 0.2146]
tiers: [Off-peak, Peak]
```

```yaml
# Tempo, in the TIC order: HCJB, HPJB, HCJW, HPJW, HCJR, HPJR
price: [0.1296, 0.1609, 0.1486, 0.1894, 0.1568, 0.7562]
```

```yaml
# Zen Flex: off-peak / peak on Éco days, then on Sobriété days, then on Bonus days
tiers: [HC Éco, HP Éco, HC Sobriété, HP Sobriété, HC Bonus, HP Bonus]
price: [0.15, 0.20, 0.15, 0.75, 0.15, 0.20]  # your contract's six prices, in this order (Bonus as Éco, say)
```

```yaml
# EJP (normal, peak), the peak price from a sensor
price: [0.1528, sensor.ejp_peak_price]
```

A tier without a price (a shorter list) takes the last price of the list; a sensor that is unavailable takes the closest price before it (or the first one). When only the total index has statistics (a single tier in use, or a tier's statistics missing), every kWh of the period is priced at the current tier's price, read from the tariff period (`HC..`, `HPJB`, `HP BLEU`, `PM..`, a tier number, or one of your `tiers` names), or at the first price. Yesterday's and this month's tiles then show no cost when the tiers' prices differ (the current tier's price says nothing of the tiers that period was spent in); today's cost stays an estimate at the current tier's price.

The Tempo colors show when the tariff period names one (`HPJB`, `HC JR`, `HP BLEU`…); tomorrow's reads *Not known yet* until it is announced. On Zen Flex, the indexes are `EASF01` / `EASF02` for Éco days (tiers 1 and 2), `EASF03` / `EASF04` for Sobriété days (tiers 3 and 4) and `EASF05` / `EASF06` for Bonus days (tiers 5 and 6), off-peak then peak; with ESPHome's `teleinfo`, indexes named after these periods (`Index Eco Heures Creuses`, `Index Sobriété Heures Pleines`, `Index Bonus Heures Creuses`…) are found by their names. The tariff period reads `HC Jnormal` / `HP Jnormal` on Éco days; any other `HC J…` / `HP J…` label is taken for a Sobriété day. The meter's label on a Sobriété day is not documented yet ([#47](https://github.com/juju35/ha-zlinky-card/issues/47)), so a day-type sensor (`entities.tempo`, `entities.tomorrow`: `eco` / `sobriete` / `bonus`, `ECO` / `SOBRIETE` / `BONUS` or EDF's `RAS` / `ZENF_PM` / `ZENF_BONIF`) is the surest source, and the only one for Bonus days and tomorrow. Tiers are listed only when more than one carries an index. The phase section appears when phases 2 or 3 report a voltage, or, with the historic TIC (no voltage per phase), when the phase 2 and 3 currents are there. The Zigbee2MQTT distributor indexes `EASF07`–`EASF10` are not mapped: every standard French contract (Base, off-peak/peak, Tempo) fits in `tier1`…`tier6`.

### Tarif EDF

With the [Tarif EDF](https://github.com/delphiki/hass-tarif-edf) integration installed, `tarif_edf: true` (in the visual editor: **Prices from the Tarif EDF integration**) is all the card needs for the prices — they follow EDF's price changes on their own:

```yaml
type: custom:zlinky-card
tarif_edf: true
subscription: 16.08   # the integration gives no subscription price
```

| Your contract | `price` it gives (in the meter's index order) |
|---|---|
| Base | `sensor.tarif_base_ttc` |
| Off-peak / Peak | `[sensor.tarif_heures_creuses_ttc, sensor.tarif_heures_pleines_ttc]` |
| Tempo | the six `sensor.tarif_{bleu,blanc,rouge}_tempo_heures_{creuses,pleines}_ttc`, in the order of [Tempo's indexes](#price-per-tier) |

It also gives the subscribed power (`sensor.puissance_souscrite_*kva`) and, on Tempo, today's and tomorrow's colors (`sensor.tarif_tempo_couleur_aujourd_hui` / `_demain`) when the meter doesn't. Anything you set yourself wins: `price`, `subscribed_power`, `entities.tempo` / `entities.tomorrow`. The sensors are found by their entity ids (a second entry's `_2` suffix too), among the integration's own entities.

### Cost section

With a `price`, the full card adds a **Cost** section under the 24 h graph: this week, last month and the **month-end estimate**, plus how that estimate compares with last month (red when it is higher, green when it is lower). Add your monthly `subscription` to have it counted in last month and the estimate (the section then says *subscription incl.*):

```yaml
type: custom:zlinky-card
price: [0.1696, 0.2146]
subscription: 15.65   # or a sensor giving it
billing_start_day: 15 # billed from the 15th to the 14th
```

**Your bill doesn't start on the 1st?** Set `billing_start_day` (1 to 28): this month, last month and the estimate then run from that day to the same day of the next month, in the tiles as in this section, for the kWh, the cost and the off-peak share. They read *This period*, *Last period* and *Period-end estimate*.

The estimate spreads this month's energy cost so far over the whole month, at the same pace, in Home Assistant's time zone; it shows from the second day of the month, a few hours saying little of a whole month. Each period is priced like the consumption tiles: with [one price per tier](#price-per-tier), each tier's kWh at its own price; with a single price that changes (a sensor), at the current price. Two more statistics queries (this week, last month, and as many per tier) are made every 5 minutes, only while the section is shown. Hide it with `show_cost: false`. The mini card doesn't show it, even unfolded.

### Voltage over 30 days

The voltage of the last 30 days, from the lowest to the highest reading of each day, with the limits it should stay within: 230 V ± 10 % by default, 207 to 253 V (`voltage_limits` for others). While it does, the section is one line (*224 to 246 V over 30 days*). Past a limit, it opens by itself: the peak or the dip on the chart, its day, its hour and by how much, and the header's pill says how many. A tap on a day shows it hour by hour; on a three-phase meter each excursion names its phase.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage.png" alt="Voltage with a peak and a dip" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage-dark.png" alt="Voltage with a peak and a dip, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage-day.png" alt="A day hour by hour" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage-day-dark.png" alt="A day hour by hour, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage-quiet.png" alt="Voltage within its limits" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-voltage-quiet-dark.png" alt="Voltage within its limits, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-voltage.png" alt="Mini card after a voltage peak" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/mini-voltage-dark.png" alt="Mini card after a voltage peak, dark" width="400"> |

**Copy the record** gives the period, the limits and every excursion as text, for a message to your grid operator. The figures are indicative: Home Assistant keeps, that long, the lowest and highest readings of each hour, while the regulations speak of averages over 10 minutes. The voltage sensor needs long-term statistics (`state_class: measurement`, as with ZHA and Zigbee2MQTT); the section stays hidden without them, and in HA Linky mode.

### Voltage by point

Several voltage sensors on one chart, over 24 hours or 7 days, such as the meter and an outbuilding on the same phase:

```yaml
voltage_points:
  - { entity: sensor.meter_voltage, name: Meter }
  - { entity: sensor.outbuilding_voltage, name: Outbuilding }
```

Each point gives its voltage now and its lowest reading of the last 24 hours with its time; the mini card shows them without the chart. What was not read (unavailable, or 0 V while a meter restarts) stays a hole in the line. The difference is the one of now, with the first point, and only when both were read less than 5 minutes apart: two lowest readings at different times say nothing of a drop between two places. The 24 hours come from the history, the 7 days from the hourly statistics, for the sensors that have some (`state_class: measurement`).

### Contract comparison

Base or Off-peak / Peak? Give both contracts' prices and your off-peak hours (in the visual editor: **Compare Base and Off-peak**), and the full card prices your last 12 months of consumption both ways, from the hourly long-term statistics of the total index (one query every 6 hours):

```yaml
compare_base: 0.1952
compare_hc: 0.1635
compare_hp: 0.2081
hc_hours: 22:30-06:30
sub_base: 15.65
sub_hchp: 16.08
```

| Contract comparison | Contract comparison, dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-compare.png" alt="ZLinky card comparing the Base and Off-peak / Peak contracts" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-compare-dark.png" alt="ZLinky card comparing the contracts, dark theme" width="400"> |

The section shows each contract's cost, the share of your consumption in off-peak hours and which one saves how much (*About the same* when they are less than 2 % apart), over the days the statistics cover (fewer than 365 the first year). Hours are read in Home Assistant's time zone; an hour counts as off-peak when its middle is (hourly statistics can't split 22:30). Tempo isn't compared: its cost depends on each past day's color, which the meter doesn't keep — on a Tempo contract, the consumption tiles already price each color with [one price per tier](#price-per-tier).

## HA Linky

The [HA Linky](https://github.com/bokub/ha-linky) app imports your meter's data from Enedis straight into Home Assistant's long-term statistics — `linky:<PRM>` for the consumption, `linky:<PRM>_cost` when you set its prices — without creating any entity, so there is nothing to pick as a device or an entity. Give the card your PRM instead:

```yaml
type: custom:zlinky-card
linky_prm: "12345678901234"
hc_hours: 22:30-06:30   # optional: off-peak share of a day, and the contract comparison
```

Enedis sends a day's data the next morning, so there is no live reading: the pill says *Data D-1*, the meter's screens scroll through yesterday, this week, this month and last month (tap the meter), its LED stays still, and the main reading is yesterday's consumption. The tiles show this week, this month and last month. With `show_graph`, the last 30 days are drawn as bars (yesterday darker); tap a bar to open that day hour by hour underneath, off-peak hours tinted when `hc_hours` is set, and tap it again to close it. The cost comes from the app's `_cost` statistic when there is one, else from `price` (one price, or one per tier); the cost section's month-end estimate counts the whole days only. The contract comparison works too. Index, live power, load gauge, phases and the 24 h curve need a ZLinky.

| HA Linky | HA Linky, dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-linky.png" alt="ZLinky card reading the HA Linky statistics, a day opened hour by hour" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-linky-dark.png" alt="ZLinky card reading the HA Linky statistics, dark theme" width="400"> |

### Other D-1 statistics

In the visual editor of either card, choose **Data source → Energy statistics**. Select one or more statistics or enter their IDs manually. Use **Move up one position** to match the order of the tier names and prices. Duplicate IDs count only once, in first occurrence order.

Another source of the Enedis data, such as [MyElectricalData](https://github.com/MyElectricalData/myelectricaldata_new), may import it as other long-term statistics — one per tier, e.g. off-peak and peak. List them in `linky_statistics`: the card adds them up and reads them like HA Linky's (*Data D-1*, the meter's screens, the tiles, the 30 daily bars, a day hour by hour, the contract comparison):

```yaml
type: custom:zlinky-card
linky_statistics:
  - myelectricaldata:consumption_12345678901234_hc
  - myelectricaldata:consumption_12345678901234_hp
tiers: [Off-peak, Peak]
price: [0.1635, 0.2081]   # optional: one price per statistic, in the same order
hc_hours: 22:30-06:30     # optional
```

With several statistics, the n-th one is tier n: one price per tier prices each statistic's kWh at its own price, yesterday and the past months included. A single id works too. The statistic ids are listed in **Developer tools → Statistics**. The example uses the default MyElectricalData prefix. If you changed `statistic_id_prefix`, use your configured prefix instead. The card calculates costs from `price` in this mode and ignores exported cost statistics.

When some of the statistics are off-peak (named so in `tiers`, e.g. *Off-peak*, *Heures creuses* or *HC Bleu*, else ids ending in `_hc`), a fourth tile gives this month's **off-peak share**, all colors added up on Tempo. With `hc_hours`, it is set against the share of the day the off-peak hours cover (8 h of 24 → *mark 33 %*), which a consumption spread evenly over the day would reach: above it, in green, your consumption leans to off-peak hours. This is not a price comparison: whether the contract pays depends on its prices, see the [contract comparison](#contract-comparison).

| Off-peak and peak statistics | Off-peak and peak statistics, dark theme |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-statistics.png" alt="ZLinky card reading off-peak and peak statistics, with the off-peak share tile" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-zlinky-card/main/screenshots/card-statistics-dark.png" alt="ZLinky card reading off-peak and peak statistics, dark theme" width="400"> |

## Development

```bash
npm run build        # builds dist/zlinky-card.js
npm test             # unit tests
npm run screenshots  # regenerates the README screenshots and the live GIFs (Playwright + ffmpeg)
```

## Translations

The cards auto-detect the language from your Home Assistant settings. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Other regional variants fall back to their base language (`pt-BR` uses the European Portuguese texts, `nl-BE` Dutch), and unsupported languages to English.

## License

[MIT](https://github.com/juju35/ha-zlinky-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
