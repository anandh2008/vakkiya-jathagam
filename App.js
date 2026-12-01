import React, { useState } from 'react';
import {
  SafeAreaView, ScrollView, View, Text, TouchableOpacity,
  TextInput, StyleSheet, Dimensions, StatusBar, Platform,
} from 'react-native';

const ACC = '#E8741E';
const BG = '#FFF8F0';

const RASI = ['மேஷம்','ரிஷபம்','மிதுனம்','கடகம்','சிம்மம்','கன்னி','துலாம்','விருச்சிகம்','தனுசு','மகரம்','கும்பம்','மீனம்'];
const NAK = ['அசுவினி','பரணி','கார்த்திகை','ரோகிணி','மிருகசீரிடம்','திருவாதிரை','புனர்பூசம்','பூசம்','ஆயில்யம்','மகம்','பூரம்','உத்திரம்','அஸ்தம்','சித்திரை','சுவாதி','விசாகம்','அனுஷம்','கேட்டை','மூலம்','பூராடம்','உத்திராடம்','திருவோணம்','அவிட்டம்','சதயம்','பூரட்டாதி','உத்திரட்டாதி','ரேவதி'];
const GR = ['சூரியன்','சந்திரன்','செவ்வாய்','புதன்','குரு','சுக்கிரன்','சனி','ராகு','கேது','மாந்தி','லக்னம்'];
const SH = ['சூ','சந்','செ','பு','கு','சுக்','சனி','ரா','கே','மா','ல'];
const YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17];
const LORD = ['கேது','சுக்கிரன்','சூரியன்','சந்திரன்','செவ்வாய்','ராகு','குரு','சனி','புதன்'];
const YD = 365.25 * 86400000;

// Reference charts from the uploaded PDFs (Tenkasi, IST).
// Order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu, Maandi, Lagna. R = retrograde.
const SAMPLES = [
  { id: '01-10-2023 4:13 PM', dt: [2023,10,1,16,13], tithi: 'Krishna Tritiya', sr: '06:12:20', ss: '18:08:13',
    deg: ['163 22 21','009 09 30','177 35 01','156 01 20','019 47 37 R','120 57 26','297 44 18 R','360 23 30','180 23 30','316 03 09','310 07 37'] },
  { id: '13-12-2023 6:30 AM', dt: [2023,12,13,6,30], tithi: 'Krishna Amavasya', sr: '06:29:49', ss: '17:59:06',
    deg: ['236 17 28','236 41 24','228 52 24','233 06 05 R','011 46 42 R','194 45 57','299 26 01','356 31 22','176 31 22','317 41 46','236 25 16'] },
  { id: '05-07-2025 3:24 AM', dt: [2025,7,5,3,24], tithi: 'Shukla Dashami', sr: '06:09:57', ss: '18:40:22',
    deg: ['078 42 27','190 54 02','135 07 47','097 34 54 R','072 20 37','036 34 29','328 16 46 R','326 18 44','146 18 44','011 44 55','039 36 02'] },
  { id: '22-09-1999 7:40 AM', dt: [1999,9,22,7,40], tithi: 'Shukla Dwadashi', sr: '06:13:12', ss: '18:13:36',
    deg: ['154 24 24','293 03 21','232 27 02','171 32 31','009 44 14 R','119 55 22','015 45 29 R','105 28 23','285 28 23','236 04 23','176 34 14'] },
  { id: '20-12-2021 5:36 PM', dt: [2021,12,20,17,36], tithi: 'Krishna Dwitiya', sr: '06:33:40', ss: '18:02:30',
    deg: ['244 25 44','078 49 40','219 47 30','262 33 14','304 47 41','274 38 50','279 12 45','034 50 32','214 50 32','019 38 45','058 09 21'] },
  { id: '03-02-2012 4:38 PM', dt: [2012,2,3,16,38], tithi: 'Shukla Ekadashi', sr: '06:45:07', ss: '18:23:29',
    deg: ['289 54 59','056 30 21','144 22 12 R','297 45 37','008 38 39','328 37 46','181 40 21','226 04 08','046 04 08','328 43 35','085 13 33'] },
  { id: '30-09-2026 9:50 AM', dt: [2026,9,30,9,50], tithi: 'Krishna Chaturthi', sr: '06:12:24', ss: '18:08:39',
    deg: ['162 21 02','026 22 25','095 37 52','187 57 21','116 35 09','198 43 42','337 39 37 R','302 21 22','122 21 22','242 40 32','215 39 23'] },
  { id: '27-02-2024 7:00 AM', dt: [2024,2,27,7,0], tithi: 'Krishna Tritiya', sr: '06:38:51', ss: '18:27:56',
    deg: ['313 43 28','161 24 54','287 07 55','323 11 49','016 49 21','287 17 23','307 11 04','352 29 41','172 29 41','067 12 51','319 50 09'] },
  { id: '06-11-2023 5:37 PM', dt: [2023,11,6,17,37], tithi: 'Krishna Navami', sr: '06:14:24', ss: '17:53:46',
    deg: ['199 15 12','120 59 55','202 18 34','217 14 42','015 30 41 R','154 08 11','297 39 44','358 29 02','178 29 02','326 29 21','014 21 36'] },
];

// ---------- calculation helpers ----------
function parseDms(s) {
  const retro = /R/i.test(s);
  const n = s.replace(/R/gi, '').trim().split(/\s+/).map(Number);
  if (n.length !== 3 || n.some(isNaN)) return null;
  return { lon: (n[0] + n[1] / 60 + n[2] / 3600) % 360, retro };
}
function dms(lon) {
  let d = Math.floor(lon);
  let mf = (lon - d) * 60;
  let m = Math.floor(mf);
  let s = Math.round((mf - m) * 60);
  if (s === 60) { s = 0; m += 1; }
  if (m === 60) { m = 0; d += 1; }
  return `${d}° ${m}' ${s}"`;
}
function nakInfo(lon) {
  const span = 360 / 27;
  const n = Math.floor(lon / span);
  const pada = Math.floor((lon - n * span) / (span / 4)) + 1;
  return { n, pada };
}
function fmtDate(d) {
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}
function fmtBal(b) {
  const y = Math.floor(b);
  const mf = (b - y) * 12;
  const m = Math.floor(mf);
  const d = Math.round((mf - m) * 30);
  return `${y} வருடம் ${m} மாதம் ${d} நாள்`;
}
function dashaCalc(moonLon, birth) {
  const span = 360 / 27;
  const n = Math.floor(moonLon / span);
  const frac = (moonLon - n * span) / span;
  const L = n % 9;
  const bal = (1 - frac) * YEARS[L];
  let t = birth.getTime() - frac * YEARS[L] * YD;
  const list = [];
  for (let i = 0; i < 9; i++) {
    const k = (L + i) % 9;
    const st = t;
    const en = st + YEARS[k] * YD;
    const bh = [];
    let bt = st;
    for (let j = 0; j < 9; j++) {
      const s = (k + j) % 9;
      const be = bt + (YEARS[k] * YEARS[s] / 120) * YD;
      bh.push({ lord: LORD[s], start: new Date(bt), end: new Date(be) });
      bt = be;
    }
    list.push({ lord: LORD[k], start: new Date(st), end: new Date(en), bh });
    t = en;
  }
  return { bal, lord: LORD[L], list };
}
function buildCells(lons, navamsa) {
  const cells = Array.from({ length: 12 }, () => []);
  lons.forEach((g, i) => {
    const r = navamsa ? Math.floor(g.lon / (30 / 9)) % 12 : Math.floor(g.lon / 30);
    cells[r].push(SH[i] + (g.retro ? '(வ)' : ''));
  });
  return cells;
}

// ---------- South Indian chart ----------
const POS = { 11:[0,0], 0:[0,1], 1:[0,2], 2:[0,3], 10:[1,0], 3:[1,3], 9:[2,0], 4:[2,3], 8:[3,0], 7:[3,1], 6:[3,2], 5:[3,3] };
function Chart({ title, cells, center }) {
  const S = Math.min(Dimensions.get('window').width - 32, 380);
  const c = S / 4;
  return (
    <View style={{ alignItems: 'center', marginVertical: 8 }}>
      <Text style={st.h2}>{title}</Text>
      <View style={{ width: S, height: S, borderWidth: 1.5, borderColor: ACC, backgroundColor: '#fff' }}>
        {Object.keys(POS).map((r) => {
          const [row, col] = POS[r];
          return (
            <View key={r} style={{ position: 'absolute', left: col * c, top: row * c, width: c, height: c, borderWidth: 0.5, borderColor: ACC, padding: 3 }}>
              <Text style={st.tiny}>{RASI[r].slice(0, 3)}</Text>
              <Text style={st.cell}>{cells[r].join(' ')}</Text>
            </View>
          );
        })}
        <View style={{ position: 'absolute', left: c, top: c, width: 2 * c, height: 2 * c, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={st.center}>{center}</Text>
        </View>
      </View>
    </View>
  );
}

// ---------- screens ----------
export default function App() {
  const [tab, setTab] = useState('home');
  const [chart, setChart] = useState(null);
  const [open, setOpen] = useState(null);
  const [mDate, setMDate] = useState('');
  const [mTime, setMTime] = useState('');
  const [mDeg, setMDeg] = useState(Array(11).fill(''));
  const [err, setErr] = useState('');

  const load = (label, birth, degs, extra) => {
    const lons = degs.map(parseDms);
    if (lons.some((x) => !x)) { setErr('Degree format: DDD MM SS (வக்ரம்-னா கடைசியில் R)'); return; }
    setErr(''); setOpen(null);
    setChart({ label, birth, lons, extra: extra || {}, dasha: dashaCalc(lons[1].lon, birth) });
    setTab('chart');
  };
  const loadSample = (s) => load(s.id, new Date(...[s.dt[0], s.dt[1] - 1, s.dt[2], s.dt[3], s.dt[4]]), s.deg, s);
  const loadManual = () => {
    const d = mDate.trim().split('-').map(Number);
    const t = mTime.trim().split(':').map(Number);
    if (d.length !== 3 || t.length !== 2 || d.concat(t).some(isNaN)) { setErr('Date: YYYY-MM-DD, Time: HH:MM (24 hr)'); return; }
    load(`${mDate} ${mTime}`, new Date(d[0], d[1] - 1, d[2], t[0], t[1]), mDeg, {});
  };

  const Tab = ({ id, label }) => (
    <TouchableOpacity style={[st.tab, tab === id && st.tabOn]} onPress={() => setTab(id)}>
      <Text style={[st.tabTxt, tab === id && { color: '#fff' }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={st.root}>
      <View style={st.header}><Text style={st.title}>வாக்கிய ஜாதகம்</Text></View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        {tab === 'home' && (
          <View>
            <Text style={st.h2}>மாதிரி ஜாதகங்கள் (PDF-லிருந்து)</Text>
            {SAMPLES.map((s) => (
              <TouchableOpacity key={s.id} style={st.card} onPress={() => loadSample(s)}>
                <Text style={st.cardTxt}>{s.id}</Text>
                <Text style={st.sub}>தென்காசி · {s.tithi}</Text>
              </TouchableOpacity>
            ))}
            <Text style={[st.h2, { marginTop: 20 }]}>புதிய ஜாதகம் (கிரக நிலை உள்ளிடு)</Text>
            <Text style={st.sub}>வாக்கிய பஞ்சாங்கத்தில் உள்ள கிரக டிகிரியை "DDD MM SS" என்று உள்ளிடவும்.</Text>
            <TextInput style={st.input} placeholder="Date YYYY-MM-DD" value={mDate} onChangeText={setMDate} />
            <TextInput style={st.input} placeholder="Time HH:MM (24 hr)" value={mTime} onChangeText={setMTime} />
            {GR.map((g, i) => (
              <TextInput key={g} style={st.input} placeholder={`${g}  (e.g. 163 22 21)`} value={mDeg[i]}
                onChangeText={(v) => setMDeg(mDeg.map((x, j) => (j === i ? v : x)))} />
            ))}
            {!!err && <Text style={st.err}>{err}</Text>}
            <TouchableOpacity style={st.btn} onPress={loadManual}><Text style={st.btnTxt}>கணக்கிடு</Text></TouchableOpacity>
          </View>
        )}

        {tab !== 'home' && !chart && <Text style={st.sub}>முதலில் Home-ல் ஒரு ஜாதகம் தேர்வு செய்யவும்.</Text>}

        {tab === 'chart' && chart && (() => {
          const lag = chart.lons[10].lon, moon = chart.lons[1].lon;
          const nk = nakInfo(moon);
          return (
            <View>
              <Text style={st.h2}>{chart.label}</Text>
              <View style={st.card}>
                <Text style={st.cardTxt}>லக்னம்: {RASI[Math.floor(lag / 30)]}</Text>
                <Text style={st.cardTxt}>ராசி: {RASI[Math.floor(moon / 30)]}</Text>
                <Text style={st.cardTxt}>நட்சத்திரம்: {NAK[nk.n]} பாதம் {nk.pada}</Text>
                {chart.extra.tithi && <Text style={st.sub}>திதி: {chart.extra.tithi}</Text>}
                {chart.extra.sr && <Text style={st.sub}>சூரிய உதயம் {chart.extra.sr} · அஸ்தமனம் {chart.extra.ss}</Text>}
              </View>
              <Chart title="ராசி" cells={buildCells(chart.lons, false)} center={'ராசி\n' + fmtDate(chart.birth)} />
              <Chart title="நவாம்சம்" cells={buildCells(chart.lons, true)} center={'நவாம்சம்'} />
              <Text style={st.h2}>கிரக நிலை</Text>
              {chart.lons.map((g, i) => {
                const k = nakInfo(g.lon);
                return (
                  <View key={i} style={st.row}>
                    <Text style={[st.rc, { flex: 1.2 }]}>{GR[i]}{g.retro ? ' (வ)' : ''}</Text>
                    <Text style={[st.rc, { flex: 1.3 }]}>{dms(g.lon)}</Text>
                    <Text style={[st.rc, { flex: 1.2 }]}>{RASI[Math.floor(g.lon / 30)]}</Text>
                    <Text style={[st.rc, { flex: 1.5 }]}>{NAK[k.n]} {k.pada}</Text>
                  </View>
                );
              })}
            </View>
          );
        })()}

        {tab === 'dasha' && chart && (
          <View>
            <Text style={st.h2}>விம்சோத்தரி தசை</Text>
            <View style={st.card}>
              <Text style={st.cardTxt}>இருப்பு தசை: {chart.dasha.lord}</Text>
              <Text style={st.sub}>{fmtBal(chart.dasha.bal)}</Text>
            </View>
            {chart.dasha.list.map((d, i) => {
              const now = new Date();
              const cur = d.start <= now && now < d.end;
              return (
                <View key={i}>
                  <TouchableOpacity style={[st.card, cur && { borderColor: ACC, borderWidth: 2 }]} onPress={() => setOpen(open === i ? null : i)}>
                    <Text style={st.cardTxt}>{d.lord} தசை{cur ? '  ◀ தற்போது' : ''}</Text>
                    <Text style={st.sub}>{fmtDate(d.start)} → {fmtDate(d.end)}</Text>
                  </TouchableOpacity>
                  {open === i && d.bh.map((b, j) => (
                    <View key={j} style={st.bh}>
                      <Text style={st.rc}>{b.lord} புக்தி</Text>
                      <Text style={st.rc}>{fmtDate(b.start)} → {fmtDate(b.end)}</Text>
                    </View>
                  ))}
                </View>
              );
            })}
            <Text style={st.sub}>தசை ஆண்டு = 365.25 நாட்கள்.</Text>
          </View>
        )}
      </ScrollView>
      <View style={st.tabs}>
        <Tab id="home" label="Home" />
        <Tab id="chart" label="Chart" />
        <Tab id="dasha" label="Dasha" />
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { backgroundColor: ACC, paddingVertical: 14, alignItems: 'center' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  h2: { fontSize: 18, fontWeight: '700', color: '#5a2d0c', marginVertical: 8 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginVertical: 5, borderWidth: 1, borderColor: '#f0d9c4' },
  cardTxt: { fontSize: 16, color: '#222', marginVertical: 1 },
  sub: { fontSize: 13, color: '#777', marginVertical: 2 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#f0d9c4', borderRadius: 10, padding: 10, marginVertical: 4, fontSize: 15 },
  btn: { backgroundColor: ACC, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 12 },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '700' },
  err: { color: '#c0392b', marginTop: 6 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#f0d9c4', backgroundColor: '#fff' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabOn: { backgroundColor: ACC },
  tabTxt: { fontSize: 15, fontWeight: '600', color: ACC },
  tiny: { fontSize: 8, color: '#aaa' },
  cell: { fontSize: 12, fontWeight: '700', color: '#222' },
  center: { fontSize: 13, color: ACC, textAlign: 'center', fontWeight: '700' },
  row: { flexDirection: 'row', paddingVertical: 7, borderBottomWidth: 0.5, borderColor: '#e6d3c0' },
  rc: { fontSize: 12, color: '#222' },
  bh: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 6, backgroundColor: '#fff3e6' },
});
