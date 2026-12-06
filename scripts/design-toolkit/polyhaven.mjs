#!/usr/bin/env node
/*
  Poly Haven helper: search and download CC0 HDRIs, PBR textures and glTF models from polyhaven.com.
  Node 22+, no packages. Every download is MD5-checked against Poly Haven's file list, and each
  output folder gets a polyhaven-credits.json (asset, authors, licence, source URL) so production
  assets stay traceable in docs/ASSET_MANIFEST.md.

    node scripts/design-toolkit/polyhaven.mjs categories <hdris|textures|models>
    node scripts/design-toolkit/polyhaven.mjs search <hdris|textures|models> [category] [--q word] [--limit 20]
    node scripts/design-toolkit/polyhaven.mjs info <asset_id>
    node scripts/design-toolkit/polyhaven.mjs get <asset_id> --out <dir> [--res 1k|2k|4k|8k] [--format hdr|exr|jpg|png]

  Defaults: --res 1k. HDRIs default to .hdr; textures to .jpg (all maps); models download the glTF with
  its .bin and textures. Download into the scratchpad while exploring; only copy what a page really uses
  into public/, optimise it (glTF: Draco/Meshopt + KTX2; HDRI: 1k-2k for lighting), and record it in
  docs/ASSET_MANIFEST.md. Assets are CC0 (https://polyhaven.com/license); credit is optional but kind.
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

// Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 (Node >= 22.21). Behind a proxy
// (as in Claude Code cloud sessions), re-run this same script once with it set; elsewhere this is a no-op.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--disable-warning=UNDICI-EHPA', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}

const API = 'https://api.polyhaven.com';
const UA = { 'User-Agent': 'design-toolkit-polyhaven/1.0' };
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const TYPES = new Set(['hdris', 'textures', 'models']);

async function api(p) {
  const r = await fetch(API + p, { headers: UA, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`GET ${p}: HTTP ${r.status}`);
  return r.json();
}

function die(msg) { console.error(msg); process.exit(1); }

async function download(file, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = await fetch(file.url, { headers: UA, signal: AbortSignal.timeout(300000) });
  if (!r.ok) throw new Error(`download ${file.url}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const md5 = crypto.createHash('md5').update(buf).digest('hex');
  if (file.md5 && md5 !== file.md5) throw new Error(`MD5 mismatch for ${file.url}`);
  fs.writeFileSync(dest, buf);
  console.log(`  ${path.relative(process.cwd(), dest)}  ${(buf.length / 1024).toFixed(0)} KiB  md5 ok`);
  return { file: path.basename(dest), bytes: buf.length, md5, url: file.url };
}

function pick(byRes, res, fmt, what) {
  const r = byRes?.[res];
  if (!r) die(`${what}: no ${res} resolution (available: ${Object.keys(byRes || {}).join(', ')})`);
  const f = r[fmt];
  if (!f) die(`${what}: no ${fmt} at ${res} (available: ${Object.keys(r).join(', ')})`);
  return f;
}

async function get(id) {
  const out = opt('out');
  if (!out) die('get: --out <dir> is required');
  const res = opt('res', '1k');
  const [info, files] = await Promise.all([api(`/info/${id}`), api(`/files/${id}`)]);
  const dir = path.resolve(out, id);
  const got = [];
  console.log(`${info.name} (${id}) -> ${path.relative(process.cwd(), dir)}`);
  if (info.type === 0) {
    const fmt = opt('format', 'hdr');
    got.push(await download(pick(files.hdri, res, fmt, id), path.join(dir, `${id}_${res}.${fmt}`)));
  } else if (info.type === 1) {
    const fmt = opt('format', 'jpg');
    for (const [map, byRes] of Object.entries(files)) {
      if (['blend', 'gltf', 'mtlx', 'usd', 'fbx'].includes(map) || !byRes?.[res]?.[fmt]) continue;
      got.push(await download(byRes[res][fmt], path.join(dir, `${id}_${map}_${res}.${fmt}`)));
    }
  } else {
    const g = pick(files.gltf, res, 'gltf', id);
    got.push(await download(g, path.join(dir, `${id}_${res}.gltf`)));
    for (const [rel, f] of Object.entries(g.include || {})) {
      const dest = path.resolve(dir, rel);
      if (!dest.startsWith(dir + path.sep)) die(`refusing include path outside ${dir}: ${rel}`);
      got.push(await download(f, dest));
    }
  }
  if (!got.length) die(`${id}: nothing matched --res ${res} --format ${opt('format', '(default)')}`);
  const credits = {
    asset: id, name: info.name, type: ['hdri', 'texture', 'model'][info.type],
    authors: Object.keys(info.authors || {}), licence: 'CC0-1.0', licenceUrl: 'https://polyhaven.com/license',
    source: `https://polyhaven.com/a/${id}`, resolution: res, downloaded: new Date().toISOString(), files: got,
  };
  fs.writeFileSync(path.join(dir, 'polyhaven-credits.json'), JSON.stringify(credits, null, 2) + '\n');
  console.log(`  polyhaven-credits.json written (CC0; authors: ${credits.authors.join(', ')})`);
}

const [cmd, a1, a2] = pos;
try {
  if (cmd === 'categories') {
    if (!TYPES.has(a1)) die('categories <hdris|textures|models>');
    const c = await api(`/categories/${a1}`);
    for (const [k, n] of Object.entries(c)) console.log(`${String(n).padStart(5)}  ${k}`);
  } else if (cmd === 'search') {
    if (!TYPES.has(a1)) die('search <hdris|textures|models> [category] [--q word]');
    const list = await api(`/assets?t=${a1}${a2 ? `&c=${encodeURIComponent(a2)}` : ''}`);
    const q = (opt('q', '') || '').toLowerCase();
    const rows = Object.entries(list)
      .filter(([id, a]) => !q || id.includes(q) || a.name.toLowerCase().includes(q) || (a.tags || []).some(t => t.includes(q)))
      .sort((x, y) => (y[1].download_count || 0) - (x[1].download_count || 0))
      .slice(0, +opt('limit', 20));
    for (const [id, a] of rows) console.log(`${id.padEnd(36)} ${a.name.padEnd(36)} ${(a.categories || []).slice(0, 4).join(', ')}`);
    console.log(`${rows.length} shown (most downloaded first)`);
  } else if (cmd === 'info') {
    if (!a1) die('info <asset_id>');
    const [info, files] = await Promise.all([api(`/info/${a1}`), api(`/files/${a1}`)]);
    console.log(JSON.stringify({ id: a1, name: info.name, type: ['hdri', 'texture', 'model'][info.type],
      authors: Object.keys(info.authors || {}), categories: info.categories, tags: info.tags,
      files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Object.keys(v || {})])) }, null, 2));
  } else if (cmd === 'get') {
    if (!a1) die('get <asset_id> --out <dir>');
    await get(a1);
  } else {
    console.log(fs.readFileSync(new URL(import.meta.url)).toString().split('*/')[0].replace('/*', '').trim());
  }
} catch (e) {
  die(`polyhaven: ${e.message}`);
}
