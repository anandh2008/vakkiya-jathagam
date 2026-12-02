import React, { useState } from 'react';
import { View, ScrollView, Share } from 'react-native';
import * as A from './astro.js';
import * as D from './data.js';
import * as E from './engine.js';
import { Card, H, T, Sub, Btn, Chip, Field, Row, Pill, Select, Chart, C } from './ui.js';

const nowParts = () => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()]; };
const jdNow = (tz) => { const n = new Date(); return E.jdFromLocal(n.getFullYear(), n.getMonth() + 1, n.getDate(), n.getHours(), n.getMinutes(), 0, tz); };
const needChart = (cur) => !cur && <Card><T>முதலில் "ஜாதகம்" tab-ல் ஒரு ஜாதகம் கணிக்கவும் (அல்லது சேமித்த ஜாதகத்தை திறக்கவும்).</T></Card>;
export const dstr = (d) => A.fmtDate(d);

// ---------------- Horoscope result ----------------
export function HoroscopeResult({ cur, onApplyManual, onSave, onNew }) {
  const [sub, setSub] = useState('ராசி');
  const [open, setOpen] = useState(null), [open2, setOpen2] = useState(null);
  const [avSel, setAvSel] = useState(-1);
  const [edit, setEdit] = useState(cur.lons.map((g, i) => A.dms(g.lon) + (g.retro && i < 7 ? ' R' : '')));
  const [retro, setRetro] = useState(cur.lons.map((g) => g.retro));
  const { lons } = cur, [lat, lon, tz] = [cur.city[1], cur.city[2], cur.city[3]];
  const lagLon = lons[10].lon, moonLon = lons[1].lon, nk = A.nakInfo(moonLon);
  const lagR = A.rasiOf(lagLon), moonR = A.rasiOf(moonLon);
  const td = A.tamilDate(cur.y, cur.m, cur.d, lat, lon, tz);
  const pg = A.pancha(cur.jd), rs = E.sunRiseSet(cur.y, cur.m, cur.d, lat, lon, tz);
  const birth = new Date(cur.y, cur.m - 1, cur.d, cur.hh, cur.mm);
  const dasha = A.dashaCalc(moonLon, birth);
  const an = A.analyse(lons), av = A.ashtakavarga(lons);
  const now = new Date();
  const share = () => Share.share({ message: summary(cur, td, pg, lagR, moonR, nk, dasha) });

  return (
    <View>
      <Card style={{ backgroundColor: C.soft }}>
        <H style={{ marginVertical: 2 }}>{cur.name || 'ஜாதகம்'}</H>
        <Sub>{dstr(birth)} · {String(cur.hh).padStart(2, '0')}:{String(cur.mm).padStart(2, '0')} · {cur.city[0]}{cur.manual ? ' · (கைமுறை திருத்தம்)' : ''}</Sub>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          <Btn label="சேமி" onPress={onSave} style={{ marginRight: 8 }} /><Btn label="பகிர்" ghost onPress={share} style={{ marginRight: 8 }} /><Btn label="புதிய" ghost onPress={onNew} />
        </View>
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
        {['ராசி', 'கிரகம்', 'தசா', 'பலன்', 'அஷ்டவர்கம்', 'திருத்து'].map((t) => <Chip key={t} label={t} on={sub === t} onPress={() => setSub(t)} />)}
      </ScrollView>

      {sub === 'ராசி' && (
        <View>
          <Card>
            <T b>லக்னம்: {D.RASI[lagR]}   ராசி: {D.RASI[moonR]}</T>
            <T b>நட்சத்திரம்: {D.NAK[nk.n]} - பாதம் {nk.pada}</T>
            <Sub>{td.yearName} வருடம், {td.monthName} {td.day} · {D.WEEKDAY[A.weekdayOf(cur.y, cur.m, cur.d)]}</Sub>
            <Sub>{A.tithiName(pg.tithi)} ({pg.paksha}) · யோகம்: {D.YOGA[pg.yoga]} · கரணம்: {pg.karana}</Sub>
            <Sub>சூரிய உதயம் {A.fmtTimeJd(rs.sr, tz)} · அஸ்தமனம் {A.fmtTimeJd(rs.ss, tz)}</Sub>
            <Sub>பெயர் எழுத்துக்கள்: {D.NAME_LETTERS[nk.n].split(' ')[nk.pada - 1]}</Sub>
          </Card>
          <Chart title="ராசி கட்டம்" cells={A.buildCells(lons, false)} lagnaRasi={lagR} center={'ராசி\n' + dstr(birth)} />
          <Chart title="நவாம்சம்" cells={A.buildCells(lons, true)} lagnaRasi={A.navRasi(lagLon)} center={'நவாம்சம்'} />
        </View>
      )}

      {sub === 'கிரகம்' && (
        <View>
          <Row head cols={[['கிரகம்', 1.3], ['பாகை', 1.4], ['ராசி', 1.2], ['நட்சத்திரம்', 1.6], ['வீடு', 0.7]]} />
          {lons.map((g, i) => {
            const k = A.nakInfo(g.lon), dg = A.dignity(i, g.lon);
            return <Row key={i} cols={[[D.GRAHA[i] + (g.retro && i < 7 ? ' (வ)' : ''), 1.3], [A.dms(g.lon), 1.4], [D.RASI[A.rasiOf(g.lon)], 1.2], [`${D.NAK[k.n]} ${k.pada}`, 1.6], [String(A.houseOf(g.lon, lagLon)) + (dg ? '\n' + dg : ''), 0.7]]} />;
          })}
          <Sub style={{ marginTop: 8 }}>(வ) = வக்ரம். ராகு/கேது = சராசரி (மத்திம) முறை.</Sub>
        </View>
      )}

      {sub === 'தசா' && (
        <View>
          <Card><T b>பிறக்கும்போது தசை: {dasha.lord}</T><Sub>இருப்பு: {A.fmtBal(dasha.bal)}</Sub></Card>
          {dasha.list.map((d, i) => {
            const cur2 = d.start <= now && now < d.end;
            return (
              <View key={i}>
                <Card onPress={() => { setOpen(open === i ? null : i); setOpen2(null); }} style={cur2 ? { borderColor: C.acc, borderWidth: 2 } : null}>
                  <T b>{d.lord} தசை {cur2 ? ' ◀ நடப்பு' : ''}</T><Sub>{dstr(d.start)} → {dstr(d.end)}</Sub>
                </Card>
                {open === i && A.subPeriods(d.k, d.start, D.DASHA_YEARS[d.k]).map((b, j) => {
                  const cb = b.start <= now && now < b.end;
                  return (
                    <View key={j}>
                      <Card onPress={() => setOpen2(open2 === j ? null : j)} style={{ marginLeft: 16, backgroundColor: cb ? '#FFE9CC' : C.soft }}>
                        <T>{d.lord} - {b.lord} புக்தி{cb ? ' ◀' : ''}</T><Sub>{dstr(b.start)} → {dstr(b.end)}</Sub>
                      </Card>
                      {open2 === j && A.subPeriods(b.k, b.start, b.years).map((a, q) => (
                        <Row key={q} style={{ marginLeft: 32 }} cols={[[`${a.lord} அந்தரம்`, 1.2], [`${dstr(a.start)} → ${dstr(a.end)}`, 2]]} />
                      ))}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      )}

      {sub === 'பலன்' && (
        <View>
          <H>யோகங்கள்</H>{an.yogas.map((y, i) => <Card key={i}><T>{y}</T></Card>)}
          <H>தோஷங்கள்</H>{an.doshas.map((y, i) => <Card key={i}><T>{y}</T></Card>)}
          <Card>{an.notes.map((n, i) => <T key={i}>{n}</T>)}</Card>
          <H>பாவ பலன்</H>
          <Row head cols={[['பாவம்', 2.2], ['ராசி', 1.2], ['அதிபதி', 1], ['கிரகம்', 1.3]]} />
          {Array.from({ length: 12 }, (_, h) => {
            const r = (lagR + h) % 12, inH = lons.map((g, i) => (A.rasiOf(g.lon) === r ? D.GRAHA_SHORT[i] : null)).filter(Boolean).join(' ');
            return <Row key={h} cols={[[`${h + 1}. ${D.BHAVA[h]}`, 2.2], [D.RASI[r], 1.2], [D.GRAHA[D.RASI_LORD[r]], 1], [inH || '-', 1.3]]} />;
          })}
        </View>
      )}

      {sub === 'அஷ்டவர்கம்' && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip label="சர்வாஷ்டகம்" on={avSel < 0} onPress={() => setAvSel(-1)} />
            {D.GRAHA.slice(0, 7).map((g, i) => <Chip key={i} label={g} on={avSel === i} onPress={() => setAvSel(i)} />)}
          </ScrollView>
          <Chart title={avSel < 0 ? `சர்வாஷ்டகவர்க்கம் (மொத்தம் ${av.sarva.reduce((a, b) => a + b, 0)})` : `${D.GRAHA[avSel]} அஷ்டவர்க்கம் (${av.per[avSel].reduce((a, b) => a + b, 0)})`}
            cells={A.buildCells(lons, false)} lagnaRasi={lagR} extra={(avSel < 0 ? av.sarva : av.per[avSel]).map(String)} center={'அஷ்டவர்க்கம்'} />
          <Sub>பிந்துக்கள்: சர்வாஷ்டகத்தில் 28-க்கு மேல் உள்ள வீடுகள் பலமானவை.</Sub>
        </View>
      )}

      {sub === 'திருத்து' && (
        <View>
          <Card><T>வாக்கிய பஞ்சாங்கத்தின் துல்லிய பாகை உங்களிடம் இருந்தால் இங்கே மாற்றலாம். (எ.கா. 163 22 21). வக்ரம் எனில் கடைசியில் R.</T></Card>
          {D.GRAHA.map((g, i) => (
            <Field key={i} label={g} value={edit[i]} onChangeText={(v) => setEdit(edit.map((x, j) => (j === i ? v : x)))} placeholder="DDD MM SS" />
          ))}
          <Btn label="இந்த மதிப்புகளைப் பயன்படுத்து" onPress={() => {
            const out = edit.map((e, i) => { const p = A.parseDms(e); return p ? { lon: p.lon, retro: i < 7 ? (/R/i.test(e) || retro[i]) : false } : null; });
            if (out.some((x) => !x)) return;
            out[8] = { lon: (out[7].lon + 180) % 360, retro: true };
            onApplyManual(out);
          }} />
        </View>
      )}
    </View>
  );
}
function summary(cur, td, pg, lagR, moonR, nk, dasha) {
  const g = cur.lons.map((x, i) => `${D.GRAHA[i]}: ${A.dms(x.lon)} ${D.RASI[A.rasiOf(x.lon)]}`).join('\n');
  return `வள்ளுவன் ஜாதகம்\n${cur.name} · ${cur.d}-${cur.m}-${cur.y} ${cur.hh}:${String(cur.mm).padStart(2, '0')} · ${cur.city[0]}\nலக்னம்: ${D.RASI[lagR]} · ராசி: ${D.RASI[moonR]} · நட்சத்திரம்: ${D.NAK[nk.n]} ${nk.pada}\n${A.tithiName(pg.tithi)} · ${td.yearName} ${td.monthName} ${td.day}\nதசா இருப்பு: ${dasha.lord} ${A.fmtBal(dasha.bal)}\n\n${g}`;
}

// ---------------- Panchangam ----------------
export function PanchangScreen({ city, cityItems, setCity }) {
  const [dt, setDt] = useState(nowParts());
  const [mode, setMode] = useState('நாள்');
  const [lat, lon, tz] = [city[1], city[2], city[3]];
  const step = (n) => setDt(A.addDays(dt[0], dt[1], dt[2], n));
  const pg = A.dayPanchangam(dt[0], dt[1], dt[2], lat, lon, tz), td = A.tamilDate(dt[0], dt[1], dt[2], lat, lon, tz);
  const t = (jd) => A.fmtHM(jd, tz);
  const nxt = (jd) => { const p = E.jdToLocalParts(jd, tz); return p.d !== dt[2] ? ' (மறுநாள்)' : ''; };
  return (
    <View>
      <Select label="ஊர்" value={city[0]} items={cityItems} onChange={setCity} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Btn label="◀" ghost onPress={() => step(-1)} /><T b>{String(dt[2]).padStart(2, '0')}-{String(dt[1]).padStart(2, '0')}-{dt[0]}</T>
        <Btn label="▶" ghost onPress={() => step(1)} /><Btn label="இன்று" ghost onPress={() => setDt(nowParts())} />
      </View>
      <View style={{ flexDirection: 'row' }}><Chip label="நாள்" on={mode === 'நாள்'} onPress={() => setMode('நாள்')} /><Chip label="ஹோரை" on={mode === 'ஹோரை'} onPress={() => setMode('ஹோரை')} /><Chip label="மாதம்" on={mode === 'மாதம்'} onPress={() => setMode('மாதம்')} /></View>
      {mode === 'நாள்' && (
        <View>
          <Card style={{ backgroundColor: C.soft }}>
            <H style={{ marginVertical: 2 }}>{D.WEEKDAY[pg.wd]}கிழமை</H>
            <T b>{td.yearName} வருடம் · {td.monthName} {td.day}</T>
            <Sub>சூரிய உதயம் {A.fmtTimeJd(pg.sr, tz)} · அஸ்தமனம் {A.fmtTimeJd(pg.ss, tz)}</Sub>
          </Card>
          <Card>
            <T b>திதி: {A.tithiName(pg.p.tithi)} ({pg.p.paksha})</T><Sub>{t(pg.tithiEnd)} வரை{nxt(pg.tithiEnd)}</Sub>
            <T b>நட்சத்திரம்: {D.NAK[pg.p.nak]}</T><Sub>{t(pg.nakEnd)} வரை{nxt(pg.nakEnd)}</Sub>
            <T b>யோகம்: {D.YOGA[pg.p.yoga]}</T><Sub>{t(pg.yogaEnd)} வரை{nxt(pg.yogaEnd)}</Sub>
            <T b>கரணம்: {pg.p.karana}</T><Sub>{t(pg.karanaEnd)} வரை{nxt(pg.karanaEnd)}</Sub>
            <T b>சந்திரன் ராசி: {D.RASI[pg.p.moonRasi]}</T>
          </Card>
          <Card>
            <Row cols={[['ராகு காலம்', 1.2], [`${t(pg.rahu.s)} - ${t(pg.rahu.e)}`, 1.5, { color: C.bad, fontWeight: '700' }]]} />
            <Row cols={[['எமகண்டம்', 1.2], [`${t(pg.yama.s)} - ${t(pg.yama.e)}`, 1.5]]} />
            <Row cols={[['குளிகை', 1.2], [`${t(pg.kuligai.s)} - ${t(pg.kuligai.e)}`, 1.5]]} />
            <Row cols={[['அபிஜித் முகூர்த்தம்', 1.2], [`${t(pg.abhijit.s)} - ${t(pg.abhijit.e)}`, 1.5, { color: C.good, fontWeight: '700' }]]} />
            <Row cols={[['சூலம்', 1.2], [pg.soolam, 1.5]]} />
          </Card>
        </View>
      )}
      {mode === 'ஹோரை' && (
        <View>
          <Sub>நல்ல நேரம்: குரு, சுக்கிரன், புதன், சந்திரன் ஹோரை. தவிர்க்க: சனி, செவ்வாய்.</Sub>
          {pg.hora.map((h, i) => {
            const good = [4, 5, 3, 1].includes(h.lord);
            return <Row key={i} cols={[[h.day ? 'பகல்' : 'இரவு', 0.7], [`${t(h.s)} - ${t(h.e)}`, 1.4], [D.GRAHA[h.lord], 1], [good ? 'நல்லது' : '', 0.9, { color: C.good, fontWeight: '700' }]]} />;
          })}
        </View>
      )}
      {mode === 'மாதம்' && <MonthList dt={dt} lat={lat} lon={lon} tz={tz} />}
    </View>
  );
}
function MonthList({ dt, lat, lon, tz }) {
  const first = [dt[0], dt[1], 1], out = [];
  const n = new Date(dt[0], dt[1], 0).getDate();
  for (let i = 0; i < n; i++) {
    const [y, m, d] = A.addDays(first[0], first[1], first[2], i), rs = E.sunRiseSet(y, m, d, lat, lon, tz), p = A.pancha(rs.sr + 0.0001), td = A.tamilDate(y, m, d, lat, lon, tz);
    out.push(<Row key={i} cols={[[`${d}`, 0.45], [D.WEEKDAY[A.weekdayOf(y, m, d)].slice(0, 3), 0.8], [`${td.monthName.slice(0, 4)} ${td.day}`, 1.1], [A.tithiName(p.tithi), 1], [D.NAK[p.nak], 1.2]]} />);
  }
  return <View><Row head cols={[['தே', 0.45], ['கிழமை', 0.8], ['தமிழ் தேதி', 1.1], ['திதி', 1], ['நட்சத்திரம்', 1.2]]} />{out}</View>;
}

// ---------------- Porutham ----------------
export function PoruthamScreen({ cur }) {
  const [g, setG] = useState({ nak: 0, rasi: 0 }), [b, setB] = useState({ nak: 0, rasi: 0 }), [res, setRes] = useState(null);
  const fromCur = (set) => cur && set({ nak: A.nakInfo(cur.lons[1].lon).n, rasi: A.rasiOf(cur.lons[1].lon) });
  const Side = ({ title, v, set }) => (
    <Card>
      <H style={{ marginVertical: 2 }}>{title}</H>
      <Select label="நட்சத்திரம்" value={D.NAK[v.nak]} items={D.NAK} onChange={(i) => set({ ...v, nak: i })} />
      <Select label="ராசி" value={D.RASI[v.rasi]} items={D.RASI} onChange={(i) => set({ ...v, rasi: i })} />
      {cur && <Btn ghost label="தற்போதைய ஜாதகத்திலிருந்து எடு" onPress={() => fromCur(set)} />}
    </Card>
  );
  return (
    <View>
      <Side title="பெண்" v={g} set={setG} /><Side title="ஆண்" v={b} set={setB} />
      <Btn label="பொருத்தம் பார்" onPress={() => setRes(A.porutham(g, b))} />
      {res && (
        <View>
          <Card style={{ backgroundColor: C.soft }}><H style={{ marginVertical: 2 }}>{res.score} / 10</H><T b>{res.verdict}</T></Card>
          {res.rows.map((r, i) => (
            <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}><T b>{r.name}</T>{!!r.note && <Sub>{r.note}</Sub>}</View><Pill ok={r.ok} label={r.ok ? 'உண்டு' : 'இல்லை'} />
            </Card>
          ))}
          <Sub>குறிப்பு: ஊருக்கு ஊர் விதிகள் சிறிது மாறும். திருமண முடிவுக்கு ஜாதகம் முழுவதும் (செவ்வாய் தோஷம், தசா சந்திப்பு) பார்க்கவும்.</Sub>
        </View>
      )}
    </View>
  );
}

// ---------------- More screens ----------------
export function Transit({ cur, city }) {
  if (!cur) return needChart(cur);
  const jd = jdNow(city[3]), tr = A.transitNow(jd), moonR = A.rasiOf(cur.lons[1].lon);
  const gb = ((A.rasiOf(tr[4].lon) - moonR + 12) % 12) + 1;
  return (
    <View>
      <Card><T b>{A.sadeSati(cur.lons[1].lon, tr[6].lon)}</T><Sub>குரு சந்திரனுக்கு {gb}-ஆம் இடத்தில் ({[2, 5, 7, 9, 11].includes(gb) ? 'குரு பலம் உண்டு' : 'குரு பலம் குறைவு'})</Sub></Card>
      <Row head cols={[['கிரகம்', 1.2], ['ராசி', 1.2], ['பாகை', 1.2], ['சந்திர ராசியிலிருந்து', 1.1]]} />
      {tr.map((g, i) => <Row key={i} cols={[[D.GRAHA[i] + (g.retro && i < 7 ? ' (வ)' : ''), 1.2], [D.RASI[A.rasiOf(g.lon)], 1.2], [A.dms(g.lon % 30), 1.2], [`${((A.rasiOf(g.lon) - moonR + 12) % 12) + 1}-ஆம் இடம்`, 1.1]]} />)}
    </View>
  );
}
export function Palan({ cur, city }) {
  if (!cur) return needChart(cur);
  const p = A.dailyPalan(cur.lons[1].lon, A.nakInfo(cur.lons[1].lon).n, jdNow(city[3]));
  return (
    <View>
      <Card><H style={{ marginVertical: 2 }}>இன்றைய பலன்</H><Sub>உங்கள் ஜென்ம ராசி: {D.RASI[A.rasiOf(cur.lons[1].lon)]} · நட்சத்திரம்: {D.NAK[A.nakInfo(cur.lons[1].lon).n]}</Sub></Card>
      <Card><T b>சந்திர பலம் (சந்திராஷ்டமம் / சந்திர கோச்சாரம்)</T><T>இன்று சந்திரன் {D.RASI[p.todayRasi]} - உங்கள் ராசிக்கு {p.house}-ஆம் இடம்</T><Pill ok={p.goodMoon} label={p.goodMoon ? 'சாதகம்' : 'சுமார் / கவனம்'} /><T style={{ marginTop: 4 }}>{p.text}</T></Card>
      <Card><T b>தாரா பலம்</T><T>இன்றைய நட்சத்திரம்: {D.NAK[p.todayNak]} → {p.taraName} தாரை</T><Pill ok={p.goodTara} label={p.goodTara ? 'நல்லது' : 'தவிர்க்கவும்'} /></Card>
      <Sub>இது பாரம்பரிய சந்திர/தாரா பலன் கணிதம் மட்டுமே; முழு பலன் தசா-புக்தி, கோச்சாரத்தையும் பொறுத்தது.</Sub>
    </View>
  );
}
export function Special({ city }) {
  const n = nowParts(), list = A.specialDays(n[0], n[1], n[2], 90, city[1], city[2], city[3]);
  return <View><Sub>அடுத்த 90 நாட்கள் ({city[0]})</Sub>{list.map((x, i) => <Row key={i} cols={[[dstr(x.date), 1.1], [D.WEEKDAY[x.wd].slice(0, 3), 0.7], [x.ev.join(' · '), 2.2, { fontWeight: '700' }]]} />)}</View>;
}
export function Subha({ city }) {
  const n = nowParts(), list = A.subhaDays(n[0], n[1], n[2], 60, city[1], city[2], city[3]);
  return <View><Sub>பொது சுப காரியங்களுக்கு ஏற்ற நாட்கள் (அடுத்த 60 நாட்கள்): திதி, நட்சத்திரம், கிழமை, யோகம் அடிப்படையில். குறிப்பிட்ட முகூர்த்தத்திற்கு உங்கள் ஜோதிடரிடம் உறுதி செய்யவும்.</Sub>
    {list.map((x, i) => <Row key={i} cols={[[dstr(x.date), 1.1], [D.WEEKDAY[x.wd], 0.9], [D.NAK[x.nak], 1.2], [A.tithiName(x.tithi), 1]]} />)}</View>;
}
export function Peyarchi() {
  const [idx, setIdx] = useState(4);
  const jd = jdNow(5.5), ev = A.scanIngress(jd, 1100, idx, idx === 7 ? 3 : idx === 6 ? 3 : 2);
  const names = { 4: 'குரு பெயர்ச்சி', 6: 'சனி பெயர்ச்சி', 7: 'ராகு-கேது பெயர்ச்சி' };
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>{[4, 6, 7].map((i) => <Chip key={i} label={names[i]} on={idx === i} onPress={() => setIdx(i)} />)}</View>
      <Sub>வாக்கிய முறைப்படி கணித்த தோராய தேதிகள் (±சில நாள்). அடுத்த 3 ஆண்டுகள்.</Sub>
      {ev.length === 0 && <Card><T>இந்த காலத்தில் ராசி மாற்றம் இல்லை.</T></Card>}
      {ev.map((e, i) => { const p = E.jdToLocalParts(e.jd, 5.5); const tgt = idx === 7 ? `ராகு → ${D.RASI[e.to]}, கேது → ${D.RASI[(e.to + 6) % 12]}` : `${D.RASI[e.from]} → ${D.RASI[e.to]}`; return <Card key={i}><T b>{tgt}</T><Sub>{String(p.d).padStart(2, '0')}-{String(p.m).padStart(2, '0')}-{p.y}</Sub></Card>; })}
    </View>
  );
}
export function NameLetters({ cur }) {
  const [sel, setSel] = useState(cur ? A.nakInfo(cur.lons[1].lon).n : 0);
  return (
    <View>
      <Select label="நட்சத்திரம்" value={D.NAK[sel]} items={D.NAK} onChange={setSel} />
      <Card><H style={{ marginVertical: 2 }}>{D.NAK[sel]}</H>
        {D.NAME_LETTERS[sel].split(' ').map((l, i) => <T key={i} b>பாதம் {i + 1}: {l}</T>)}
        <Sub>குழந்தையின் நட்சத்திர பாதத்தின் எழுத்தில் பெயர் தொடங்குவது மரபு.</Sub></Card>
    </View>
  );
}
export function Remedies({ cur }) {
  if (!cur) return needChart(cur);
  const lagR = A.rasiOf(cur.lons[10].lon), moonR = A.rasiOf(cur.lons[1].lon), nk = A.nakInfo(cur.lons[1].lon).n;
  const items = [['லக்னாதிபதி', D.RASI_LORD[lagR]], ['ராசி அதிபதி', D.RASI_LORD[moonR]], ['நட்சத்திர அதிபதி', D.DASHA_LORD_G[nk % 9]]];
  const dasha = A.dashaCalc(cur.lons[1].lon, new Date(cur.y, cur.m - 1, cur.d, cur.hh, cur.mm)), now = new Date();
  const run = dasha.list.find((d) => d.start <= now && now < d.end);
  if (run) items.push(['நடப்பு தசா நாதன்', D.DASHA_LORD_G[run.k]]);
  return (
    <View>
      {items.map(([t, g], i) => { const x = D.GEM[g > 6 ? g : g]; return (
        <Card key={i}><T b>{t}: {D.GRAHA[g]}</T><Sub>ரத்தினம்: {x[0]}</Sub><Sub>நாள்: {x[1]} · நிறம்: {x[2]} · எண்: {x[3]} · திசை: {x[4]}</Sub><Sub>உலோகம்: {x[5]} · வழிபாட்டு தலம்: {x[6]}</Sub></Card>); })}
      <Sub>ரத்தினம் அணியும் முன் அனுபவமுள்ள ஜோதிடரிடம் ஆலோசிக்கவும். தல வழிபாடு, தானம், விரதம் எளிய பரிகாரங்கள்.</Sub>
      <H>நவகிரக தலங்கள்</H>{D.TEMPLES.map((t, i) => <Row key={i} cols={[[t, 1]]} />)}
    </View>
  );
}
export function Numerology({ cur }) {
  const [name, setName] = useState(cur ? cur.name : ''), [dd, setDd] = useState(cur ? String(cur.d) : ''), [mm, setMm] = useState(cur ? String(cur.m) : ''), [yy, setYy] = useState(cur ? String(cur.y) : '');
  const ok = +dd > 0 && +mm > 0 && +yy > 0, r = ok ? A.numerology(+dd, +mm, +yy, name) : null;
  const pl = ['', 'சூரியன்', 'சந்திரன்', 'குரு', 'ராகு', 'புதன்', 'சுக்கிரன்', 'கேது', 'சனி', 'செவ்வாய்'];
  return (
    <View>
      <Field label="பெயர் (ஆங்கிலத்தில் - பெயர் எண்ணுக்கு)" value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, marginRight: 6 }}><Field label="தேதி" value={dd} onChangeText={setDd} keyboardType="numeric" /></View>
        <View style={{ flex: 1, marginRight: 6 }}><Field label="மாதம்" value={mm} onChangeText={setMm} keyboardType="numeric" /></View>
        <View style={{ flex: 1.4 }}><Field label="வருடம்" value={yy} onChangeText={setYy} keyboardType="numeric" /></View>
      </View>
      {r && (<View>
        <Card><T b>பிறவி எண் (Birth): {r.birth} - {pl[r.birth]}</T><T>{D.NUM_TRAIT[r.birth]}</T></Card>
        <Card><T b>விதி எண் (Destiny): {r.destiny} - {pl[r.destiny]}</T><T>{D.NUM_TRAIT[r.destiny]}</T></Card>
        {!!name && r.nameNo > 0 && <Card><T b>பெயர் எண் (Chaldean): {r.nameNo} - {pl[r.nameNo]}</T><T>{D.NUM_TRAIT[r.nameNo]}</T></Card>}
      </View>)}
    </View>
  );
}
export function Learn() {
  const [sec, setSec] = useState('ராசிகள்');
  const secs = ['ராசிகள்', 'நட்சத்திரங்கள்', 'கிரகங்கள்', 'பாவங்கள்', 'தமிழ் வருடங்கள்'];
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{secs.map((x) => <Chip key={x} label={x} on={sec === x} onPress={() => setSec(x)} />)}</ScrollView>
      {sec === 'ராசிகள்' && D.RASI.map((r, i) => <Row key={i} cols={[[`${i + 1}. ${r}`, 1.2], [D.RASI_INFO[i], 2]]} />)}
      {sec === 'நட்சத்திரங்கள்' && D.NAK.map((n, i) => <Row key={i} cols={[[`${i + 1}. ${n}`, 1.4], [D.DASHA_LORD[i % 9], 0.9], [D.GANA_NAME[D.GANA[i]], 0.9], [D.YONI_NAME[D.YONI[i]], 0.9]]} />)}
      {sec === 'கிரகங்கள்' && D.GRAHA.slice(0, 9).map((g, i) => <Card key={i}><T b>{g}</T>{D.GEM[i] && <Sub>கிழமை: {D.GEM[i][1]} · நிறம்: {D.GEM[i][2]} · ரத்தினம்: {D.GEM[i][0]}</Sub>}{i < 7 && <Sub>உச்சம்: {D.RASI[D.EXALT[i]]} · நீசம்: {D.RASI[(D.EXALT[i] + 6) % 12]} · ஆட்சி: {D.OWN[i].map((r) => D.RASI[r]).join(', ')}</Sub>}</Card>)}
      {sec === 'பாவங்கள்' && D.BHAVA.map((b, i) => <Row key={i} cols={[[`${i + 1}. ${b}`, 1]]} />)}
      {sec === 'தமிழ் வருடங்கள்' && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{D.TAMIL_YEAR.map((y, i) => <View key={i} style={{ width: '50%' }}><T>{i + 1}. {y}</T></View>)}</View>}
    </View>
  );
}
export function Saved({ store, onOpen, onDelete }) {
  if (!store.profiles.length) return <Card><T>சேமித்த ஜாதகங்கள் இல்லை. ஜாதகம் கணித்து "சேமி" அழுத்தவும்.</T></Card>;
  return <View>{store.profiles.map((p) => (
    <Card key={p.id} onPress={() => onOpen(p)}>
      <T b>{p.name || 'பெயர் இல்லை'}</T><Sub>{p.d}-{p.m}-{p.y} · {String(p.hh).padStart(2, '0')}:{String(p.mm).padStart(2, '0')} · {p.city[0]}</Sub>
      <Btn ghost label="நீக்கு" onPress={() => onDelete(p.id)} />
    </Card>))}</View>;
}
export function About({ cityItems, city, setCity }) {
  return (
    <View>
      <Select label="இயல்பு ஊர் (பஞ்சாங்கம்)" value={city[0]} items={cityItems} onChange={setCity} />
      <Card><H style={{ marginVertical: 2 }}>வள்ளுவன் ஜாதகம்</H>
        <T>முழுவதும் இணையம் இல்லாமல் (offline) வேலை செய்யும் வாக்கிய ஜாதக செயலி.</T>
        <Sub>கணித முறை: சூர்ய சித்தாந்த அமைப்பு (மத்திமம் + மந்த + சீக்ர சமன்பாடு), வாக்கிய பஞ்சாங்க அச்சுப்பிரதிகளுடன் அளவீடு செய்யப்பட்டது.</Sub>
        <Sub>சோதனை (9 ஜாதகங்கள்): சூரியன்/சந்திரன்/ராகு ≈0.05°, புதன்/குரு ≈0.25°, சுக்கிரன்/சனி ≈0.4°, செவ்வாய் ≈1.3°, லக்னம் ≈0.5° வரை வேறுபாடு. ராசி/நட்சத்திர எல்லையில் இருந்தால் "திருத்து" பகுதியில் உங்கள் வாக்கிய பஞ்சாங்க பாகையை உள்ளிடவும்.</Sub>
        <Sub>ஜோதிடம் ஒரு வழிகாட்டி மட்டுமே; முக்கிய முடிவுகளுக்கு அனுபவமிக்க ஜோதிடரை அணுகவும்.</Sub>
      </Card>
    </View>
  );
}
