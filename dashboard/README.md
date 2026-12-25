# SafePanel — Dashboard (Person 3)

Static web dashboard for the IoT early fire-detection system. Plain HTML/CSS/JS — no build step, no dependencies, no framework. One page: sensor states, ESP32 alarm level, AI fire-risk prediction, emergency evacuation alert, 5-minute history, event log and 24 h statistics (demo).

## Files

```
dashboard/
├── index.html          markup (loads the other files, in order)
├── style.css           styles — white theme with orange accents, responsive
├── config.js           central configuration: data mode, Blynk pins V0–V5,
│                       thresholds (mirror of the ESP32 sketch), poll interval
├── app.js              application logic: i18n EN/FR, rendering, canvases,
│                       data-source selection, logs, settings
├── data/
│   └── prediction.js   AI fire-risk prediction — baseline logistic model
│                       (temperature, rise rate, smoke, flame, dry air)
└── mock/               demo data layer (used when no Blynk token is set)
    ├── demo.js         mock data source: reads the JSON files, adds a gentle
    │                   sensor drift, has embedded fallbacks for file:// use
    ├── etat.json       current state snapshot — re-read at every poll:
    │                   edit it to test ALERT / DANGER live
    ├── historique.json 5-minute history seed for the chart (61 samples)
    └── stats.json      24 h statistics aggregates (min/avg/max, events)
```

Script load order matters: `config.js` → `data/prediction.js` → `mock/demo.js` → `app.js`.

## How to run

- **Locally:** `python3 -m http.server` in this folder, then open http://localhost:8000. Opening `index.html` directly from disk also works — demo.js falls back to embedded values when the JSON files cannot be fetched.
- **GitHub Pages:** enable Pages on the repo with this folder as root — the files work as-is.
- **Live data:** open Settings and save the Blynk device auth token (stored in the browser localStorage only). With `dataMode: 'auto'` (default) the page switches automatically: token present → live Blynk polling; no token → mock demo files.

## Data contract (Blynk virtual pins)

Live mode polls the Blynk external API (`/external/api/get/<pin>?token=…`) every 3 s (configurable 2–60 s):

| Pin | Meaning | Unit / values | Source |
| --- | --- | --- | --- |
| V0 | Temperature (DHT22) | °C | firmware/esp32 |
| V1 | Smoke / gas (MQ-2) | % (raw ADC ÷ 40.95; values > 100 are divided automatically) | firmware/esp32 |
| V2 | Alarm level | 0 Normal · 1 Alert · 2 Danger | firmware/esp32 |
| V3 | Light / flame (LDR + KY-026) | % — ≥ 60 % treated as flame | firmware/esp32 |
| V4 | Humidity (DHT22) | % | firmware/esp32 |
| V5 | AI fire-risk score (optional) | 0–100 % | ai/ |

If V5 is present, the dashboard shows the trained model's score directly. If V5 is absent, the risk is estimated in the browser by `data/prediction.js` from V0–V4 and the page marks the score as an on-device estimate.

## Thresholds (mirror of the ESP32 sketch)

- **ALERT** — temp ≥ 45 °C, smoke ≥ 35 % or rise ≥ 5 °C/min
- **DANGER** — temp ≥ 65 °C, smoke ≥ 70 % or flame detected
- LED + buzzer follow the level; the red emergency banner appears on DANGER or AI risk ≥ 80 %, with the evacuation steps and the `fire_alert` SMS notification status.

Per the team design principle, the AI score is an additional estimate only — it never replaces the ESP32's local threshold alarm, which keeps working even without internet.

## Demo data (mock/)

With no token the connection pill shows "Demo data (mock)" and all values are simulated. To test an alarm without hardware, edit `mock/etat.json` while the page is open:

- **ALERT** — set `temperatureC: 50` (or `smokePct: 40`, or a fast rise), `level: 1`
- **DANGER** — set `temperatureC: 77.5`, `smokePct: 91`, `lightPct: 94`, `flameDetected: 1`, `level: 2`

The page re-reads the file at every poll and updates within a few seconds (state banner, LEDs, buzzer, AI gauge, emergency banner, log).

## Language

English-only interface. (The former EN/FR toggle was removed; the red emergency banner keeps its bilingual FR/EN text by design.)
