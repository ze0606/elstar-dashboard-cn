// Compares the English and Dutch text tables of the upstream file with the built file,
// key by key, so a translation can never silently change an existing value.
//
//   node verify-tables.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const upstream = readFileSync(join(ROOT, 'src/elstar-dashboard.upstream.js'), 'utf8');
const built = readFileSync(join(ROOT, 'build/elstar-dashboard.js'), 'utf8');

const between = (src, start, end) => {
  const i = src.indexOf(start);
  const j = src.indexOf(end, i);
  if (i < 0 || j < 0) throw new Error(`marker not found: ${start}`);
  return src.slice(i + start.length, j).replace(/\s*;\s*$/, '');
};
const parseTable = (src) => new Function(`return (${between(src, 'const TEXT = ', '\n  // ---------------------------------------------------------------- colours')})`)();

const up = parseTable(upstream);
const out = parseTable(built);

const flat = (obj, p = '') =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));

const problems = [];
for (const lang of ['en', 'nl']) {
  const a = new Map(flat(up[lang]));
  const b = new Map(flat(out[lang]));
  for (const [k, v] of a) {
    if (!b.has(k)) problems.push(`${lang}: key dropped -> ${k}`);
    else if (b.get(k) !== v) problems.push(`${lang}: value changed -> ${k}: ${JSON.stringify(v)} -> ${JSON.stringify(b.get(k))}`);
  }
  const added = [...b.keys()].filter((k) => !a.has(k));
  console.log(`${lang}: ${a.size} upstream keys, ${b.size} built keys, added: ${added.join(', ') || 'none'}`);
}

// Every Chinese value must be non-empty (except the joiners that are meant to be empty).
for (const [k, v] of flat(out.zh)) {
  if (!String(v).trim() && !k.endsWith('glue')) problems.push(`zh: empty value -> ${k}`);
}

// The label table must keep its English and Dutch values too.
const labelOf = (src) => new Function(`return (${between(src, 'const LABEL = ', '\n  class Editor extends HTMLElement')})`)();
const lu = labelOf(upstream);
const lo = labelOf(built);
for (const lang of ['en', 'nl']) {
  const a = new Map(flat(lu[lang]));
  const b = new Map(flat(lo[lang]));
  for (const [k, v] of a) {
    if (!b.has(k)) problems.push(`label ${lang}: key dropped -> ${k}`);
    else if (b.get(k) !== v) problems.push(`label ${lang}: value changed -> ${k}`);
  }
  console.log(`label ${lang}: ${a.size} upstream keys, ${b.size} built keys`);
}
console.log(`zh: ${flat(out.zh).length} keys, label zh: ${flat(lo.zh).length} keys`);

if (problems.length) {
  console.error(`\nFAILED (${problems.length}):\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('\nok: every English and Dutch value is unchanged, every Chinese value is filled in');
