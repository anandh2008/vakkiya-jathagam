import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StatusBar, Platform, StyleSheet } from 'react-native';
import * as A from './astro.js';
import * as D from './data.js';
import * as E from './engine.js';
import { loadStore, saveStore } from './store.js';
import { C, Card, H, T, Sub, Btn, Chip, Field, Select } from './ui.js';
import * as S from './screens.js';

const CITY_ITEMS = D.CITIES.map((c) => c[0]);
const MORE = [
  ['இன்றைய பலன்', '🌞', 'palan'], ['கோச்சாரம்', '🪐', 'transit'], ['விரத / சிறப்பு நாட்கள்', '🪔', 'special'], ['சுப நாட்கள்', '📅', 'subha'],
  ['கிரகப் பெயர்ச்சி', '🔄', 'peyarchi'], ['பெயர் எழுத்துக்கள்', '🔤', 'letters'], ['ரத்தினம் & பரிகாரம்', '💎', 'remedy'], ['எண் கணிதம்', '🔢', 'numero'],
  ['ஜோதிடம் கற்க', '📚', 'learn'], ['சேமித்த ஜாதகங்கள்', '💾', 'saved'], ['அமைப்பு / பற்றி', 'ℹ️', 'about'],
];

function parseDate(s) {
  const n = String(s).trim().split(/[-/.\s]+/).map(Number);
  if (n.length !== 3 || n.some(isNaN)) return null;
  let [a, b, c] = n; if (a > 31) return { y: a, m: b, d: c }; return { y: c, m: b, d: a };
}
function parseTime(s) {
  const m = String(s).trim().toUpperCase().match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/);
  if (!m) return null;
  let h = +m[1]; const mi = +m[2];
  if (m[3] === 'PM' && h < 12) h += 12; if (m[3] === 'AM' && h === 12) h = 0;
  return h < 24 && mi < 60 ? { hh: h, mm: mi } : null;
}

export default function App() {
  const [store, setStore] = useState({ profiles: [], settings: { city: 0 } });
  const [tab, setTab] = useState('jathagam');
  const [more, setMore] = useState(null);
  const [cur, setCur] = useState(null);
  const [form, setForm] = useState({ name: '', gender: 'ஆண்', date: '', time: '', city: 0 });
  const [err, setErr] = useState('');

  useEffect(() => { loadStore().then((s) => { setStore(s); setForm((f) => ({ ...f, city: s.settings.city || 0 })); }); }, []);
  const persist = (s) => { setStore(s); saveStore(s); };
  const city = D.CITIES[store.settings.city || 0];
  const setCity = (i) => persist({ ...store, settings: { ...store.settings, city: i } });

  const calc = () => {
    const d = parseDate(form.date), t = parseTime(form.time);
    if (!d || d.m < 1 || d.m > 12 || d.d < 1 || d.d > 31 || d.y < 1800 || d.y > 2100) return setErr('தேதி: DD-MM-YYYY (எ.கா. 01-10-2023)');
    if (!t) return setErr('நேரம்: HH:MM (எ.கா. 16:13 அல்லது 4:13 PM)');
    setErr('');
    const c = D.CITIES[form.city];
    const ch = A.buildChart({ ...d, ...t, lat: c[1], lon: c[2], tz: c[3] });
    setCur({ id: String(Date.now()), name: form.name.trim(), gender: form.gender, ...d, ...t, city: c, jd: ch.jd, lons: ch.lons, manual: false });
  };
  const openProfile = (p) => {
    const ch = A.buildChart({ y: p.y, m: p.m, d: p.d, hh: p.hh, mm: p.mm, lat: p.city[1], lon: p.city[2], tz: p.city[3] });
    setCur({ ...p, jd: ch.jd, lons: p.manual ? p.lons : ch.lons });
    setMore(null); setTab('jathagam');
  };
  const saveCur = () => {
    if (!cur) return;
    const rec = { id: cur.id, name: cur.name, gender: cur.gender, y: cur.y, m: cur.m, d: cur.d, hh: cur.hh, mm: cur.mm, city: cur.city, manual: cur.manual, lons: cur.manual ? cur.lons : undefined };
    persist({ ...store, profiles: [rec, ...store.profiles.filter((p) => p.id !== rec.id)] });
  };
  const delProfile = (id) => persist({ ...store, profiles: store.profiles.filter((p) => p.id !== id) });

  const Tab = ({ id, icon, label }) => (
    <TouchableOpacity style={st.tab} onPress={() => { setTab(id); if (id !== 'more') setMore(null); }}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={[st.tabT, tab === id && { color: C.acc, fontWeight: '800' }]}>{label}</Text>
    </TouchableOpacity>
  );

  const moreView = () => {
    const common = { cur, city };
    switch (more) {
      case 'palan': return <S.Palan {...common} />;
      case 'transit': return <S.Transit {...common} />;
      case 'special': return <S.Special city={city} />;
      case 'subha': return <S.Subha city={city} />;
      case 'peyarchi': return <S.Peyarchi />;
      case 'letters': return <S.NameLetters cur={cur} />;
      case 'remedy': return <S.Remedies cur={cur} />;
      case 'numero': return <S.Numerology cur={cur} />;
      case 'learn': return <S.Learn />;
      case 'saved': return <S.Saved store={store} onOpen={openProfile} onDelete={delProfile} />;
      case 'about': return <S.About cityItems={CITY_ITEMS} city={city} setCity={setCity} />;
      default: return null;
    }
  };

  return (
    <SafeAreaView style={st.root}>
      <StatusBar backgroundColor={C.acc} barStyle="light-content" />
      <View style={st.header}>
        <Text style={st.title}>வள்ளுவன் ஜாதகம்</Text><Text style={st.titleSub}>Valluvan Horoscope · வாக்கிய முறை</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {tab === 'jathagam' && (cur ? (
          <S.HoroscopeResult key={cur.id + (cur.manual ? 'm' : '')} cur={cur} onSave={saveCur} onNew={() => setCur(null)} onApplyManual={(lons) => setCur({ ...cur, lons, manual: true })} />
        ) : (
          <View>
            <Card style={{ backgroundColor: C.soft }}><H style={{ marginVertical: 2 }}>புதிய ஜாதகம்</H><Sub>பிறந்த விவரங்களை உள்ளிடவும். இணையம் தேவையில்லை.</Sub></Card>
            <Field label="பெயர்" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <View style={{ flexDirection: 'row', marginVertical: 4 }}>{['ஆண்', 'பெண்'].map((g) => <Chip key={g} label={g} on={form.gender === g} onPress={() => setForm({ ...form, gender: g })} />)}</View>
            <Field label="பிறந்த தேதி (DD-MM-YYYY)" value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} placeholder="01-10-2023" keyboardType="numbers-and-punctuation" />
            <Field label="பிறந்த நேரம் (HH:MM, 24 மணி அல்லது AM/PM)" value={form.time} onChangeText={(v) => setForm({ ...form, time: v })} placeholder="16:13" keyboardType="numbers-and-punctuation" />
            <Select label="பிறந்த ஊர்" value={D.CITIES[form.city][0]} items={CITY_ITEMS} onChange={(i) => setForm({ ...form, city: i })} />
            {!!err && <Text style={{ color: C.bad, marginVertical: 4 }}>{err}</Text>}
            <Btn label="ஜாதகம் கணி" onPress={calc} />
            {store.profiles.length > 0 && <View><H>சேமித்தவை</H>{store.profiles.slice(0, 5).map((p) => (
              <Card key={p.id} onPress={() => openProfile(p)}><T b>{p.name || 'பெயர் இல்லை'}</T><Sub>{p.d}-{p.m}-{p.y} · {p.city[0]}</Sub></Card>))}</View>}
          </View>
        ))}

        {tab === 'panchang' && <S.PanchangScreen city={city} cityItems={CITY_ITEMS} setCity={setCity} />}
        {tab === 'porutham' && <S.PoruthamScreen cur={cur} />}
        {tab === 'more' && (more ? (
          <View>
            <Btn ghost label="◀ பின்" onPress={() => setMore(null)} style={{ alignSelf: 'flex-start' }} />
            <H>{MORE.find((m) => m[2] === more)[0]}</H>
            {moreView()}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {MORE.map(([label, icon, key]) => (
              <TouchableOpacity key={key} style={st.tile} onPress={() => setMore(key)}>
                <Text style={{ fontSize: 30 }}>{icon}</Text><Text style={st.tileT}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={st.tabs}>
        <Tab id="jathagam" icon="🔯" label="ஜாதகம்" /><Tab id="panchang" icon="🗓️" label="பஞ்சாங்கம்" /><Tab id="porutham" icon="💑" label="பொருத்தம்" /><Tab id="more" icon="☰" label="மேலும்" />
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { backgroundColor: C.acc, paddingVertical: 10, alignItems: 'center' },
  title: { color: '#fff', fontSize: 21, fontWeight: '800' },
  titleSub: { color: '#FFE2C4', fontSize: 11.5 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 7 },
  tabT: { fontSize: 11.5, color: C.sub, marginTop: 1 },
  tile: { width: '48%', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingVertical: 18, paddingHorizontal: 8, alignItems: 'center', marginBottom: 10 },
  tileT: { fontSize: 14, fontWeight: '700', color: C.accDark, marginTop: 6, textAlign: 'center' },
});
