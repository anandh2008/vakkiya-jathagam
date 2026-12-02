// Offline astronomy engine (no network, no native libs).
// Sun: Meeus ch.25 | Moon: Meeus ch.47 (main terms) | Planets: JPL approximate Keplerian elements (1800-2050)
// Output is sidereal (nirayana). AYANAMSA_OFFSET calibrates to the Vakkiya Panchangam printouts.
// VAKYA_HOOK: if you later get genuine Vakya tables, set a function here that returns 11 longitudes.

export const VAKYA_HOOK = { fn: null };
export const CAL = { ayanOffset: 0.27 };

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
export const norm = (x) => ((x % 360) + 360) % 360;
const sin = (d) => Math.sin(d * D2R);
const cos = (d) => Math.cos(d * D2R);

export function jdFromLocal(y, m, d, hh, mm, ss, tz) {
  const ms = Date.UTC(y, m - 1, d, hh, mm, ss || 0) - tz * 3600000;
  return ms / 86400000 + 2440587.5;
}
export function jdToLocalParts(jd, tz) {
  const dt = new Date((jd - 2440587.5) * 86400000 + tz * 3600000);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), hh: dt.getUTCHours(), mm: dt.getUTCMinutes(), ss: dt.getUTCSeconds() };
}
const deltaT = (y) => (y >= 2015 ? 69 : y >= 2005 ? 65 : y >= 1990 ? 57 : 50); // seconds, rough
const tCent = (jd, y) => (jd + deltaT(y) / 86400 - 2451545.0) / 36525;

export function ayanamsa(jd) {
  const T = (jd - 2451545.0) / 36525;
  return 23.853056 + 1.39688866 * T + 0.000307 * T * T + CAL.ayanOffset;
}

export function sunTropical(T) {
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  return norm(L0 + C - 0.00569);
}

const MOON_TERMS = [
  [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],
  [2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
  [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],
  [4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
  [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],
  [1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
  [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],
  [0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],
  [4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],[1,1,1,0,351],[3,0,-2,0,-340],
  [4,0,-3,0,330],[2,-1,2,0,327],[0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294],
];
export function moonTropical(T) {
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let s = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) {
    const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    s += c * e * sin(d * D + m * M + mp * Mp + f * F);
  }
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.290 * T;
  s += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
  return norm(Lp + s / 1e6);
}
export function meanNode(T) {
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
}

// JPL approximate elements: [a, da, e, de, I, dI, L, dL, peri, dperi, node, dnode]
const EL = {
  mercury: [0.38709927,0.00000037,0.20563593,0.00001906,7.00497902,-0.00594749,252.25032350,149472.67411175,77.45779628,0.16047689,48.33076593,-0.12534081],
  venus:   [0.72333566,0.00000390,0.00677672,-0.00004107,3.39467605,-0.00078890,181.97909950,58517.81538729,131.60246718,0.00268329,76.67984255,-0.27769418],
  earth:   [1.00000261,0.00000562,0.01671123,-0.00004392,-0.00001531,-0.01294668,100.46457166,35999.37244981,102.93768193,0.32327364,0,0],
  mars:    [1.52371034,0.00001847,0.09339410,0.00007882,1.84969142,-0.00813131,-4.55343205,19140.30268499,-23.94362959,0.44441088,49.55953891,-0.29257343],
  jupiter: [5.20288700,-0.00011607,0.04838624,-0.00013253,1.30439695,-0.00183714,34.39644051,3034.74612775,14.72847983,0.21252668,100.47390909,0.20469106],
  saturn:  [9.53667594,-0.00125060,0.05386179,-0.00050991,2.48599187,0.00193609,49.95424423,1222.49362201,92.59887831,-0.41897216,113.66242448,-0.28867794],
};
function helio(name, T) {
  const p = EL[name];
  const a = p[0] + p[1] * T, e = p[2] + p[3] * T, I = p[4] + p[5] * T, L = p[6] + p[7] * T, w = p[8] + p[9] * T, O = p[10] + p[11] * T;
  let M = norm(L - w); if (M > 180) M -= 360;
  let E = M + e * R2D * sin(M);
  for (let i = 0; i < 12; i++) E += (M - E + e * R2D * sin(E)) / (1 - e * cos(E));
  const xp = a * (cos(E) - e), yp = a * Math.sqrt(1 - e * e) * sin(E);
  const om = w - O;
  const x = (cos(om) * cos(O) - sin(om) * sin(O) * cos(I)) * xp + (-sin(om) * cos(O) - cos(om) * sin(O) * cos(I)) * yp;
  const y = (cos(om) * sin(O) + sin(om) * cos(O) * cos(I)) * xp + (-sin(om) * sin(O) + cos(om) * cos(O) * cos(I)) * yp;
  const z = sin(om) * sin(I) * xp + cos(om) * sin(I) * yp;
  return [x, y, z];
}
function planetTropical(name, T) {
  const p = helio(name, T), e = helio('earth', T);
  const x = p[0] - e[0], y = p[1] - e[1];
  const lon = norm(Math.atan2(y, x) * R2D);
  return norm(lon + 1.39688866 * T + 0.000307 * T * T);
}

export function obliquity(T) { return 23.439291 - 0.0130042 * T; }
export function ascTropical(jd, latDeg, lonDeg) {
  const T = (jd - 2451545.0) / 36525;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T;
  const ramc = norm(gmst + lonDeg);
  const eps = obliquity(T);
  const asc = Math.atan2(cos(ramc), -(sin(ramc) * cos(eps) + Math.tan(latDeg * D2R) * sin(eps))) * R2D;
  return norm(asc);
}

// Order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (sidereal). Returns {lon, retro}
export function grahaPositions(jd, y) {
  const T = tCent(jd, y), ay = ayanamsa(jd);
  const trop = [
    sunTropical(T), moonTropical(T), planetTropical('mars', T), planetTropical('mercury', T),
    planetTropical('jupiter', T), planetTropical('venus', T), planetTropical('saturn', T), meanNode(T),
  ];
  const dT = 0.5 / 36525; // half a day for retrograde test
  const prev = [
    null, null, planetTropical('mars', T - dT), planetTropical('mercury', T - dT),
    planetTropical('jupiter', T - dT), planetTropical('venus', T - dT), planetTropical('saturn', T - dT),
  ];
  const out = trop.map((t, i) => {
    let retro = false;
    if (prev[i] !== null && i !== 0 && i !== 1) {
      let d = trop[i] - prev[i]; if (d > 180) d -= 360; if (d < -180) d += 360; retro = d < 0;
    }
    return { lon: norm(t - ay), retro };
  });
  out[7].retro = true; // Rahu (mean) always retrograde
  const ketu = { lon: norm(out[7].lon + 180), retro: true };
  // order => Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu
  return [out[0], out[1], out[2], out[3], out[4], out[5], out[6], out[7], ketu];
}
export function lagnaSidereal(jd, lat, lon) {
  return norm(ascTropical(jd, lat, lon) - ayanamsa(jd));
}

// Sunrise / sunset (centre of disc, with refraction => h0 = -0.5667 deg, matches "bimba madhya")
function sunDecEqt(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = norm(280.46646 + 36000.76983 * T);
  const M = 357.52911 + 35999.05029 * T;
  const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);
  const lam = L0 + C - 0.00569;
  const eps = obliquity(T);
  const dec = Math.asin(sin(eps) * sin(lam)) * R2D;
  const ra = norm(Math.atan2(cos(eps) * sin(lam), cos(lam)) * R2D);
  let eqt = L0 - 0.0057183 - ra; eqt = ((eqt + 180) % 360 + 360) % 360 - 180; // degrees
  return { dec, eqtMin: eqt * 4 };
}
// returns {sr, ss} as JD values for the local civil date (y,m,d)
export function sunRiseSet(y, m, d, lat, lon, tz, h0 = 0) {
  const jd0 = jdFromLocal(y, m, d, 0, 0, 0, tz);
  const res = {};
  for (const kind of ['sr', 'ss']) {
    let tMin = kind === 'sr' ? 360 : 1080; // local minutes guess
    for (let it = 0; it < 4; it++) {
      const jd = jd0 + tMin / 1440;
      const { dec, eqtMin } = sunDecEqt(jd);
      const cosH = (sin(h0) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
      const H = Math.acos(Math.max(-1, Math.min(1, cosH))) * R2D;
      const noon = 720 - 4 * lon - eqtMin + tz * 60;
      tMin = kind === 'sr' ? noon - 4 * H : noon + 4 * H;
    }
    res[kind] = jd0 + tMin / 1440;
  }
  return res;
}
