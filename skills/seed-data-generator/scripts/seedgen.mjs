#!/usr/bin/env node
// seedgen.mjs — deterministic seed data from a JSON schema, verified.
// Zero dependencies. Same schema + same seed => byte-identical output
// (sha256 printed). Generates JSON + SQL INSERTs, then VERIFIES every
// declared constraint: unique keys, foreign keys, enums, ranges, null rates.
// Usage: node seedgen.mjs <schema.json> [--seed 42] [--out dir] [--json evidence.json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const schemaPath = args.find(a => !a.startsWith('--') && a !== opt('--seed') && a !== opt('--out') && a !== opt('--json'));
if (!schemaPath) { console.error('Usage: node seedgen.mjs <schema.json> [--seed 42] [--out dir] [--json evidence.json]'); process.exit(2); }
const seed = parseInt(opt('--seed', '42'), 10);
const outDir = opt('--out', 'seed-out');
const jsonPath = opt('--json', null);
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));

// mulberry32 — small deterministic PRNG
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = rng(seed);
const ri = (min, max) => min + Math.floor(rand() * (max - min + 1));
const rf = (min, max, dp = 2) => +(min + rand() * (max - min)).toFixed(dp);
const pick = arr => arr[Math.floor(rand() * arr.length)];
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58 = n => Array.from({ length: n }, () => B58[Math.floor(rand() * 58)]).join('');
const FIRST = ['Ada','Bima','Citra','Dario','Elena','Fajar','Greta','Hiro','Ines','Joko','Kira','Liam','Maya','Nils','Omar','Priya','Quinn','Raka','Sofia','Tomas','Uma','Vera','Wren','Yuki','Zara'];
const LAST = ['Pratama','Novak','Kim','Garcia','Haddad','Osei','Larsen','Tanaka','Moreau','Silva','Kowalski','Nagy','Petrov','Ali','Rossi','Fischer','Costa','Weber','Dubois','Marino'];
const WORDS = ['alpha','bravo','comet','delta','ember','flux','glacier','harbor','ion','jade','kepler','lumen','magnet','nova','onyx','pulse','quartz','ridge','solar','tide','umbra','vector','willow','xenon','yield','zephyr'];
const REF_TS = 1764547200; // 2025-12-01T00:00:00Z fixed reference — no Date.now() anywhere

function genValue(f, i, ctx) {
  if (f.nullable && rand() < (f.nullRate ?? 0.1)) return null;
  switch (f.type) {
    case 'id': return `${f.prefix || 'id'}-${String(i + 1).padStart(4, '0')}`;
    case 'uuid': return `${b58(8).toLowerCase()}-${b58(4).toLowerCase()}-4${b58(3).toLowerCase()}-a${b58(3).toLowerCase()}-${b58(12).toLowerCase()}`;
    case 'pubkey': return b58(44);
    case 'signature': return b58(88);
    case 'int': return ri(f.min ?? 0, f.max ?? 1000);
    case 'float': return rf(f.min ?? 0, f.max ?? 100, f.decimals ?? 2);
    case 'bool': return rand() < (f.trueRate ?? 0.5);
    case 'enum': {
      if (f.weights) { const tot = f.weights.reduce((s, w) => s + w, 0); let x = rand() * tot; for (let k = 0; k < f.values.length; k++) { x -= f.weights[k]; if (x <= 0) return f.values[k]; } }
      return pick(f.values);
    }
    case 'email': return `${pick(FIRST).toLowerCase()}.${pick(LAST).toLowerCase()}${i}@example.com`;
    case 'name': return `${pick(FIRST)} ${pick(LAST)}`;
    case 'username': return `${pick(WORDS)}_${pick(WORDS)}${ri(10, 99)}`;
    case 'text': return `${pick(WORDS)} ${pick(WORDS)} ${pick(WORDS)}`;
    case 'timestamp': return REF_TS - ri(0, (f.daysBack ?? 180) * 86400);
    case 'fk': {
      const parent = ctx.tables[f.ref];
      if (!parent || !parent.length) throw new Error(`FK ${f.ref} has no rows yet — order tables parents-first`);
      return pick(parent)[f.refKey || 'id'];
    }
    default: throw new Error(`Unknown field type: ${f.type}`);
  }
}

const tables = {};
const order = [];
for (const t of schema.tables) {
  const rows = [];
  const seenUnique = new Map(); // field -> Set
  for (const f of t.fields) if (f.unique) seenUnique.set(f.name, new Set());
  const compositeSeen = new Set();
  let guard = 0;
  while (rows.length < t.count) {
    if (++guard > t.count * 50) throw new Error(`Could not satisfy unique constraints for ${t.name}`);
    const row = {};
    for (const f of t.fields) row[f.name] = genValue(f, rows.length, { tables });
    let ok = true;
    for (const f of t.fields) if (f.unique && row[f.name] !== null) { if (seenUnique.get(f.name).has(row[f.name])) { ok = false; break; } }
    if (ok && t.compositeUnique) {
      const key = t.compositeUnique.map(n => row[n]).join('|');
      if (compositeSeen.has(key)) ok = false; else compositeSeen.add(key);
    }
    if (!ok) continue;
    for (const f of t.fields) if (f.unique && row[f.name] !== null) seenUnique.get(f.name).add(row[f.name]);
    rows.push(row);
  }
  tables[t.name] = rows; order.push(t.name);
}

// ---------- verification (independent pass over generated data) ----------
const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });
for (const t of schema.tables) {
  const rows = tables[t.name];
  check(`${t.name}: row count`, rows.length === t.count, `${rows.length}/${t.count} rows`);
  for (const f of t.fields) {
    if (f.unique) {
      const vals = rows.map(r => r[f.name]).filter(v => v !== null);
      check(`${t.name}.${f.name}: unique`, new Set(vals).size === vals.length, `${vals.length} non-null, ${new Set(vals).size} distinct`);
    }
    if (f.type === 'enum') {
      const bad = rows.filter(r => r[f.name] !== null && !f.values.includes(r[f.name]));
      check(`${t.name}.${f.name}: enum domain`, bad.length === 0, bad.length ? `${bad.length} out-of-domain` : `all in {${f.values.join(', ')}}`);
    }
    if (f.type === 'int' || f.type === 'float') {
      const bad = rows.filter(r => r[f.name] !== null && (r[f.name] < (f.min ?? -Infinity) || r[f.name] > (f.max ?? Infinity)));
      check(`${t.name}.${f.name}: range [${f.min ?? '-∞'}, ${f.max ?? '∞'}]`, bad.length === 0, bad.length ? `${bad.length} out of range` : 'all in range');
    }
    if (!f.nullable) {
      const nulls = rows.filter(r => r[f.name] === null).length;
      check(`${t.name}.${f.name}: not null`, nulls === 0, `${nulls} nulls`);
    }
    if (f.type === 'fk') {
      const parentKeys = new Set(tables[f.ref].map(r => r[f.refKey || 'id']));
      const orphans = rows.filter(r => r[f.name] !== null && !parentKeys.has(r[f.name]));
      check(`${t.name}.${f.name}: FK → ${f.ref}`, orphans.length === 0, orphans.length ? `${orphans.length} orphans` : '0 orphans');
    }
  }
  if (t.compositeUnique) {
    const keys = rows.map(r => t.compositeUnique.map(n => r[n]).join('|'));
    check(`${t.name}: composite unique (${t.compositeUnique.join('+')})`, new Set(keys).size === keys.length, `${keys.length} rows, ${new Set(keys).size} distinct keys`);
  }
}

// ---------- outputs ----------
mkdirSync(outDir, { recursive: true });
const jsonOut = JSON.stringify(tables, null, 2);
writeFileSync(join(outDir, 'seed.json'), jsonOut);
const sha = createHash('sha256').update(jsonOut).digest('hex');
const sqlVal = v => v === null ? 'NULL' : typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v;
let sql = `-- seed data generated by Seed Data Generator (seed ${seed}, sha256 ${sha})\n`;
for (const t of schema.tables) {
  const cols = t.fields.map(f => f.name);
  sql += `\nINSERT INTO ${t.name} (${cols.join(', ')}) VALUES\n`;
  sql += tables[t.name].map(r => `  (${cols.map(c => sqlVal(r[c])).join(', ')})`).join(',\n') + ';\n';
}
writeFileSync(join(outDir, 'seed.sql'), sql);

const failed = checks.filter(c => !c.pass);
const evidence = { schema: schemaPath, seed, sha256: sha, tables: Object.fromEntries(order.map(n => [n, tables[n].length])), checks, allPass: failed.length === 0 };
if (jsonPath) writeFileSync(jsonPath, JSON.stringify(evidence, null, 2));

let out = `# Seed data — ${schema.name || schemaPath} (seed ${seed})\n\n`;
out += `Generated ${order.map(n => `${tables[n].length} ${n}`).join(' · ')} → \`${outDir}/seed.json\` + \`${outDir}/seed.sql\`\n`;
out += `SHA-256 of seed.json: \`${sha}\` — rerun with the same seed and the hash must match (byte-stable, no wall-clock anywhere).\n\n`;
out += `## Verification (${checks.length} checks, ${failed.length} failed)\n\n| Check | Result | Detail |\n|---|---|---|\n`;
for (const c of checks) out += `| ${c.name} | ${c.pass ? 'PASS' : '**FAIL**'} | ${c.detail} |\n`;
out += `\n## Sample rows\n\n`;
for (const n of order) out += `**${n}** (first of ${tables[n].length}): \`${JSON.stringify(tables[n][0])}\`\n\n`;
out += `## Honest limits\n\nData is realistic-shaped but synthetic: names from a fixed list, emails on the reserved example.com domain, pubkeys/signatures are random base58 (not valid keypairs). Distributions are uniform or schema-weighted, not fitted to your production data. Constraints enforced are the ones declared in the schema — undeclared business rules are not checked. Never seed a production database with generated data.\n`;
console.log(out);
if (failed.length) process.exit(1);
