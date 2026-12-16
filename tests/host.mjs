// The scripts index.html loads, and the few browser objects they touch while loading.
export const SCRIPTS = ['data/cards.js', ...['data', 'parser', 'engine', 'bots', 'cards', 'vampires', 'precons', 'grammar', 'motion', 'stage', 'ui', 'table', 'info', 'gate', 'save', 'audio', 'scenes'].map(n => `js/${n}.js`)];
export const stubs = `
globalThis.addEventListener ??= () => { }; for (const n of ["MutationObserver", "ResizeObserver", "IntersectionObserver"]) globalThis[n] ??= class { observe() { } disconnect() { } }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() { } }); globalThis.navigator = { onLine: false }; globalThis.HTMLAudioElement ??= class { }; globalThis.requestAnimationFrame ??= f => setTimeout(f, 0);
{ const m = new Map(); globalThis.localStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; const el = () => ({ style: { setProperty() { } }, classList: { add() { }, remove() { }, toggle() { } }, dataset: {}, append() { }, appendChild: x => x, remove() { }, removeAttribute() { }, contains: () => false, closest: () => null, focus() { }, setAttribute() { }, addEventListener() { }, querySelector: () => null, querySelectorAll: () => [] });
  globalThis.document = { ...el(), documentElement: el(), body: el(), createElement: el, getElementById: () => null, hidden: false }; }
`;
