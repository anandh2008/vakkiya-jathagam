import * as E from './engine.js';
import * as V from './vakya.js';
import * as D from './data.js';

const { norm } = E;
const SPAN = 360 / 27;
export const rasiOf = (lon) => Math.floor(norm(lon) / 30);
export function nakInfo(lon) {
  const l = norm(lon), n = Math.floor(l / SPAN);
  return { n, pada: Math.floor((l - n * SPAN) / (SPAN / 4)) + 1 };
}
export function dms(lon) {
  const l = norm(lon); let d = Math.floor(l), mf = (l - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60);
  if (s === 60) { s = 0; m++; } if (m === 60) { m = 0; d++; }
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}
export function parseDms(str) {
  const retro = /R|வ/i.test(str);
  const n = String(str).replace(/[R(வ)]/gi, '').trim().split(/[\s°'":]+/).filter(Boolean).map(Number);
  if (n.length < 1 || n.some(isNaN)) return null;
  return { lon: norm((n[0] || 0) + (n[1] || 0) / 60 + (n[2] || 0) / 3600), retro };
}
const p2 = (x) => String(x).padStart(2, '0');
export const fmtDate = (d) => `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}`;
export function fmtTimeJd(jd, tz) {
  if (!jd) return '--';
  const t = E.jdToLocalParts(jd + 0.5 / 86400, tz);
  return `${p2(t.hh)}:${p2(t.mm)}:${p2(t.ss)}`;
}
export const fmtHM = (jd, tz) => fmtTimeJd(jd, tz).slice(0, 5);
export function weekdayOf(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
export function addDays(y, m, d, n) { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }

// ---------- Panchangam elements ----------
export function pancha(jd) {
  const s = V.sunLonAt(jd), m = V.moonLonAt(jd), diff = norm(m - s);
  const tithi = Math.floor(diff / 12); // 0..29
  const k = Math.floor(diff / 6); // 0..59
  const karana = k === 0 ? D.KARANA_FIXED[0] : k >= 57 ? D.KARANA_FIXED[k - 56] : D.KARANA7[(k - 1) % 7];
  return { tithi, paksha: tithi < 15 ? 'சுக்ல பட்சம்' : 'கிருஷ்ண பட்சம்', nak: Math.floor(m / SPAN), pada: nakInfo(m).pada,
    yoga: Math.floor(norm(s + m) / SPAN), karana, moonRasi: rasiOf(m), sunRasi: rasiOf(s) };
}
export const tithiName = (t) => (t === 14 ? 'பௌர்ணமி' : t === 29 ? 'அமாவாசை' : D.TITHI[t % 15]);
const fnTithi = (jd) => Math.floor(norm(V.moonLonAt(jd) - V.sunLonAt(jd)) / 12);
const fnNak = (jd) => Math.floor(V.moonLonAt(jd) / SPAN);
const fnYoga = (jd) => Math.floor(norm(V.sunLonAt(jd) + V.moonLonAt(jd)) / SPAN);
const fnKar = (jd) => Math.floor(norm(V.moonLonAt(jd) - V.sunLonAt(jd)) / 6);
export function endTime(fn, jd) { // JD when fn() changes from its value at jd
  const v0 = fn(jd); let a = jd, b = jd;
  for (let i = 0; i < 160; i++) { b = a + 0.25 / 24; if (fn(b) !== v0) break; a = b; }
  for (let i = 0; i < 24; i++) { const mid = (a + b) / 2; if (fn(mid) === v0) a = mid; else b = mid; }
  return b;
}
export const ENDFN = { tithi: fnTithi, nak: fnNak, yoga: fnYoga, karana: fnKar };

// ---------- Tamil date (month changes by Sun's rasi at sunset) ----------
export function tamilDate(y, m, d, lat, lon, tz) {
  const rasiAt = (a, b, c) => rasiOf(V.sunLonAt(E.sunRiseSet(a, b, c, lat, lon, tz).ss));
  const r = rasiAt(y, m, d);
  let day = 1, cur = [y, m, d];
  for (let i = 0; i < 32; i++) { const p = addDays(cur[0], cur[1], cur[2], -1); if (rasiAt(...p) === r) { day++; cur = p; } else break; }
  const gy = r >= 9 && m <= 5 ? y - 1 : y; // new year begins at Chithirai (rasi 0)
  const yi = (((gy - 1987) % 60) + 60) % 60;
  return { day, month: r, monthName: D.TAMIL_MONTH[r], yearName: D.TAMIL_YEAR[yi] };
}

// ---------- Daily panchangam ----------
const RAHU_SLOT = [8, 2, 7, 5, 6, 4, 3], YAMA_SLOT = [5, 4, 3, 2, 1, 7, 6], KULI_SLOT = [7, 6, 5, 4, 3, 2, 1];
const HORA_ORDER = [0, 5, 3, 1, 6, 4, 2]; // Sun Venus Mercury Moon Saturn Jupiter Mars
export const SOOLAM = ['மேற்கு','கிழக்கு','வடக்கு','வடக்கு','தெற்கு','மேற்கு','கிழக்கு'];
export function dayPanchangam(y, m, d, lat, lon, tz) {
  const rs = E.sunRiseSet(y, m, d, lat, lon, tz);
  const wd = weekdayOf(y, m, d), len = (rs.ss - rs.sr) / 8;
  const slot = (n) => ({ s: rs.sr + (n - 1) * len, e: rs.sr + n * len });
  const noon = (rs.sr + rs.ss) / 2;
  const p = pancha(rs.sr + 0.0001);
  const hora = [];
  const nx = addDays(y, m, d, 1), rn = E.sunRiseSet(nx[0], nx[1], nx[2], lat, lon, tz);
  const first = HORA_ORDER.indexOf(wd);
  for (let i = 0; i < 12; i++) hora.push({ lord: HORA_ORDER[(first + i) % 7], s: rs.sr + (i * (rs.ss - rs.sr)) / 12, e: rs.sr + ((i + 1) * (rs.ss - rs.sr)) / 12, day: true });
  for (let i = 0; i < 12; i++) hora.push({ lord: HORA_ORDER[(first + 12 + i) % 7], s: rs.ss + (i * (rn.sr - rs.ss)) / 12, e: rs.ss + ((i + 1) * (rn.sr - rs.ss)) / 12, day: false });
  return {
    sr: rs.sr, ss: rs.ss, wd, p, rahu: slot(RAHU_SLOT[wd]), yama: slot(YAMA_SLOT[wd]), kuligai: slot(KULI_SLOT[wd]),
    abhijit: { s: noon - 24 / 1440, e: noon + 24 / 1440 }, hora, soolam: D.SOOLAM ? D.SOOLAM[wd] : SOOLAM[wd],
    tithiEnd: endTime(fnTithi, rs.sr + 0.0001), nakEnd: endTime(fnNak, rs.sr + 0.0001),
    yogaEnd: endTime(fnYoga, rs.sr + 0.0001), karanaEnd: endTime(fnKar, rs.sr + 0.0001),
  };
}

// ---------- Chart ----------
export function maandiLon(jd, y, m, d, lat, lon, tz) {
  const rs = E.sunRiseSet(y, m, d, lat, lon, tz);
  let day, wd, start, len;
  if (jd >= rs.sr && jd < rs.ss) { day = true; wd = weekdayOf(y, m, d); start = rs.sr; len = rs.ss - rs.sr; }
  else if (jd >= rs.ss) { const n = addDays(y, m, d, 1), r2 = E.sunRiseSet(n[0], n[1], n[2], lat, lon, tz); day = false; wd = weekdayOf(y, m, d); start = rs.ss; len = r2.sr - rs.ss; }
  else { const pv = addDays(y, m, d, -1), r0 = E.sunRiseSet(pv[0], pv[1], pv[2], lat, lon, tz); day = false; wd = weekdayOf(pv[0], pv[1], pv[2]); start = r0.ss; len = rs.sr - r0.ss; }
  const g = (day ? [26, 22, 18, 14, 10, 6, 2] : [10, 6, 2, 26, 22, 18, 14])[wd];
  return norm(E.lagnaSidereal(start + (len * g) / 30, lat, lon) + 0.27);
}
// Returns 11 entries: 9 grahas + Maandi + Lagna ; each {lon, retro}
export function buildChart({ y, m, d, hh, mm, lat, lon, tz }) {
  const jd = E.jdFromLocal(y, m, d, hh, mm, 0, tz);
  const g = V.vakkiyaLongitudes(jd);
  const lag = E.lagnaSidereal(jd, lat, lon);
  const mand = maandiLon(jd, y, m, d, lat, lon, tz);
  const lons = [...g, { lon: mand, retro: false }, { lon: lag, retro: false }];
  return { jd, lons };
}
export const navRasi = (lon) => Math.floor(norm(lon) / (30 / 9)) % 12;
export function buildCells(lons, nav) {
  const cells = Array.from({ length: 12 }, () => []);
  lons.forEach((g, i) => { cells[nav ? navRasi(g.lon) : rasiOf(g.lon)].push(D.GRAHA_SHORT[i] + (g.retro && i < 7 ? '(வ)' : '')); });
  return cells;
}

// ---------- Vimshottari ----------
export function dashaCalc(moonLon, birth) {
  const n = Math.floor(norm(moonLon) / SPAN), frac = (norm(moonLon) - n * SPAN) / SPAN, L = n % 9, YD = 365.25 * 86400000;
  const bal = (1 - frac) * D.DASHA_YEARS[L];
  let t = birth.getTime() - frac * D.DASHA_YEARS[L] * YD;
  const list = [];
  for (let i = 0; i < 9; i++) {
    const k = (L + i) % 9, st = t, en = st + D.DASHA_YEARS[k] * YD;
    list.push({ k, lord: D.DASHA_LORD[k], start: new Date(st), end: new Date(en) });
    t = en;
  }
  return { bal, lord: D.DASHA_LORD[L], list };
}
export function subPeriods(k, start, durYears) { // bhukti within dasha k (or antara within bhukti)
  const YD = 365.25 * 86400000, out = []; let t = start.getTime();
  for (let j = 0; j < 9; j++) {
    const s = (k + j) % 9, dur = (durYears * D.DASHA_YEARS[s]) / 120, e = t + dur * YD;
    out.push({ k: s, lord: D.DASHA_LORD[s], start: new Date(t), end: new Date(e), years: dur });
    t = e;
  }
  return out;
}
export const fmtBal = (b) => { const y = Math.floor(b), mf = (b - y) * 12, m = Math.floor(mf); return `${y} வருடம் ${m} மாதம் ${Math.round((mf - m) * 30)} நாள்`; };

// ---------- Analysis ----------
const kendra = [1, 4, 7, 10];
export function houseOf(lon, lagLon) { return ((rasiOf(lon) - rasiOf(lagLon) + 12) % 12) + 1; }
export function dignity(i, lon) {
  if (i > 6) return '';
  const r = rasiOf(lon);
  if (D.EXALT[i] === r) return 'உச்சம்';
  if ((D.EXALT[i] + 6) % 12 === r) return 'நீசம்';
  if (D.OWN[i].includes(r)) return 'ஆட்சி';
  return '';
}
export function analyse(lons) {
  const R = lons.map((g) => rasiOf(g.lon)), lagR = R[10], moonR = R[1];
  const out = { yogas: [], doshas: [], notes: [] };
  const fromMoon = (i) => ((R[i] - moonR + 12) % 12) + 1;
  if (kendra.includes(fromMoon(4))) out.yogas.push('கஜகேசரி யோகம் - குரு சந்திரனுக்கு கேந்திரத்தில் (புகழ், அறிவு, நல்ல பெயர்)');
  if (R[0] === R[3]) out.yogas.push('புதாதித்ய யோகம் - சூரியன் + புதன் சேர்க்கை (அறிவு, திறமை)');
  if (R[1] === R[2]) out.yogas.push('சந்திர மங்கள யோகம் - சந்திரன் + செவ்வாய் (தன சம்பாத்தியம்)');
  if (R[4] === R[2]) out.yogas.push('குரு மங்கள யோகம் - குரு + செவ்வாய் சேர்க்கை');
  const pm = [[2, 'ருசக யோகம்'], [3, 'பத்ர யோகம்'], [4, 'ஹம்ச யோகம்'], [5, 'மாளவ்ய யோகம்'], [6, 'சச யோகம்']];
  for (const [i, nm] of pm) {
    const h = ((R[i] - lagR + 12) % 12) + 1, dg = dignity(i, lons[i].lon);
    if (kendra.includes(h) && (dg === 'உச்சம்' || dg === 'ஆட்சி')) out.yogas.push(`${nm} (பஞ்ச மகா புருஷ யோகம்) - ${D.GRAHA[i]} கேந்திரத்தில் ${dg}`);
  }
  const lordOf = (h) => D.RASI_LORD[(lagR + h - 1) % 12];
  const kl = [...new Set([1, 4, 7, 10].map(lordOf))], tl = [...new Set([1, 5, 9].map(lordOf))];
  for (const a of kl) for (const b of tl) if (a < b && R[a] === R[b]) out.yogas.push(`ராஜ யோகம் - கேந்திர அதிபதி ${D.GRAHA[a]} + திரிகோண அதிபதி ${D.GRAHA[b]} சேர்க்கை`);
  const moonNbr = [0, 2, 3, 4, 5, 6].some((i) => [R[1], (R[1] + 1) % 12, (R[1] + 11) % 12].includes(R[i]));
  if (!moonNbr) out.yogas.push('கேமத்ரும யோகம் - சந்திரனுக்கு 2/12-ல் கிரகம் இல்லை (பரிகாரம் அவசியம்)');
  if (!out.yogas.length) out.yogas.push('சிறப்பு யோகங்கள் எதுவும் தென்படவில்லை');
  const mh = (ref) => ((R[2] - ref + 12) % 12) + 1, bad = [2, 4, 7, 8, 12];
  const cd = [];
  if (bad.includes(mh(lagR))) cd.push('லக்னத்திலிருந்து');
  if (bad.includes(mh(moonR))) cd.push('சந்திரனிலிருந்து');
  if (bad.includes(mh(R[5]))) cd.push('சுக்கிரனிலிருந்து');
  out.doshas.push(cd.length ? `செவ்வாய் தோஷம் (${cd.join(', ')}) உண்டு` : 'செவ்வாய் தோஷம் இல்லை');
  const rl = norm(lons[7].lon);
  const xs = [0, 1, 2, 3, 4, 5, 6].map((i) => norm(lons[i].lon - rl));
  out.doshas.push(xs.every((x) => x < 180) || xs.every((x) => x > 180) ? 'காலசர்ப்ப தோஷம் உண்டு (அனைத்து கிரகமும் ராகு-கேது இடையே)' : 'காலசர்ப்ப தோஷம் இல்லை');
  const lords6 = lordOf(6), lords8 = lordOf(8);
  out.notes.push(`லக்னாதிபதி: ${D.GRAHA[lordOf(1)]} (${houseOf(lons[lordOf(1)].lon, lons[10].lon)}-ஆம் வீடு)`);
  out.notes.push(`6-ஆம் அதிபதி ${D.GRAHA[lords6]}, 8-ஆம் அதிபதி ${D.GRAHA[lords8]}`);
  return out;
}
export function ashtakavarga(lons) {
  const R = lons.map((g) => rasiOf(g.lon)), src = [R[0], R[1], R[2], R[3], R[4], R[5], R[6], R[10]];
  const per = D.AV.map((tab) => { const b = Array(12).fill(0); tab.forEach((hs, c) => hs.forEach((h) => { b[(src[c] + h - 1) % 12]++; })); return b; });
  const sarva = Array(12).fill(0); per.forEach((b) => b.forEach((v, i) => { sarva[i] += v; }));
  return { per, sarva };
}

// ---------- Transit / palan ----------
export function transitNow(jd) { return V.vakkiyaLongitudes(jd); }
export function dailyPalan(natalMoon, natalNak, jd) {
  const t = V.moonLonAt(jd), tr = rasiOf(t), nk = Math.floor(norm(t) / SPAN);
  const house = ((tr - rasiOf(natalMoon) + 12) % 12) + 1;
  const tara = (((nk - natalNak) % 27) + 27) % 27 % 9;
  return { house, text: D.CHANDRA_PALAN[house - 1], goodMoon: [1, 3, 6, 7, 10, 11].includes(house), tara, taraName: D.TARA[tara], goodTara: D.TARA_GOOD[tara], todayNak: nk, todayRasi: tr };
}
export function sadeSati(natalMoonLon, saturnLon) {
  const diff = (rasiOf(saturnLon) - rasiOf(natalMoonLon) + 12) % 12;
  if (diff === 11) return 'ஏழரைச் சனி - முதல் சுற்று (விரய சனி) நடக்கிறது';
  if (diff === 0) return 'ஏழரைச் சனி - ஜென்ம சனி (மத்திய காலம்) நடக்கிறது';
  if (diff === 1) return 'ஏழரைச் சனி - பாத சனி (இறுதி கட்டம்) நடக்கிறது';
  if (diff === 7) return 'அஷ்டம சனி நடக்கிறது';
  if (diff === 3) return 'கண்ட சனி (4-ஆம் இடம்) நடக்கிறது';
  return 'ஏழரைச் சனி / அஷ்டம சனி தற்போது இல்லை';
}
export function scanIngress(startJd, days, idx, step = 1) {
  const out = []; let prev = rasiOf(V.vakkiyaLongitudes(startJd)[idx].lon);
  for (let i = 1; i <= days; i += step) {
    const jd = startJd + i, r = rasiOf(V.vakkiyaLongitudes(jd)[idx].lon);
    if (r !== prev) { out.push({ jd, from: prev, to: r }); prev = r; }
  }
  return out;
}
export function specialDays(y, m, d, n, lat, lon, tz) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const [yy, mm, dd] = addDays(y, m, d, i), rs = E.sunRiseSet(yy, mm, dd, lat, lon, tz);
    const t = fnTithi(rs.sr + 0.0001), ts = fnTithi(rs.ss), te = fnTithi(rs.ss + 0.8 / 24), nk = fnNak(rs.sr + 0.0001);
    const ev = [];
    if (ts === 29) ev.push('அமாவாசை');
    if (ts === 14) ev.push('பௌர்ணமி');
    if (t === 10 || t === 25) ev.push('ஏகாதசி');
    if (t === 5 || t === 20) ev.push('சஷ்டி');
    if (ts === 12 || ts === 27) ev.push('பிரதோஷம்');
    if (te === 18) ev.push('சங்கடஹர சதுர்த்தி');
    if (t === 3) ev.push('சுக்ல சதுர்த்தி');
    if (nk === 2) ev.push('கிருத்திகை');
    if (ev.length) out.push({ date: new Date(yy, mm - 1, dd), wd: weekdayOf(yy, mm, dd), ev });
  }
  return out;
}
export function subhaDays(y, m, d, n, lat, lon, tz) {
  const good = [0, 1, 3, 4, 5, 7, 8, 11, 12, 13, 14, 16, 20, 21, 22, 25, 26].map(() => 0);
  const goodNak = [0, 3, 4, 7, 11, 12, 13, 14, 16, 20, 21, 22, 25, 26];
  const out = [];
  for (let i = 0; i < n; i++) {
    const [yy, mm, dd] = addDays(y, m, d, i), rs = E.sunRiseSet(yy, mm, dd, lat, lon, tz), mid = (rs.sr + rs.ss) / 2;
    const t = fnTithi(mid) % 15, nk = fnNak(mid), wd = weekdayOf(yy, mm, dd), y2 = fnYoga(mid);
    const ok = ![3, 8, 13, 14].includes(t) && goodNak.includes(nk) && [1, 3, 4, 5].includes(wd) && ![0, 5, 8, 9, 12, 16, 18, 26].includes(y2) && fnTithi(mid) !== 29;
    if (ok) out.push({ date: new Date(yy, mm - 1, dd), wd, nak: nk, tithi: fnTithi(mid) });
  }
  return out;
}

// ---------- Porutham ----------
export function porutham(girl, boy) { // {nak 0-26, rasi 0-11}
  const c = ((boy.nak - girl.nak + 27) % 27) + 1, cr = ((boy.rasi - girl.rasi + 12) % 12) + 1;
  const gg = D.GANA[girl.nak], bg = D.GANA[boy.nak];
  const ye = D.YONI_ENEMY.some(([a, b]) => (D.YONI[girl.nak] === a && D.YONI[boy.nak] === b) || (D.YONI[girl.nak] === b && D.YONI[boy.nak] === a));
  const gl = D.RASI_LORD[girl.rasi], bl = D.RASI_LORD[boy.rasi];
  const enemyLord = D.ENEMY[gl].includes(bl) || D.ENEMY[bl].includes(gl);
  const friendly = gl === bl || D.FRIEND[gl].includes(bl) || D.FRIEND[bl].includes(gl);
  const rj = (n) => D.RAJJU.findIndex((g) => g.includes(n));
  const vd = D.VEDHA.some(([a, b]) => (girl.nak === a && boy.nak === b) || (girl.nak === b && boy.nak === a));
  const vasya = girl.rasi === boy.rasi || D.VASYA[girl.rasi].includes(boy.rasi) || D.VASYA[boy.rasi].includes(girl.rasi);
  const rows = [
    ['தினப் பொருத்தம்', [2, 4, 6, 8, 0].includes(c % 9), `எண்ணிக்கை ${c}`],
    ['கணப் பொருத்தம்', gg === bg || (gg < 2 && bg < 2), `${D.GANA_NAME[gg]} - ${D.GANA_NAME[bg]}`],
    ['மகேந்திரப் பொருத்தம்', [4, 7, 10, 13, 16, 19, 22, 25].includes(c), `எண்ணிக்கை ${c}`],
    ['ஸ்திரீ தீர்க்கம்', c > 13, `எண்ணிக்கை ${c}`],
    ['யோனிப் பொருத்தம்', !ye, `${D.YONI_NAME[D.YONI[girl.nak]]} - ${D.YONI_NAME[D.YONI[boy.nak]]}`],
    ['ராசிப் பொருத்தம்', ![2, 6, 8, 12].includes(cr), `ராசி இடைவெளி ${cr}`],
    ['ராசி அதிபதிப் பொருத்தம்', friendly && !enemyLord, `${D.GRAHA[gl]} - ${D.GRAHA[bl]}`],
    ['வசியப் பொருத்தம்', vasya, ''],
    ['ரஜ்ஜுப் பொருத்தம்', rj(girl.nak) !== rj(boy.nak), `${D.RAJJU_NAME[rj(girl.nak)]} - ${D.RAJJU_NAME[rj(boy.nak)]}`],
    ['வேதைப் பொருத்தம்', !vd, ''],
  ].map(([name, ok, note]) => ({ name, ok, note }));
  const score = rows.filter((r) => r.ok).length;
  const must = rows[8].ok && rows[9].ok;
  return { rows, score, verdict: score >= 7 && must ? 'உத்தமம் - திருமணத்திற்கு பொருத்தமானது' : score >= 5 && must ? 'மத்திமம் - ஜாதகம் பார்த்து முடிவு செய்யவும்' : 'அதமம் - பொருத்தம் குறைவு' };
}

// ---------- Numerology ----------
const CH = { A:1,B:2,C:3,D:4,E:5,F:8,G:3,H:5,I:1,J:1,K:2,L:3,M:4,N:5,O:7,P:8,Q:1,R:2,S:3,T:4,U:6,V:6,W:6,X:5,Y:1,Z:7 };
const red = (n) => { while (n > 9) n = String(n).split('').reduce((a, b) => a + +b, 0); return n; };
export function numerology(d, m, y, name) {
  const birth = red(d), destiny = red(String(d) + String(m) + String(y));
  let nameNo = 0; if (name) { for (const ch of name.toUpperCase()) if (CH[ch]) nameNo += CH[ch]; nameNo = red(nameNo); }
  return { birth, destiny, nameNo };
}
