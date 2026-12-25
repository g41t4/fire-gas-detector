/* =========================================================
   SafePanel — AI fire-risk prediction (data/prediction.js)

   Baseline logistic model, in-browser. It combines five risk
   factors (high temperature, fast rise, smoke, flame, dry air)
   into a 0–100 % fire-risk score.

   z = B0 + wT·Te + wR·dRise + wS·Se + wF·flame + wH·He
       Te = max(0, temp − 30 °C)      overheating above ambient
       dRise = min(15, max(0, rise))  rise rate in °C/min, capped
       Se = max(0, smoke %)           smoke level
       flame = 0 or 1                 flame detected (light ≥ flameL)
       He = max(0, 45 − humidity %)   dry air
   score = 100 / (1 + e^(−z))

   NOTE (team design principle): this estimate is an additional
   signal only. It never replaces the ESP32's local threshold
   alarm, which keeps working without internet. If the trained
   model (Person 2) publishes its score on V5, the dashboard
   uses that value instead of this estimate.
   ========================================================= */
window.SPPredict = (function () {
  'use strict';

  const B0 = -4.0;                                   // model intercept
  const W = {                                        // contribution weights
    fTemp: 0.07,    // per °C above 30
    fRise: 0.14,    // per °C/min of rise
    fSmoke: 0.07,   // per smoke %
    fFlame: 2.5,    // flat bonus when a flame is detected
    fHum: 0.02      // per % of dryness below 45
  };

  function riskCrit() {
    const c = window.SP_CONFIG && window.SP_CONFIG.thresholds;
    return (c && c.riskCrit) || 80;
  }

  /* individual factor contributions (in logit points) */
  function contributions(temp, hum, smoke, flame, dT) {
    const Te = Math.max(0, temp - 30);
    const d = Math.min(15, Math.max(0, dT));
    const Se = Math.max(0, smoke);
    const He = Math.max(0, 45 - hum);
    return {
      fTemp: W.fTemp * Te,
      fRise: W.fRise * d,
      fSmoke: W.fSmoke * Se,
      fFlame: W.fFlame * (flame ? 1 : 0),
      fHum: W.fHum * He
    };
  }

  /* main entry: returns { score: 0–100, factors: [{k, v}] top contributors } */
  function estimate(temp, hum, smoke, flame, dT) {
    const c = contributions(temp, hum, smoke, flame, dT);
    const z = B0 + c.fTemp + c.fRise + c.fSmoke + c.fFlame + c.fHum;
    const score = Math.round(100 / (1 + Math.exp(-z)));
    const factors = Object.entries(c)
      .filter(x => x[1] > 0.25)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => ({ k, v: Math.round(v * 10) / 10 }));
    return { score, factors };
  }

  /* risk band from a score: low < 25 ≤ elev < 55 ≤ high < riskCrit ≤ crit */
  function bandOf(score) {
    const rc = riskCrit();
    return score < 25 ? 'low' : score < 55 ? 'elev' : score < rc ? 'high' : 'crit';
  }

  /* validate a V5 value coming from the trained model */
  function fromV5(v) {
    return (v != null && v >= 0 && v <= 100) ? Math.round(v) : null;
  }

  return { estimate, bandOf, contributions, fromV5, W, B0 };
})();
