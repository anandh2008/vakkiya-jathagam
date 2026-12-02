// Vakkiya-style planetary model (Surya-Siddhanta structure: mean + manda + sighra).
// SS revolutions are exact; epoch offsets / epicycle sizes were calibrated against 9 real Vakkiya printouts
// (Sun & Moon ~0.04 deg, Jupiter ~0.25, Saturn ~0.4, Mercury ~0.25, Venus ~0.4, Mars ~1.3 deg rms).
// If genuine Vakya tables are obtained later, replace `vakkiyaLongitudes` only; the rest of the app keeps working.
import { norm } from './engine.js';

const D = Math.PI / 180, R = 180 / Math.PI;
const DM = 1577917828; // civil days in a Mahayuga
const KALI_JD = 588465.5;

const PL = {
  sun:  { rev: 4320000,  mr: 387,    mc: 13.8333, p: [0.17, 273.60] },
  moon: { rev: 57753336, mr: 488203, mc: 31.6667, p: [359.62, 85.20] },
  mars: { rev: 2296832,  mr: 204, mc: 60.84, sc: 231.70, p: [359.69, 30.95] },
  merc: { rev: 4320000,  mr: 368, mc: 24.75, sc: 128.59, srev: 17936000, p: [0.17, 42.58, 121.77] },
  jup:  { rev: 364220,   mr: 900, mc: 34.64, sc: 71.20, p: [356.22, 154.45] },
  ven:  { rev: 4320000,  mr: 535, mc: 12.48, sc: 261.57, srev: 7022376, p: [0.88, 234.99, 348.92] },
  sat:  { rev: 146568,   mr: 39,  mc: 56.20, sc: 34.68, p: [0.51, 218.74] },
};
const RAHU = { rev: -232238, n0: 0 };
export const RAHU_CAL = { n0: 174.918 }; // calibrated on 9 printouts (Rahu ~0.05 deg)

const ahar = (jd) => jd - KALI_JD + 0.21;
const sunMean = (A) => norm((360 * 4320000 * A) / DM);

function lon(name, A) {
  const c = PL[name], p = c.p;
  const m = norm((360 * c.rev * A) / DM + p[0]);
  const ap = norm(p[1] + (360 * c.mr * A) / DM);
  const eq = Math.asin((c.mc / 360) * Math.sin((m - ap) * D)) * R;
  const l1 = m - eq;
  if (!c.sc) return norm(l1);
  const s = c.srev ? norm((360 * c.srev * A) / DM + p[2]) : sunMean(A);
  const sg = (s - l1) * D, r = c.sc / 360;
  return norm(l1 + Math.atan2(r * Math.sin(sg), 1 + r * Math.cos(sg)) * R);
}
export function rahuLon(A) { return norm((360 * RAHU.rev * A) / DM + RAHU_CAL.n0); }

// returns 9 grahas [Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu]: {lon, retro}
export function vakkiyaLongitudes(jd) {
  const A = ahar(jd), A2 = ahar(jd - 0.5);
  const names = ['sun', 'moon', 'mars', 'merc', 'jup', 'ven', 'sat'];
  const out = names.map((n) => {
    const l = lon(n, A);
    let retro = false;
    if (n !== 'sun' && n !== 'moon') {
      let d = l - lon(n, A2); if (d > 180) d -= 360; if (d < -180) d += 360; retro = d < 0;
    }
    return { lon: l, retro };
  });
  const r = rahuLon(A);
  out.push({ lon: r, retro: true }, { lon: norm(r + 180), retro: true });
  return out;
}
export const sunLonAt = (jd) => lon('sun', ahar(jd));
export const moonLonAt = (jd) => lon('moon', ahar(jd));
