/* =========================================================
   SafePanel — configuration
   Edit this file to tune the dashboard; no need to touch app.js.
   ========================================================= */
window.SP_CONFIG = {

  /* Data source mode:
     'auto' = live Blynk when a token is saved in Settings, otherwise mock demo data
     'live' = Blynk cloud only (shows "No token" until one is saved)
     'mock' = mock JSON files only (demo, no network)                        */
  dataMode: 'auto',

  blynk: {
    region: 'blynk.cloud',   // default server region (user can change it in Settings)
    pollSec: 3               // default poll interval in seconds, 2–60 (user can change it in Settings)
  },

  /* Blynk virtual pins — the data contract with firmware/esp32 and ai/ */
  pins: {
    temp: 'V0',     // temperature °C (DHT22)
    smoke: 'V1',    // smoke/gas % (MQ-2, raw ADC ÷ 40.95)
    level: 'V2',    // ESP32 alarm level: 0 normal, 1 alert, 2 danger
    light: 'V3',    // light/flame % (LDR + KY-026) — >= flameL counts as flame
    hum: 'V4',      // humidity % (DHT22)
    ai: 'V5'        // optional AI risk score 0–100 (trained model, Person 2)
  },

  /* Thresholds — mirror of the ESP32 sketch. Units: °C, %, °C/min. */
  thresholds: {
    tempA: 45, tempD: 60,      // ALERT / DANGER temperature
    smokeA: 35, smokeD: 59,    // ALERT / DANGER smoke
    riseA: 5,                  // fast temperature rise (ALERT)
    flameL: 60,                // light % above which a flame is considered detected
    riskCrit: 80,              // AI risk that raises the emergency banner
    dryHum: 30,                // humidity below this shows the "Dry air" badge
    lightWarn: 40              // light % for the "Bright light" badge
  },

  historyWindowMs: 5 * 60 * 1000,  // history chart window (5 min)
  maxPoints: 320,                  // max samples kept in the history series
  sparkPoints: 60,                 // samples kept per sparkline
  logMax: 60,                      // max lines in the events log

  /* Mock demo files (used when the data source is mock) */
  mockPaths: {
    etat: 'mock/etat.json',
    historique: 'mock/historique.json',
    stats: 'mock/stats.json'
  }
};
