#!/usr/bin/env node
/*
  Verify the CatchZone design toolkit: every locked skill is present with valid frontmatter and its
  upstream licence, Taste Skill is installed at its pin, a real Chromium launches and renders WebGL,
  and (with --network) the free services the toolkit uses answer.

    node scripts/design-toolkit/verify.mjs             # offline checks + browser
    node scripts/design-toolkit/verify.mjs --network   # also Motion MCP and Poly Haven
    node scripts/design-toolkit/verify.mjs --url http://localhost:3000/ --shot /tmp/home.png

  Exit code 1 if any check fails. Nothing here writes to the repository.
*/
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY && process.argv.includes('--network')) {
  const r = spawnSync(process.execPath, ['--disable-warning=UNDICI-EHPA', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SKILLS = path.join(ROOT, '.claude/skills');
const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
let failed = 0;
const ok = (good, label, detail = '') => { if (!good) failed++; console.log(`${good ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`); };

// 1. skills
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/design-toolkit/skills.lock.json'), 'utf8'));
for (const src of lock.sources) {
  for (const name of src.skills) {
    const f = path.join(SKILLS, name, 'SKILL.md');
    if (!fs.existsSync(f)) { ok(false, `skill ${name}`, src.mode === 'installer' ? `missing: run ${src.installer}` : 'missing'); continue; }
    const fm = (fs.readFileSync(f, 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
    const nameOk = new RegExp(`^name:\\s*${name}\\s*$`, 'm').test(fm);
    const descOk = /^description:/m.test(fm);
    const lic = fs.existsSync(path.join(SKILLS, name, 'LICENSE.upstream'));
    ok(nameOk && descOk && lic, `skill ${name}`, `${src.licence} @ ${(src.commit || src.version).slice(0, 12)}${nameOk ? '' : ' (name mismatch)'}${descOk ? '' : ' (no description)'}${lic ? '' : ' (no LICENSE.upstream)'}`);
  }
}
const stamp = path.join(SKILLS, 'design-taste-frontend/.installed-commit');
const taste = lock.sources.find(s => s.id === 'taste-skill');
ok(fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8').trim() === taste.commit, 'taste-skill pinned commit', taste.commit.slice(0, 12));
const extra = fs.readdirSync(SKILLS).filter(d => fs.statSync(path.join(SKILLS, d)).isDirectory() && !lock.sources.some(s => s.skills.includes(d)));
ok(extra.length === 0, 'no unlisted skills in .claude/skills', extra.join(', '));

// 2. local tools
const py = spawnSync('python3', ['-I', path.join(SKILLS, 'ui-ux-pro-max/scripts/search.py'), 'agency portfolio', '--domain', 'style', '-n', '1'], { encoding: 'utf8' });
ok(py.status === 0 && py.stdout.length > 50, 'ui-ux-pro-max search (offline python)', py.status === 0 ? '' : (py.stderr || '').slice(0, 120));

// 3. browser
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { try { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); } catch { /* none */ } }
if (!chromium) ok(false, 'playwright importable', 'install @playwright/cli or playwright locally (see docs/DESIGN_TOOLKIT.md)');
else {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const gl = await p.evaluate(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); if (!g) return null; const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2'; });
    ok(!!gl, 'chromium launches with WebGL2', `${b.version()} | ${gl}`);
    const url = opt('url');
    if (url) {
      const errs = []; p.on('pageerror', e => errs.push(e.message));
      const res = await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      ok(res && res.ok(), `load ${url}`, `HTTP ${res?.status()} "${await p.title()}"${errs.length ? ` page errors: ${errs.length}` : ''}`);
      const shot = opt('shot');
      if (shot) { await p.screenshot({ path: shot }); ok(fs.statSync(shot).size > 10000, 'screenshot', shot); }
    }
  } finally { await b.close(); }
}
const cli = spawnSync('playwright', ['cli', '--help'], { encoding: 'utf8' });
const cliAlt = cli.status === 0 ? cli : spawnSync('playwright-cli', ['--help'], { encoding: 'utf8' });
ok(cliAlt.status === 0, 'playwright agent CLI available', cli.status === 0 ? '`playwright cli`' : cliAlt.status === 0 ? '`playwright-cli`' : 'not found');

// 4. network services (optional)
if (argv.includes('--network')) {
  try {
    const r = await fetch('https://mcp.motion.dev/', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }), signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    ok(Array.isArray(j.result?.tools), 'Motion MCP (free docs)', (j.result?.tools || []).map(t => t.name).join(', '));
  } catch (e) { ok(false, 'Motion MCP (free docs)', e.message); }
  try {
    const r = await fetch('https://api.polyhaven.com/types', { headers: { 'User-Agent': 'design-toolkit-polyhaven/1.0' }, signal: AbortSignal.timeout(20000) });
    ok(r.ok, 'Poly Haven API', (await r.json()).join(', '));
  } catch (e) { ok(false, 'Poly Haven API', e.message); }
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
