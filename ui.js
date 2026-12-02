import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Dimensions, Modal, FlatList } from 'react-native';
import { RASI } from './data.js';

export const C = { acc: '#D35400', accDark: '#8E3A00', bg: '#FFF8EE', card: '#FFFFFF', line: '#F0D9C0', ink: '#2B1B0E', sub: '#7A6a5a', good: '#2E7D32', bad: '#C62828', soft: '#FFF0DC' };

export const Card = ({ children, style, onPress }) => {
  const Comp = onPress ? TouchableOpacity : View;
  return <Comp onPress={onPress} style={[s.card, style]}>{children}</Comp>;
};
export const H = ({ children, style }) => <Text style={[s.h, style]}>{children}</Text>;
export const T = ({ children, style, b }) => <Text style={[s.t, b && { fontWeight: '700' }, style]}>{children}</Text>;
export const Sub = ({ children, style }) => <Text style={[s.sub, style]}>{children}</Text>;
export const Btn = ({ label, onPress, ghost, style }) => (
  <TouchableOpacity onPress={onPress} style={[s.btn, ghost && s.btnGhost, style]}>
    <Text style={[s.btnT, ghost && { color: C.acc }]}>{label}</Text>
  </TouchableOpacity>
);
export const Chip = ({ label, on, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.chip, on && { backgroundColor: C.acc, borderColor: C.acc }]}>
    <Text style={[s.chipT, on && { color: '#fff' }]}>{label}</Text>
  </TouchableOpacity>
);
export const Field = ({ label, value, onChangeText, placeholder, keyboardType, multiline }) => (
  <View style={{ marginVertical: 5 }}>
    {!!label && <Sub>{label}</Sub>}
    <TextInput style={s.input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#b9a58f" keyboardType={keyboardType} multiline={multiline} />
  </View>
);
export const Row = ({ cols, head, style }) => (
  <View style={[s.row, head && { backgroundColor: C.soft }, style]}>
    {cols.map((c, i) => <Text key={i} style={[s.rc, { flex: c[1] || 1 }, head && { fontWeight: '700', color: C.accDark }, c[2]]}>{c[0]}</Text>)}
  </View>
);
export const Pill = ({ ok, label }) => (
  <View style={[s.pill, { backgroundColor: ok ? '#E3F4E4' : '#FBE4E4' }]}><Text style={{ color: ok ? C.good : C.bad, fontWeight: '700', fontSize: 12 }}>{label}</Text></View>
);

export function Picker({ title, items, onPick, onClose, visible }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 40 }}>
        <View style={s.mHead}><H style={{ flex: 1, marginVertical: 0 }}>{title}</H><Btn label="மூடு" ghost onPress={onClose} /></View>
        <FlatList data={items} keyExtractor={(_, i) => String(i)} renderItem={({ item, index }) => (
          <TouchableOpacity style={s.pickRow} onPress={() => { onPick(index); onClose(); }}><T>{item}</T></TouchableOpacity>
        )} />
      </View>
    </Modal>
  );
}
export function Select({ label, value, items, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginVertical: 5 }}>
      {!!label && <Sub>{label}</Sub>}
      <TouchableOpacity style={s.input} onPress={() => setOpen(true)}><T>{value || 'தேர்வு செய்'} ▾</T></TouchableOpacity>
      <Picker title={label || 'தேர்வு'} items={items} visible={open} onClose={() => setOpen(false)} onPick={onChange} />
    </View>
  );
}

const POS = { 11: [0, 0], 0: [0, 1], 1: [0, 2], 2: [0, 3], 10: [1, 0], 3: [1, 3], 9: [2, 0], 4: [2, 3], 8: [3, 0], 7: [3, 1], 6: [3, 2], 5: [3, 3] };
export function Chart({ title, cells, center, lagnaRasi, extra }) {
  const S = Math.min(Dimensions.get('window').width - 32, 400), c = S / 4;
  return (
    <View style={{ alignItems: 'center', marginVertical: 8 }}>
      <H>{title}</H>
      <View style={{ width: S, height: S, borderWidth: 2, borderColor: C.acc, backgroundColor: '#fff' }}>
        {Object.keys(POS).map((r) => {
          const [row, col] = POS[r];
          return (
            <View key={r} style={{ position: 'absolute', left: col * c, top: row * c, width: c, height: c, borderWidth: 0.6, borderColor: C.acc, padding: 3, backgroundColor: +r === lagnaRasi ? '#FFE9CC' : '#fff' }}>
              <Text style={s.tiny}>{RASI[r].slice(0, 3)}{+r === lagnaRasi ? ' ▸' : ''}</Text>
              <Text style={s.cell}>{cells[r].join(' ')}</Text>
              {extra ? <Text style={s.bindu}>{extra[r]}</Text> : null}
            </View>
          );
        })}
        <View style={{ position: 'absolute', left: c, top: c, width: 2 * c, height: 2 * c, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={s.center}>{center}</Text>
        </View>
      </View>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginVertical: 5, borderWidth: 1, borderColor: C.line },
  h: { fontSize: 18, fontWeight: '800', color: C.accDark, marginVertical: 8 },
  t: { fontSize: 15, color: C.ink, marginVertical: 1, lineHeight: 21 },
  sub: { fontSize: 12.5, color: C.sub, marginVertical: 2 },
  btn: { backgroundColor: C.acc, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', marginVertical: 6 },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.acc },
  btnT: { color: '#fff', fontSize: 15, fontWeight: '700' },
  chip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', marginRight: 8, marginVertical: 3 },
  chipT: { color: C.accDark, fontSize: 13.5, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.ink },
  row: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: 0.5, borderColor: C.line },
  rc: { fontSize: 12.5, color: C.ink },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, alignSelf: 'flex-start' },
  mHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 },
  pickRow: { paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 0.5, borderColor: C.line },
  tiny: { fontSize: 8.5, color: '#b48a60' },
  cell: { fontSize: 12.5, fontWeight: '800', color: C.ink },
  bindu: { position: 'absolute', right: 4, bottom: 2, fontSize: 13, fontWeight: '800', color: C.acc },
  center: { fontSize: 13, color: C.acc, textAlign: 'center', fontWeight: '800' },
});
