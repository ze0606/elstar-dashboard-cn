// Offline check of the Chinese build: reads TEXT/LABEL and the helpers out of the built file and
// renders what the dashboard shows, against a fake Home Assistant. No browser, no network.
//
//   node check-zh.mjs [path-to-built-js]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || join(ROOT, 'build/elstar-dashboard.js');
const src = readFileSync(file, 'utf8');

const between = (startMarker, endMarker) => {
  const i = src.indexOf(startMarker);
  const j = src.indexOf(endMarker, i);
  if (i < 0 || j < 0) throw new Error(`marker not found: ${startMarker}`);
  return src.slice(i + startMarker.length, j).replace(/\s*;\s*$/, '');
};
const TEXT = new Function(`return (${between('const TEXT = ', '\n  // ---------------------------------------------------------------- colours')})`)();
const LABEL = new Function(`return (${between('const LABEL = ', '\n  class Editor extends HTMLElement')})`)();
// button-card passes COLORS in front of the helpers, exactly as the template does.
const COLOR = new Function(`return (${between('const COLOR = ', '\n  const v = ')})`)();
const helpers = new Function('COLORS', `return (${between('const HELPERS = ', '\n  // Turns a function into a button-card JS template')})`)(COLOR);

// The strategy sets these before the cards render; the helpers must prefer them over hass.locale.
globalThis.window = { __elstar_loc: 'zh-CN', __elstar_tf: '24' };

const now = new Date(2026, 11, 26, 9, 40, 0);
const states = {
  'weather.home': { state: 'sunny', attributes: { temperature: 6.4, apparent_temperature: 4.1, friendly_name: '家' } },
  'sun.sun': { state: 'above_horizon', attributes: { next_setting: new Date(2026, 11, 26, 17, 2).toISOString(), next_rising: new Date(2026, 11, 27, 6, 58).toISOString(), elevation: 20 } },
  'sensor.living_temperature': { state: '15.6', attributes: { friendly_name: '客厅 温度', unit_of_measurement: '°C', device_class: 'temperature' } },
  'sensor.electricity_price': { state: '0.6', attributes: { friendly_name: '电价', unit_of_measurement: 'CNY/kWh' } },
  'sensor.power_realtime': { state: '109', attributes: { friendly_name: '实时功率', unit_of_measurement: 'W', device_class: 'power' } },
  'light.living': { state: 'on', attributes: { friendly_name: '客厅 吸顶灯' } },
  'binary_sensor.door': { state: 'on', attributes: { friendly_name: '入户门', device_class: 'door' } },
  'binary_sensor.smoke': { state: 'off', attributes: { friendly_name: '烟雾探测器', device_class: 'smoke' } },
  'binary_sensor.smoke2': { state: 'unavailable', attributes: { friendly_name: '厨房 烟雾', device_class: 'smoke' } },
  'sensor.battery': { state: '12', attributes: { friendly_name: '门磁 电池', device_class: 'battery', unit_of_measurement: '%' } },
  'climate.living': { state: 'heat', attributes: { friendly_name: '客厅 空调', current_temperature: 15.6, temperature: 27, hvac_action: 'heating' } },
  'person.me': { state: 'home', attributes: { friendly_name: '家人' } },
  'update.core': { state: 'on', attributes: { friendly_name: 'Home Assistant Core' } },
  'sensor.backup': { state: new Date(2026, 11, 25, 3, 0).toISOString(), attributes: { friendly_name: '上次自动备份' } },
};
// English on purpose: the build must not follow the Home Assistant interface language.
const hass = { states, locale: { language: 'en', time_format: '12' }, language: 'en' };
const h = helpers(states, hass);
const t = TEXT.zh;

// Cards return HTML around the text; show the text only.
const plain = (x) => String(x).replace(/<[^>]*>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();

const lines = [];
const show = (label, value) => lines.push([label, plain(value)]);

show('greeting', `${t.hello[Math.floor(now.getHours() / 6)]} · ${h.today()}`);
show('clock (24h)', h.hm(now));
show('sky card head', `${t.sky.sunny}${t.glue}${t.part[Math.floor(now.getHours() / 6)]}`);
show('weather line', `${t.outside_t.replace('{x}', h.deg(6.4))}${t.comma}${t.feels} ${h.deg(4.1)} · ${t.sunset} ${h.hm(new Date(2026, 11, 26, 17, 2))}`);
show('greeting outside', `${t.outside_t.replace('{x}', h.deg(6.4))}`);
show('figure power', `${h.watt(109).join(' ')} · ${t.power}`);
show('figure price', `${h.num(0.6, 2)} ${states['sensor.electricity_price'].attributes.unit_of_measurement}`);
show('figure temperature', `${h.deg(15.6)} · ${t.inside}`);
show('figure lights', `1 · ${t.lights_on}`);
show('figure openings', t.open_label);
show('status all good', `${t.ok} / ${t.ok_sub}`);
show('status open', `${states['binary_sensor.door'].attributes.friendly_name} ${t.open_one}`);
show('status offline', `${t.offline}: ${states['binary_sensor.smoke2'].attributes.friendly_name}`);
show('status maintenance', `${t.maintenance} · 门磁 12% · +1 ${t.more_n}`);
show('heating active', `${t.climate} · 客厅 ${t.heating}`);
show('heating idle', `${t.climate} · ${t.idle}`);
show('heating target', `${h.deg(15.6)} / ${t.off}`);
show('chip solar', `${t.solar} · ${h.watt(420).join(' ')}`);
show('chip armed', `${t.armed} · ${t.unlocked} · ${t.playing}`);
show('room tile', `${h.deg(15.6)} · ${t.light_on}`);
show('room popup', `1 ${t.lamp_on}`);
show('all lights off row', `2 ${t.lit}`);
show('safety row quiet', t.ok_state);
show('safety row alarm', t.detected);
show('openings row', t.open.toLowerCase());
show('updates row', `2 ${t.updates_n}`);
show('backup row', `${t.backup} · ${h.ago(new Date(2026, 11, 25, 3, 0))}`);
show('agenda today', `${t.today} · ${h.day(now)}`);
show('agenda until', t.until.replace('{x}', h.day(new Date(2026, 11, 30), { month: 'short', day: 'numeric' })));
show('agenda till', t.till.replace('{x}', h.hm(new Date(2026, 11, 26, 11, 30))));
show('agenda more', `+2 ${t.more_n}`);
show('sidebar views', [t.overview, t.energy, t.climate, t.calendar, t.more].join(' / '));
show('energy rows', `${t.price_now} · ${t.grid} ${t.from_grid} · ${t.solar} ${t.no_sun}`);
show('chart names', `${t.last24} · ${t.room} · ${t.target} · ${t.heats}`);
show('lock', `${t.lock.is.locked} / ${t.lock.is.unlocked} / ${t.lock.rest}`);
show('restart hold', `${t.restart} · ${t.hold.rest} · ${t.hold.busy}`);
show('kiosk', `${t.kiosk} · ${t.kiosk_on}`);
show('settings form', LABEL.zh.power_entity);
show('missing cards', `${t.missing} / ${t.missing_text}`);

const width = Math.max(...lines.map(([l]) => l.length));
console.log(lines.map(([l, v]) => `${l.padEnd(width + 2)}${v}`).join('\n'));

// ---------------------------------------------------------------- assertions
const problems = [];
const text = lines.map(([, v]) => v).join('\n');
const all = (obj, p = '') => Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? all(v, `${p}${k}.`) : [`${p}${k}:${v}`]));
for (const entry of all(t)) {
  const [, v] = entry.split(/:(.+)/);
  if (!String(v).trim() && !entry.startsWith('glue:')) problems.push(`empty zh value: ${entry}`);
}
for (const bad of ['undefined', 'NaN', '[object', 'Good morning', 'Overview', 'Rooms', 'Lights on', 'All good', 'AM', 'PM']) {
  if (text.includes(bad)) problems.push(`leftover in rendered text: ${bad}`);
}
if (lines.find(([l]) => l === 'clock (24h)')[1] !== '9:40') problems.push('clock is not 24h 9:40');
if (!lines.find(([l]) => l === 'agenda until')[1].includes('12月30日')) problems.push('agenda date is not 12月30日');
if (!lines.find(([l]) => l === 'backup row')[1].includes('前')) problems.push('relative time is not Chinese');
if (!lines.find(([l]) => l === 'sky card head')[1].includes('晴朗的早晨')) problems.push('sky + part of day not glued in Chinese order');
if (!lines.find(([l]) => l === 'agenda today')[1].includes('周六')) problems.push('weekday is not Chinese');
if (!lines.find(([l]) => l === 'weather line')[1].startsWith('室外 6.4°')) problems.push('weather line does not use the Chinese word order (室外 6.4°)');
if (lines.find(([l]) => l === 'greeting outside')[1] !== '室外 6.4°') problems.push('greeting outside is not 室外 6.4°');
if (TEXT.en.home !== 'Home' || TEXT.en.overview !== 'Overview') problems.push('English table was altered');
if (Object.keys(TEXT.zh).length < Object.keys(TEXT.en).length) problems.push('zh table is smaller than en');

if (problems.length) { console.error(`\nFAILED (${problems.length}):\n${problems.join('\n')}`); process.exit(1); }
console.log(`\nok: ${Object.keys(TEXT.zh).length} zh keys, ${Object.keys(LABEL.zh).length} zh labels, ${lines.length} rendered lines, no leftovers`);
