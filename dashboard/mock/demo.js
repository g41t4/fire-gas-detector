/* =========================================================
   SafePanel — mock demo data source (mock/demo.js)

   Feeds the dashboard without any hardware or cloud: it reads
   the JSON files in mock/ (with embedded fallbacks so the page
   also works when opened directly from the disk, file://).

     etat.json        current state snapshot — re-read at every
                      poll, so editing the file updates the page
                      (use it to test ALERT / DANGER states)
     historique.json  5-minute history seed for the chart
     stats.json       24 h statistics aggregates

   Public API (used by app.js):
     SPMock.init()               -> Promise<{ hist }>  (hist = seed series or null)
     SPMock.snapshot()           -> Promise<{ temp, hum, smoke, light, level, aiV5 }>
     SPMock.statsData()          -> stats object or null
     SPMock.ready                -> true once the files are loaded

   All values are SIMULATED.
   ========================================================= */
window.SPMock = (function () {
  'use strict';

  const CFG = window.SP_CONFIG || {};
  const PATHS = Object.assign(
    { etat: 'mock/etat.json', historique: 'mock/historique.json', stats: 'mock/stats.json' },
    CFG.mockPaths || {}
  );

  let etat = null;         // current state (base of the simulation)
  let stats = null;        // 24 h aggregates
  let inited = false;
  let ready = false;
  const t0 = Date.now();   // simulation clock

  /* ---------- embedded fallbacks (same values as the JSON files) ---------- */
  const FALLBACK_ETAT = {
    sensors: { temperatureC: 24.3, humidityPct: 44.0, smokePct: 5.0, lightPct: 9.0, flameDetected: 0 },
    alarm: { level: 0 },
    ai: { riskScore: 3, source: 'estimate' }
  };
  const FALLBACK_STATS = {
    sensors: {
      temperatureC: { min: 22.9, avg: 24.2, max: 27.4 },
      humidityPct: { min: 41.0, avg: 45.0, max: 52.0 },
      smokePct: { min: 3.0, avg: 5.0, max: 9.0 },
      lightPct: { min: 7.0, avg: 9.0, max: 12.0 }
    },
    events: { alerts: 1, dangers: 0, fireAlerts: 0, smsSent: 0, reconnects: 2 },
    availabilityPct: 99.7
  };

  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const r1 = v => Math.round(v * 10) / 10;

  async function loadJSON(url) {
    try {
      const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) {
      return null;   // e.g. file:// or missing file -> caller uses the fallback
    }
  }

  /* synthetic 5-min history around a base state, used when historique.json
     cannot be fetched (direct file:// open) */
  function synthHist(base) {
    const out = [];
    for (let age = 300; age >= 0; age -= 5) {
      const ph = (300 - age) / 300 * 2 * Math.PI;
      out.push({
        ageSec: age,
        temp: r1(base.temperatureC + 0.4 * Math.sin(ph * 2.3)),
        hum: r1(base.humidityPct + 1.2 * Math.sin(ph * 1.7)),
        smoke: r1(base.smokePct + 0.8 * Math.sin(ph * 2.9)),
        light: r1(base.lightPct + 0.7 * Math.sin(ph * 3.1)),
        risk: Math.max(1, Math.round(3 + 1.5 * Math.sin(ph * 2.3)))
      });
    }
    return { windowMinutes: 5, sampleIntervalSec: 5, series: out };
  }

  /* ---------- init: load the three files once ---------- */
  async function init() {
    if (inited) return { hist: null };
    inited = true;
    const [e, s, h] = await Promise.all([
      loadJSON(PATHS.etat), loadJSON(PATHS.stats), loadJSON(PATHS.historique)
    ]);
    etat = (e && e.sensors) ? e : FALLBACK_ETAT;
    stats = (s && s.sensors) ? s : FALLBACK_STATS;
    ready = true;
    return { hist: (h && h.series && h.series.length) ? h : synthHist(etat.sensors) };
  }

  /* ---------- snapshot: current pin values for one poll ----------
     Re-reads etat.json (so file edits show up live), then adds a
     gentle drift so the charts move like real sensors.           */
  async function snapshot() {
    if (!inited) await init();
    const fresh = await loadJSON(PATHS.etat);
    if (fresh && fresh.sensors) etat = fresh;
    const b = etat.sensors;
    const t = (Date.now() - t0) / 1000;
    const drift = (v, amp) => v + amp * Math.sin(t / 19) + (Math.random() - 0.5) * amp * 0.5;
    return {
      temp: r1(clamp(drift(b.temperatureC, 0.6), -20, 150)),
      hum: r1(clamp(drift(b.humidityPct, 2), 0, 100)),
      smoke: r1(clamp(drift(b.smokePct, 1.5), 0, 100)),
      light: r1(clamp(drift(b.lightPct, 1.2), 0, 100)),
      level: (etat.alarm && Number.isInteger(etat.alarm.level)) ? etat.alarm.level : null,
      aiV5: (etat.ai && etat.ai.source === 'model') ? etat.ai.riskScore : null
    };
  }

  function statsData() { return stats; }

  return { init, snapshot, statsData, get ready() { return ready; } };
})();
