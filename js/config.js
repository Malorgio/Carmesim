// The Carmesim server (see server/README.md). Both values are public by design: the key only opens the cr_* functions.
// While url is empty the game stays as it was: local profiles on this device, no keys, no online tables.
// For a private test before committing real values, set localStorage 'cr-server' to {"url":"...","key":"..."}.
const SERVER = { url: 'https://abwzzmwdtnhdjielznes.supabase.co', key: 'sb_publishable_xpBTBkkxA-kFrbDoM7Yi2Q__h_rxvhW' };
try { const o = JSON.parse(localStorage.getItem('cr-server') || 'null'); if (o?.url && o?.key) Object.assign(SERVER, o); } catch { }
