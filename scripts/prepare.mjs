// Copies only what the game uses to dist/. No dependencies.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
for (const f of ['index.html', 'manifest.webmanifest', 'tokens.css', 'style.css', 'table.css', 'gate.css', 'play.css', 'stage.css', 'noir.css', 'lineage.css', 'ui.css', 'CREDITS_AUDIO.md', 'js', 'data', 'assets']) cpSync(new URL(f, root), new URL(f, dist), { recursive: true });
console.log('dist ready');