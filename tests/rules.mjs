// Cards, hand eligibility, save and resume, settings and audio fallback. No dependencies, no browser.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SCRIPTS, stubs } from './host.mjs';
const at = f => new URL('../' + f, import.meta.url), ctx = vm.createContext({ console, setTimeout, clearTimeout, performance, structuredClone, URL, Blob, __file: f => existsSync(at(f)) });
ctx.window = ctx; vm.runInContext(stubs + SCRIPTS.map(f => readFileSync(at(f), 'utf8')).join('\n;\n') + '\n;' + readFileSync(at('tests/cases.js'), 'utf8'), ctx);
const r = await ctx.__cases(); for (const [ok, n, e] of r) console.log(ok ? 'ok   ' : 'FAIL ', n, e ? '\n      ' + e : ''); const bad = r.filter(x => !x[0]).length; console.log(`${r.length - bad} of ${r.length} passed`); process.exit(bad ? 1 : 0);
