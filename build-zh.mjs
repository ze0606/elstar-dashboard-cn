// Builds the Chinese (zh) localised Elstar dashboard from the pristine upstream file.
// Usage: node build-zh.mjs
//   in : src/elstar-dashboard.upstream.js
//   out: build/elstar-dashboard.js  (deploy to /config/www/elstar/elstar-dashboard.js)
//
// Every change is an exact-match replacement that must occur exactly once, so an upstream
// update that touches one of these lines fails the build instead of silently drifting.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src/elstar-dashboard.upstream.js');
const OUT = join(ROOT, 'build/elstar-dashboard.js');

let src = readFileSync(SRC, 'utf8');
const edits = [];
const rep = (name, from, to) => {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`[${name}] anchor must occur exactly once, found ${n}: ${from.slice(0, 90)}`);
  src = src.replace(from, () => to);
  edits.push(name);
};

// ---------------------------------------------------------------- extra keys
// glue  : joins sky + part of the day ("Clear night" -> "晴朗的夜晚")
// comma : separator before "feels like"
// lit   : value of the "all lights off" row ("3 on" -> "3 盏亮着")
// open_label / ok_state : label of the openings figure and state of a quiet safety sensor
const EXTRA_EN = `glue: ' ', lit: 'on', open_label: 'Open', ok_state: 'OK', comma: ', ', short: '', outside_t: '{x} outside'`;
const EXTRA_NL = `glue: ' ', lit: 'aan', open_label: 'Open', ok_state: 'OK', comma: ', ', short: '', outside_t: '{x} buiten'`;

const ZH_TEXT = `    zh: {
      hello: ['夜深了', '早上好', '下午好', '晚上好'], part: ['的夜晚', '的早晨', '的下午', '的晚上'], feels: '体感', light_1: '盏灯亮着', light_n: '盏灯亮着', glue: '', comma: '，', short: 'md', outside_t: '室外 {x}',
      sky: { 'clear-night': '晴朗', cloudy: '多云', fog: '有雾', hail: '冰雹', lightning: '雷暴', 'lightning-rainy': '雷阵雨', partlycloudy: '局部多云', pouring: '大雨', rainy: '有雨', snowy: '有雪', 'snowy-rainy': '雨夹雪', sunny: '晴朗', windy: '有风', 'windy-variant': '有风' },
      home: '家', lights: '灯光', climate: '空调', energy: '能源', more: '更多', overview: '概览',
      outside: '室外', at_home: '在家', away: '外出', inside: '室内温度', lights_on: '亮着的灯', open: '打开', open_label: '开着的门窗', lit: '盏亮着',
      power: '功率', returning: '回送', unknown: '未知', rooms: '房间', light_on: '灯开着', light_off: '灯关着',
      ok: '一切正常', ok_sub: '没有需要关注的事项', offline: '离线', detectors: '个探测器', detected: '已触发', maintenance: '维护', ok_state: '正常',
      open_one: '开着', open_many: '扇门窗开着',
      status: '状态', safety: '安全', openings: '门窗', batteries: '低电量', none: '暂无',
      heating: '制热中', cooling: '制冷中', idle: '待机', off: '关闭', target: '目标', scenes: '场景', covers: '窗帘',
      devices: '设备', media: '媒体', views: '视图', people: '成员', settings: '设置',
      automations: '自动化', updates: '更新', updates_none: '全部已是最新', updates_n: '个更新可用',
      update_1: '个更新可用', about: '关于', now: '现在', sunrise: '日出', sunset: '日落', closed: '关闭',
      temperature: '温度', humidity: '湿度', on: '开启', room_temps: '各房间温度', other_rooms: '其他房间', turn_off_all: '关闭所有灯',
      turn_off_confirm: '要关闭家里所有的灯吗？',
      calendar: '日历', today: '今天', tomorrow: '明天', all_day: '全天', nothing_planned: '暂无安排', unreachable: '{x} 无法访问', unreachable_all: '无法访问', until: '至 {x}', till: '至 {x}', event: '日程', todo: '待办',
      all_lights: '所有灯', lamps_on: '盏灯亮着', lamp_on: '盏灯亮着', modes: '模式', upkeep: '维护与设置', last24: '近 24 小时', period: '周期',
      price_now: '当前电价', grid: '电网', solar: '光伏', no_sun: '无光照', battery: '电池', from_grid: '来自电网', to_grid: '回送电网', using: '当前用电', using_none: '没有设备在用电',
      charging: '充电中', discharging: '放电中', heats: '制热', room: '室温', playing: '播放中', cleaning: '清扫中', unlocked: '未上锁', armed: '已布防', timer: '计时器', backup: '备份', no_backup: '未找到自动备份', more_n: '条',
      kiosk: 'Kiosk 模式', kiosk_on: '菜单和侧边栏已隐藏', kiosk_off: '显示完整菜单', kiosk_need: '需要从 Marketplace 安装 Kiosk Mode',
      edit: '仪表盘设置', edit_sub: '房间、传感器与动画',
      restart: '重启 Home Assistant', restart_ask: '要重启 Home Assistant 吗？仪表盘和自动化会中断约一分钟。', restart_rest: '会先询问确认',
      hold: { rest: '长按重启', hold: '继续按住…', off: '已松开，未执行', busy: '正在重启…', done: '已重新连接', fail: '重启未生效' },
      lock: { is: { locked: '已上锁', unlocked: '未上锁', locking: '请稍候', unlocking: '请稍候', open: '已打开', opening: '请稍候', jammed: '卡住' }, rest: '长按解锁', tap: '点按上锁', ask: '要解锁 {x} 吗？', hold: '继续按住…', off: '已松开，仍保持上锁', busy: '请稍候' },
      say: { silent: '没有响应，开关已恢复原状。', again: '重试' },
      missing: '此仪表盘还缺少一项',
      missing_text: '请在 设置 > Marketplace 中安装下列仪表盘卡片（旧版本为 HACS），然后刷新页面：',
      empty: '未找到包含设备的区域', empty_text: '在 设置 > 区域 中创建区域并把设备分配进去，此仪表盘会自动填充。',
      weather: { 'clear-night': '晴', cloudy: '多云', fog: '有雾', hail: '冰雹', lightning: '雷暴', 'lightning-rainy': '雷阵雨', partlycloudy: '局部多云', pouring: '大雨', rainy: '有雨', snowy: '有雪', 'snowy-rainy': '雨夹雪', sunny: '晴', windy: '有风', 'windy-variant': '有风', exceptional: '异常天气' },
    },`;

const ZH_LABEL = `    zh: { name: '名称', weather_entity: '天气', indoor_entity: '室内温度', power_entity: '当前电网功率', solar_entity: '当前光伏功率', battery_entity: '当前电池功率', price_entity: '电价', calendars: '日历', todo: '待办清单', modes: '在「更多」中显示为模式的开关', people: '成员', room_tiles: '房间卡片数量', area_order: '优先显示的房间（按此顺序）', hide_areas: '要隐藏的房间', outdoor_areas: '室外区域：其灯光不计入「亮着的灯」和「关闭所有灯」', hide: '要隐藏的实体', hide_header: '以 Kiosk 模式启动：隐藏菜单和侧边栏（需要 Kiosk Mode）', kiosk_entity: '通过此辅助开关在多设备间共享 Kiosk 开关', animations: '动画' },`;

// ---------------------------------------------------------------- text tables
rep('text-en-extra', `exceptional: 'unusual weather' },`, `exceptional: 'unusual weather' }, ${EXTRA_EN},`);
rep('text-nl-extra+zh', `exceptional: 'bijzonder weer' },\n    },\n  };`, `exceptional: 'bijzonder weer' }, ${EXTRA_NL},\n    },\n${ZH_TEXT}\n  };`);
rep('label-zh', `animations: 'Animaties' },\n  };`, `animations: 'Animaties' },\n${ZH_LABEL}\n  };`);

// ---------------------------------------------------------------- language + locale
rep('lang-key', `    const t = TEXT[(cfg.language || hass.locale?.language || hass.language || 'en').split('-')[0]] || TEXT.en;`,
  `    // This build is the Chinese one: Chinese unless the dashboard asks for another language through language.
    const LANG = (cfg.language || 'zh').split('-')[0];\n    const t = TEXT[LANG] || TEXT.en;`);
// Dates, times and numbers follow the dashboard language, not the Home Assistant interface language.
rep('helpers-loc', `    const loc = (hass && hass.locale && hass.locale.language) || 'en';`,
  `    const loc = (typeof window !== 'undefined' && window.__elstar_loc) || (hass && hass.locale && hass.locale.language) || 'en';`);
rep('helpers-tf', `    const tf = hass && hass.locale && hass.locale.time_format;`,
  `    const tf = (typeof window !== 'undefined' && window.__elstar_tf) || (hass && hass.locale && hass.locale.time_format);`);
rep('generate-lang', `    const lang = hass.locale?.language || 'en', tf = hass.locale?.time_format;`,
  `    if (LANG === 'zh') { window.__elstar_loc = 'zh-CN'; window.__elstar_tf = '24'; } else { delete window.__elstar_loc; delete window.__elstar_tf; }\n    const lang = (typeof window !== 'undefined' && window.__elstar_loc) || hass.locale?.language || 'en', tf = (typeof window !== 'undefined' && window.__elstar_tf) || hass.locale?.time_format;`);
rep('editor-label', `      const L = LABEL[(this._hass.locale?.language || 'en').split('-')[0]] || LABEL.en;`,
  `      const L = LABEL[(this._config.language || 'zh').split('-')[0]] || LABEL.en;`);

// ---------------------------------------------------------------- wording that needs a key
rep('sky-part', `const head = h.part(d.t.sky[w] ? d.t.part.map((x) => \`\${d.t.sky[w]} \${x}\`) : d.t.hello);`,
  `const head = h.part(d.t.sky[w] ? d.t.part.map((x) => \`\${d.t.sky[w]}\${d.t.glue}\${x}\`) : d.t.hello);`);
rep('nowcard-data', `    t: { sky: t.sky, part: t.part, hello: t.hello, now: t.now,`,
  `    t: { sky: t.sky, part: t.part, glue: t.glue, comma: t.comma, hello: t.hello, now: t.now,`);
rep('feels-comma', `? \`, \${d.t.feels} \${h.deg(F)}\``,
  `? \`\${d.t.comma}\${d.t.feels} \${h.deg(F)}\``);
rep('figure-open', `figure(FIG, { kind: 'open', list: home.openings, label: t.open }`,
  `figure(FIG, { kind: 'open', list: home.openings, label: t.open_label }`);
rep('lights-off-row', `{ l: home.lights, x: t.turn_off_all, on: t.on }`,
  `{ l: home.lights, x: t.turn_off_all, on: t.lit }`);
rep('list-ok', `d.k === 'danger' ? (on ? d.x : 'OK')`, `d.k === 'danger' ? (on ? d.x : d.ok)`);
// Chinese has no "weekday + day" order: the calendar's short date is "12月26日".
rep('agenda-short', `const short = (x) => \`\${h.day(x, { weekday: 'short' }).toLowerCase()} \${x.getDate()}\`, date = (x) => (d.t.until.startsWith('t/m') ? short(x) : h.cap(short(x)));`,
  `const short = (x) => (d.t.short === 'md' ? h.day(x, { month: 'short', day: 'numeric' }) : \`\${h.day(x, { weekday: 'short' }).toLowerCase()} \${x.getDate()}\`), date = (x) => (d.t.until.startsWith('t/m') || d.t.short === 'md' ? short(x) : h.cap(short(x)));`);
rep('agenda-texts', `texts: { calendar: t.calendar,`, `texts: { short: t.short, calendar: t.calendar,`);
// Chinese puts the word before the number ("室外 3.4°"), English after it ("3.4° outside"),
// so the whole phrase is one translatable key instead of two glued pieces.
rep('greeting-outside', `isNaN(temp) ? '' : h.esc(\`\${h.deg(temp)} \${d.t.outside}\`)`,
  `isNaN(temp) ? '' : h.esc(d.t.outside_t.replace('{x}', h.deg(temp)))`);
rep('greeting-data', `{ w: desktop ? '' : home.weather, t: { hello: t.hello, outside: t.outside, weather: t.weather } }`,
  `{ w: desktop ? '' : home.weather, t: { hello: t.hello, outside: t.outside, outside_t: t.outside_t, weather: t.weather } }`);
rep('sidebar-outside', `const wt = [isNaN(T) ? '' : \`\${h.deg(T)} \${d.outside}\`,`,
  `const wt = [isNaN(T) ? '' : d.outside_t.replace('{x}', h.deg(T)),`);
rep('sidebar-data', `{ w: home.weather, title, outside: t.outside, weather: t.weather,`,
  `{ w: home.weather, title, outside: t.outside, outside_t: t.outside_t, weather: t.weather,`);
rep('nowcard-outside', `const line = [isNaN(T) ? '' : \`\${h.deg(T)} \${d.t.outside}\${`,
  `const line = [isNaN(T) ? '' : \`\${d.t.outside_t.replace('{x}', h.deg(T))}\${`);
rep('nowcard-data-outside', `t: { sky: t.sky, part: t.part, glue: t.glue, comma: t.comma, hello: t.hello, now: t.now, outside: t.outside,`,
  `t: { sky: t.sky, part: t.part, glue: t.glue, comma: t.comma, hello: t.hello, now: t.now, outside: t.outside, outside_t: t.outside_t,`);
rep('list-data', `x: t.detected, none: t.none, off: t.offline, o: t.open.toLowerCase(), c: t.closed }`,
  `x: t.detected, none: t.none, off: t.offline, o: t.open.toLowerCase(), c: t.closed, ok: t.ok_state }`);

// ---------------------------------------------------------------- strategy descriptions
rep('desc-auto', `'Glass-style dashboard that fills itself from your areas. Shows the phone or the large version, whichever fits your screen.'`,
  `'玻璃风格仪表盘，根据你的区域自动填充。按屏幕宽度显示手机版或大屏版。'`);
rep('desc-mobile', `'Always the version for phones, such as an iPhone.'`, `'始终使用手机版，例如 iPhone。'`);
rep('desc-desktop', `'Always the version with a sidebar for large screens, such as a Mac.'`, `'始终使用带侧边栏的大屏版，例如 Mac。'`);

const HEADER = `// Elstar dashboard — 中文本地化版本（由 /vol8/1000/openclaw/elstar/build-zh.mjs 生成，请勿手改）
// 基于上游 elstar-dashboard.js v0.1.0（MIT），改动：新增 zh 文案表、按仪表盘语言格式化日期时间与数字。
`;
src = HEADER + src;

// ---------------------------------------------------------------- verification
function blockAfter(text, marker) {
  const i = text.indexOf(marker);
  if (i < 0) throw new Error(`missing ${marker}`);
  let j = i + marker.length - 1, depth = 0, q = null;
  for (; j < text.length; j++) {
    const ch = text[j];
    if (q) { if (ch === '\\') { j++; continue; } if (ch === q) q = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
    if (ch === '/' && text[j + 1] === '/') { j = text.indexOf('\n', j); if (j < 0) j = text.length; continue; }
    if (ch === '/' && text[j + 1] === '*') { j = text.indexOf('*/', j) + 1; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (!depth) break; }
  }
  return new Function(`return (${text.slice(i + marker.length - 1, j + 1)})`)();
}
const shape = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? shape(v, `${p}${k}.`) : [`${p}${k}`])).sort();
const upText = blockAfter(readFileSync(SRC, 'utf8'), 'const TEXT = {');
const upLabel = blockAfter(readFileSync(SRC, 'utf8'), 'const LABEL = {');
const newText = blockAfter(src, 'const TEXT = {');
const newLabel = blockAfter(src, 'const LABEL = {');

const ADDED = ['comma', 'glue', 'lit', 'ok_state', 'open_label', 'outside_t', 'short'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const problems = [];
if (!same(shape(upText.en).concat(ADDED).sort(), shape(newText.en))) problems.push('TEXT.en keys changed');
if (!same(shape(upText.en).concat(ADDED).sort(), shape(newText.zh))) problems.push('TEXT.zh keys differ from TEXT.en+extra: ' + shape(upText.en).concat(ADDED).filter((k) => !shape(newText.zh).includes(k)).concat(shape(newText.zh).filter((k) => !shape(upText.en).concat(ADDED).includes(k))).join(', '));
for (const k of shape(upText.en)) if (!same(upText.en[k], newText.en[k])) problems.push(`TEXT.en.${k} changed`);
for (const k of shape(upText.nl)) if (!same(upText.nl[k], newText.nl[k])) problems.push(`TEXT.nl.${k} changed`);
for (const k of shape(newText.zh)) { const v = newText.zh[k]; if (typeof v === 'string' && !v.trim() && k !== 'glue') problems.push(`TEXT.zh.${k} is empty`); }
if (!same(shape(upLabel.en), shape(newLabel.zh))) problems.push('LABEL.zh keys differ from LABEL.en');
for (const k of shape(upLabel.en)) { if (!same(upLabel.en[k], newLabel.en[k])) problems.push(`LABEL.en.${k} changed`); if (!same(upLabel.nl[k], newLabel.nl[k])) problems.push(`LABEL.nl.${k} changed`); }
if (problems.length) { console.error('FAILED:\n' + problems.join('\n')); process.exit(1); }

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, src);
execFileSync(process.execPath, ['--check', OUT], { stdio: 'inherit' });

const zhKeys = shape(newText.zh).length;
console.log(`ok: ${edits.length} edits, TEXT.zh ${zhKeys} keys, LABEL.zh ${shape(newLabel.zh).length} keys, ${src.length} bytes -> ${OUT}`);
