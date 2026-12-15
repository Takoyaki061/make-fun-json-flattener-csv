import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

// Fastest nested JSON flattener to dotted CSV.
// JSON.parse (native) + a key trie: each distinct key path is resolved once,
// so repeated rows never rebuild dotted column names. Cells are CSV-quoted
// during the single walk; rows are then emitted either as sorted cells joined
// by comma runs (sparse rows, the common case) or via a placed array join
// (dense rows).

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const NEEDS_QUOTE = /[",\n\r]/;
const byName = Object.create(null);
const names = [];
const all = new Array(rows.length);

function Node(name) {
  this.c = Object.create(null);
  this.name = name;
  this.col = null;
}
const root = new Node('');

function walk(o, node, pairs) {
  const ch = node.c;
  for (const k in o) {
    let nd = ch[k];
    if (nd === undefined) nd = ch[k] = new Node(node.name ? node.name + '.' + k : k);
    const v = o[k];
    const t = typeof v;
    if (t === 'object' && v !== null && !Array.isArray(v)) {
      walk(v, nd, pairs);
      continue;
    }
    let col = nd.col;
    if (col === null) {
      col = byName[nd.name];
      if (col === undefined) {
        col = { idx: 0 };
        byName[nd.name] = col;
        names.push(nd.name);
      }
      nd.col = col;
    }
    let s;
    if (t === 'string') s = v;
    else if (t === 'object') {
      if (v === null) { pairs.push(col, ''); continue; }
      s = JSON.stringify(v);
    } else if (t === 'boolean') { pairs.push(col, v ? 'true' : 'false'); continue; }
    else { pairs.push(col, '' + v); continue; }
    if (NEEDS_QUOTE.test(s)) {
      s = '"' + (s.indexOf('"') < 0 ? s : s.replaceAll('"', '""')) + '"';
    }
    pairs.push(col, s);
  }
}

for (let i = 0; i < rows.length; i++) {
  const p = [];
  walk(rows[i], root, p);
  all[i] = p;
}

names.sort();
for (let i = 0; i < names.length; i++) byName[names[i]].idx = i;
const n = names.length;

let out = '';
for (let i = 0; i < n; i++) {
  if (i) out += ',';
  const s = names[i];
  out += NEEDS_QUOTE.test(s)
    ? '"' + (s.indexOf('"') < 0 ? s : s.replaceAll('"', '""')) + '"'
    : s;
}
out += '\n';

for (let i = 0; i < rows.length; i++) {
  const p = all[i];
  // Resolve column objects to plain indexes once; the sort and emit below
  // then compare and place numbers instead of dereferencing per step.
  for (let j = 0; j < p.length; j += 2) p[j] = p[j].idx;
  if (p.length <= 80) {
    // Sparse: insertion-sort the few cells by column, emit comma runs.
    for (let j = 2; j < p.length; j += 2) {
      const c = p[j], s = p[j + 1];
      let k = j - 2;
      while (k >= 0 && p[k] > c) { p[k + 2] = p[k]; p[k + 3] = p[k + 1]; k -= 2; }
      p[k + 2] = c;
      p[k + 3] = s;
    }
    let row = '';
    let prev = 0;
    for (let j = 0; j < p.length; j += 2) {
      const idx = p[j];
      if (idx > prev) row += ','.repeat(idx - prev);
      row += p[j + 1];
      if (idx < n - 1) row += ',';
      prev = idx + 1;
    }
    if (prev < n) row += ','.repeat(n - 1 - prev);
    out += row + '\n';
  } else {
    const a = new Array(n);
    for (let j = 0; j < p.length; j += 2) a[p[j]] = p[j + 1];
    out += a.join(',') + '\n';
  }
}

const outName = file.endsWith('.in') ? file.slice(0, -3) + '.out' : file + '.out';
writeFileSync(outDir + '/' + outName, out);
