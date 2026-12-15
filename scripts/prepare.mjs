// Copia para dist/ só o que o jogo usa. Sem dependências.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
for (const f of ['index.html', 'style.css', 'table.css', 'gate.css', 'js', 'data', 'assets']) cpSync(new URL(f, root), new URL(f, dist), { recursive: true });
console.log('dist pronto');