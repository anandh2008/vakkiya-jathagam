import * as FS from 'expo-file-system';
const FILE = (FS.documentDirectory || '') + 'valluvan_horoscope.json';
export async function loadStore() {
  try { return { profiles: [], settings: { city: 0 }, ...JSON.parse(await FS.readAsStringAsync(FILE)) }; }
  catch (e) { return { profiles: [], settings: { city: 0 } }; }
}
export async function saveStore(o) { try { await FS.writeAsStringAsync(FILE, JSON.stringify(o)); } catch (e) {} }
