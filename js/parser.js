// Interpretador: transforma o texto impresso de cada carta em efeitos que o motor executa.
// Cada regra consome o trecho que entendeu; o que sobra define a cobertura (c.auto: 2 total, 1 parcial, 0 nenhuma).
const KIND = { 'Action': 'A', 'Action Modifier': 'AM', 'Reaction': 'R', 'Combat': 'C', 'Master': 'M', 'Political Action': 'P', 'Equipment': 'E', 'Retainer': 'T', 'Ally': 'L', 'Event': 'V', 'Vampire': 'K', 'Imbued': 'K', 'Power': 'W', 'Conviction': 'W' };
const num = w => ({ a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 }[w] ?? +w);
const BK = { bleed: 'bleed', strength: 'str', stealth: 'st', intercept: 'int', hunt: 'hunt', 'hand size': 'hand', transfer: 'trans', transfers: 'trans', 'master phase action': 'mpa', 'discard phase action': 'dpa' };
const addB = (e, k, n) => { e.b = { ...(e.b || {}) }; e.b[k] = (e.b[k] || 0) + n; };
const CLANW = "([a-zà-ú' ]+?)";

// [tipos|null, regex, função]. A função pode devolver false para não consumir.
const RULES = [
  ['C', /strike: hand strike(?: at \+(\d) damage)? or use a melee weapon strike(?: at \+(\d) damage)?\.?(?: this strike is at \+(\d) damage)?/, (e, m) => { e.strike = { hand: +(m[3] || m[1] || 0) }; e.mel = +(m[3] || m[2] || 0); }],
  ['C', /strike: hand strike at \+(\d) damage, aggravated[.,]?/, (e, m) => { e.strike = { hand: +m[1], agg: 1 }; }],
  ['C', /,? ?with an additional strike\b/, e => { e.addl = 1; }],
  ['C', /,? ?with (?:an|1) optional press,? only usable to (?:continue|end) combat[.,]?/, e => { e.oPress = 1; }],
  ['E', /^\s*(?:unique )?(?:electronic )?equipment\./, () => { }],
  ['E', /strength ?\+(\d) damage each strike(, only usable once each combat)?\./, (e, m) => { e.strike = { hand: +m[1], wpn: 1, o1: m[2] ? 1 : 0 }; }],
  ['E', /(\d)(r)? damage each strike(?:(, only usable once each combat)?\.)( this weapon is only usable once each combat\.)?/, (e, m) => { e.strike = { dmg: +m[1], r: m[2] ? 1 : 0, wpn: 1, o1: m[3] || m[4] ? 1 : 0 }; }],
  ['E', /strike: strength(?:\+(\d))? aggravated damage[.,]?/, (e, m) => { e.strike = { hand: +(m[1] || 0), agg: 1, wpn: 1 }; }],
  ['E', /a minion (?:may|can) have only (?:1|one) vehicle\./, e => { e.veh = 1; }],
  ['R', /this reacting vampire gains (\d) votes\./, (e, m) => { e.votes = +m[1]; e.poll = 1; }],
  ['R', /only usable during the referendum of a political action[.,]?/, e => { e.poll = 1; }],
  ['R', /only usable during a bleed against you\./, e => { e.bleedMe = 1; }],
  ['R', /a vampire cannot play both <?([^<>.]*?)>? and (?:cards named )?<([^>]*)> during the same action\./, (e, m) => { e.excl = m[2]; }],
  ['K', /^\s*\d votes? \(titled\)\s*[:.]?/, () => { }],
  // ---- requisitos e textos sem efeito próprio
  [null, /[^.]*does not count as equipment[^.]*\./, () => { }],
  [null, /do not replace until (?:your (?:next )?(\w+) phase|(?:after )?(?:the|this) (?:current )?action|the end of the action)[.,]?/, (e, m) => { e.norep = m[1] || 'end'; }],
  [null, /do not replace as long as this card is in play[.,]?/, e => { e.nrp = 1; }],
  [null, /requires an? (?:ready )?([a-z ]*?) ?(?:vampire |anarch |minion |laibon )?with (?:a )?capacity (?:of )?(\d+) or more(?: \([^)]*\))?\./, (e, m) => { e.rc = +m[2]; const s = m[0].match(/camarilla|sabbat|anarch|independent|laibon/g); if (s) e.rs = s.join('|'); if (/titled/.test(m[1])) e.rt = ['titled']; }],
  [null, /requires an? (?:ready )?vampire with a city title\./, e => { e.rt = ['prince', 'baron', 'archbishop']; }],
  [null, /requires an? (?:ready )?infernal (?:vampire|minion)\./, e => { e.rinf = 1; }],
  [null, /requires a non-sterile (vampire|baron|prince)\./, (e, m) => { e.rns = 1; if (m[1] !== 'vampire') e.rt = [m[1]]; }],
  [null, /requires an? (?:ready )?black hand vampire\./, e => { e.rbh = 1; }],
  [null, /requires an? (?:ready )?(?:laibon)\./, e => { e.rs = 'laibon'; }],
  [null, /requires an? (?:ready )?magaji\./, e => { e.rt = ['magaji']; }],
  [null, /requires an? (?:ready )?((?:archbishop|bishop|priscus|cardinal|regent|prince|justicar|baron|primogen|inner circle(?: member)?)(?:(?:, or |, | or )(?:archbishop|bishop|priscus|cardinal|regent|prince|justicar|baron|primogen|inner circle(?: member)?))+)\./, (e, m) => { e.rt = m[1].replace(/ member/g, '').split(/, or |, | or /); }],
  [null, /only one [^.]*? (?:can|may) be played(?: or called)? (?:in a|per) game\./, e => { e.g1 = 1; }],
  [null, /only one [^.]*? (?:can|may) be played(?: at superior)? each turn\./, e => { e.oneT = e.one = 1; }],
  [null, /a (?:vampire|minion|methuselah) (?:can|may) play only one [^.]*? each turn\./, e => { e.oneT = e.one = 1; }],
  [null, /a (?:vampire|minion) (?:can|may) play only one [^.]*? between their unlock phases\./, e => { e.oneT = e.one = 1; }],
  [null, /a (?:vampire|minion|location|methuselah) (?:can|may) have only one [^.]*\./, e => { e.one1 = 1; }],
  [null, /more than one discipline can be used to play this card\./, e => { e.multi = 1; }],
  [null, /not usable during a bleed action[.,]?/, e => { e.noBleed = 1; }],
  [null, /only usable before range is (?:chosen|determined)(?: (?:on|during) the first round(?: of combat)?)[.,]?/, e => { e.pre = e.r1 = 1; }],
  [null, /only usable before range is chosen[.,]?/, e => { e.pre = 1; }],
  [null, /(?:only|not) usable on the first round of combat[.,]?/, (e, m) => { e[/not/.test(m[0]) ? 'r2' : 'r1'] = 1; }],
  [null, /only usable during a referendum(?:,? before (?:any )?votes and ballots are cast)?[.,]?/, e => { e.poll = 1; }],
  [null, /only usable during the polling step of a political action before votes and ballots are cast[.,]?/, e => { e.poll = 1; }],
  [null, /only usable when the action is announced[.,]?/, e => { e.ann = 1; }],
  [null, /only usable if this (?:vampire|anarch) is blocked,? before block resolution[.,]?/, e => { e.ifBlk = 1; }],
  [null, /only usable if (?:an ally or younger vampire|a younger vampire) attempts to block[.,]?/, e => { e.attempt = 1; e.bintY = e.bintY || 1; }],
  [null, /only usable when an ally or younger vampire is bleeding you,? after blocks are declined[.,]?/, e => { e.decl = 1; e.yng = 'ally'; }],
  // ---- locais e permanentes
  ['M', /this vampire gains 1 level of [a-z ]+ ?\[(\w{3})\][.,]?/, (e, m) => { e.disc = m[1]; e.on = 'mine'; e.perm = 1; }],
  ['M', /capacity increases by 1: the vampire is one generation older\.|cannot be (?:placed|put) on a vampire with superior [^.]*\./, () => { }],
  [null, /if (?:he|she|it|they|(?:the )?[a-z'’ ]+?) has (\d) or fewer life during your unlock phase, (?:he|she|it|they) gains 1 life(?: from the blood bank)?\./, (e, m) => { e.regen = +m[1]; }],
  [null, /(?:the )?[a-z'’ ]+? strikes with first strike\./, e => { e.fsH = 1; }],
  ['R', /with an optional maneuver in the resulting combat if this vampire successfully blocks[.,]/, e => { e.oMan = 1; }],
  ['A', /if the bleed is successful \(for 1 or more\), add 1 blood to a vampire in your uncontrolled region[.,]/, e => { e.onUnc = 1; }],
  [null, /you can lock (?:this|the) (?:card|location) to give an? (?:ready )?([a-zà-ú' ]+?) \+(\d) (stealth|intercept|bleed)[.,]/, (e, m) => { if (/ (?:you|controlled)/.test(m[1])) return false; (e.loc = e.loc || []).push({ k: BK[m[3]], n: +m[2], clan: m[1] }); }],
  [null, /during your influence phase, you can add (\d) blood to an? ([a-z' ]+?) in your uncontrolled region[.,]?/, (e, m) => { e.unc = { n: +m[1], clan: m[2] }; }],
  [null, /(vampires|anarchs|minions) controlled by (?:another|other) methuselahs? (?:can|may) steal this (?:card|location) as a (?:\+(\d) stealth )?\(d\) action\./, (e, m) => { e.stealAct = { who: m[1], st: +(m[2] || 0) }; }],
  [null, /(?:any )?vampires? (?:can|may) call a referendum to burn this card as a \+1 stealth political action\./, e => { e.polBurn = 1; }],
  [null, /you can burn only 1 pool each turn with [^.]*\./, e => { e.dr1 = 1; }],
  [null, /(?:[a-z'’]+ ){1,4}cannot block vampires\./, e => { e.nbV = 1; }],
  [null, /(?:[a-z'’]+ ){0,4}is immune to non-aggravated damage\./, e => { e.immN = 1; }],
  // ---- ações
  ['A', /this acting (?:minion|vampire) gets (?:1|an) optional (maneuver|press)(?:, only usable to continue combat,)? during that combat[.,]?/, (e, m) => { e[m[1] === 'press' ? 'oPress' : 'oMan'] = 1; }],
  ['A', /\(d\) enter combat with a locked minion[.,]/, e => { e.act = { t: 'fight', who: 'locked minion', scope: '' }; }],
  ['A', /\(d\) enter combat with a vampire who has 3 or fewer blood or with a locked minion[.,]/, e => { e.act = { t: 'fight', who: 'weak', scope: '' }; }],
  ['A', /the opposing minion cannot strike: combat ends during the first round of that combat[.,]?/, e => { e.noCE = 1; }],
  ['A', /\(d\) burn a location and burn (\d) pool from its controller[.,]/, (e, m) => { e.act = { t: 'burn', what: 'location', pool: +m[1] }; }],
  ['A', /\(d\) steal (\d) pool from another methuselah[.,]/, (e, m) => { e.act = { t: 'stealPool', n: +m[1] }; }],
  ['A', /\(d\) bleed any methuselah[.,]/, e => { e.act = { t: 'bleed', n: 0, any: 1 }; }],
  ['A', /(?:, )?the bleed is with \+(\d) bleed[.,]/, (e, m) => { e.act = { ...(e.act || { t: 'bleed' }), n: +m[1] }; }],
  ['A', /as above,? (?:with|but with) \+(\d) bleed[.,]/, (e, m) => { e.act = { ...e.act, n: +m[1] }; }],
  ['A', /\bgain (\d) pool if the bleed is successful(?: \(for 1 or more\))?[.,]/, (e, m) => { e.onPool = +m[1]; }],
  ['A', /if the bleed is successful(?: \(for 1 or more\))?, (?:you )?gain (\d) pool[.,]/, (e, m) => { e.onPool = +m[1]; }],
  ['A', /unlock this (?:anarch|vampire) if the bleed is successful[.,]|if the bleed is successful, this vampire unlocks[.,]/, e => { e.onUnl = 1; }],
  ['A', /if the bleed is successful, draw (two|\d) cards \(discard afterward\)[.,]/, (e, m) => { e.onDraw = num(m[1]); }],
  ['A', /if the bleed is successful, you can lock a minion controlled by the target methuselah[.,]/, e => { e.onLock = 1; }],
  ['A', /if the bleed is successful, add 1 blood to a vampire in your uncontrolled region[.,]/, e => { e.onUnc = 1; }],
  ['A', /put 1 corruption counter on a minion controlled by the target methuselah if the bleed is successful(?: \(for 1 or more\))?[.,]/, e => { e.onCor = 1; }],
  ['A', /and unlock (?:them|this vampire)[.,]/, e => { e.unlA = 1; }],
  // ---- modificadores
  [null, /(?:non-zombie )?allies cannot block this action[.,]?/, (e, m) => { e.nbAl = 1; e.ann = e.ann || 1; }],
  ['AM', /vampires must burn (\d) blood to attempt to block this action[.,]?/, (e, m) => { e.bb = +m[1]; e.ann = e.ann || 1; }],
  ['AM', /choose a titled vampire or a younger vampire\. the chosen vampire cannot block this action[.,]/, e => { e.noOne = 'ty'; }],
  ['AM', /choose a younger vampire\. the chosen vampire cannot block this action[.,]/, e => { e.noOne = 'y'; }],
  ['AM', /choose any vampire[.,]/, e => { e.noOne = 'any'; }],
  ['AM', /\+(\d) bleed \(limited\), or \+(\d) stealth and \+\d bleed \(limited\)[.,]?/, (e, m) => { e.bl = +m[1]; e.st = +m[2]; e.lim = 1; }],
  ['AM', /\+(\d) bleed that does not count against the limit[.,]?/, (e, m) => { e.bl = +m[1]; delete e.lim; }],
  ['AM', /(?:and )?(?:if this action is blocked, )?this (?:anarch|vampire) can strike: combat ends during the first round of the resulting combat(?: if they are blocked)?[.,]/, e => { e.ceF = 1; }],
  // ---- reações e combate
  ['R', /this vampire burns (\d) blood to unlock[.,]/, (e, m) => { e.unl = 1; e.extra = +m[1]; }],
  ['R', /lock this vampire to reduce a bleed against you to 0\.(?: \([^)]*\))?/, e => { e.reduce = 99; e.redLock = 1; }],
  ['C', /^(.*)additional strike that does not count against the limit[.,]?/, (e) => { e.addl = 1; e.nolim = 1; }],
  ['C', /strike: ranged; destroy equipment with first strike[.,]/, e => { e.strike = { breakW: 1, r: 1, fs: 1 }; }],
  ['C', /maneuver, and this vampire can prevent (\d) damage later this round[.,]/, (e, m) => { e.man = 1; e.pvR = +m[1]; }],
  ['C', /prevent all aggravated damage from the opposing minion's strike[.,]/, e => { e.prev = 99; }],
  ['C', /burn (\d) blood to make the damage from this vampire's hand strikes aggravated this round[.,]/, (e, m) => { e.aggH = 1; e.extra = +m[1]; e.pre = 1; }],
  // ---- habilidades de vampiros
  ['K', /(?:while|if) (?!no )[^,.]{1,40}? is ready(?:,? (?:at the start of|during) your [a-z]+ phase)?, (?=you get)/, () => { }],
  ['K', /you get two master phase actions(?: \(instead of one\))?(?: each master phase)?/, e => { addB(e, 'mpa', 1); }],
  ['K', /[^.,]*? gets ([+-]\d) (intercept|stealth|bleed) during (bleed|undirected|directed) actions[.,]/, (e, m) => { const n = +m[1], k = BK[m[2]], w = m[3]; (e.cnd = e.cnd || []).push({ k, n, f: (g, x, a) => a && (w === 'bleed' ? a.k === 'bleed' : !!a.dir === (w === 'directed')) }); }],
  ['K', /while you have (\d+) or fewer pool, [^.,]*? gets ([+-]\d) (intercept|stealth|bleed|strength)[.,]/, (e, m) => { (e.cnd = e.cnd || []).push({ k: BK[m[3]], n: +m[2], f: (g, x) => x.ctrl.pool <= +m[1] }); }],
  ['K', /while your prey has (\d+) or fewer pool, [^.,]*? gets \+1 vote and \+1 bleed[.,]/, (e, m) => { const f = (g, x) => g.next(x.ctrl).pool <= +m[1]; (e.cnd = e.cnd || []).push({ k: 'bleed', n: 1, f }, { k: 'votes', n: 1, f }); }],
  ['K', /(animals|wraiths|ghouls|zombies) \(allies and retainers\) cost [^.]*? (?:-|−)?(\d)(?: fewer| less)? blood or pool[.,]/, (e, m) => { const w = new RegExp('\\b' + m[1].slice(0, -1) + '\\b', 'i'); (e.dc = e.dc || []).push({ n: +m[2], f: c => /Ally|Retainer/.test(c.ty.join()) && w.test(c.x) }); }],
  ['K', /cards requiring [a-z ]+? \[(\w{3})\] cost [^.]*? (?:-|−)?(\d)(?: fewer| less)? blood[.,]|\[(\w{3})\] cards cost [^.]*? (\d) (?:fewer|less) blood[.,]/, (e, m) => { const d = m[1] || m[3]; (e.dc = e.dc || []).push({ bo: 1, n: +(m[2] || m[4]), f: c => c.dr.includes(d) || c.modes?.some(r => r.req.some(q => q[0] === d)) }); }],
  ['K', /combat cards cost [^.]*? (?:-)?(\d)(?: fewer| less)? blood[.,]/, (e, m) => { (e.dc = e.dc || []).push({ bo: 1, n: +m[1], f: c => c.ty.includes('Combat') }); }],
  ['K', /younger ([a-z' ]*?)(?:vampires )?cannot block [^.]*[.,]/, (e, m) => { const cl = m[1].trim(); e.nb = (g, b, a) => !b.ally && b.c.cap < a.m.c.cap && (!cl || norm(b.c.clan) === norm(cl)); }],
  ['K', /allies cannot block (?:him|her|them|[a-z]+)[.,]/, e => { e.nb = (g, b) => b.ally; }],
  ['K', /vampires must burn (\d) blood to attempt to block [^.]*[.,]/, (e, m) => { e.sc = { ...(e.sc || {}), bcost: (g, b) => (b.ally ? 0 : +m[1]) }; }],
  ['K', /[^.]*?can attempt to block|may attempt to block a vampire controlled by another methuselah, ignoring[^.]*\./, () => false],
  ['K', /cannot have or use equipment\./, e => { e.noEqp = 1; }],
  ['K', /[^.]*? gets ([+-]\d|one additional) (?:additional )?(vote|ballot)s?(?: during each political action)?[.,]/, (e, m) => { if (/\b(while|if|when|against|during)\b/.test(m[0].replace('during each political action', ''))) return false; addB(e, 'votes', /one/.test(m[1]) ? 1 : +m[1]); }],
  ['K', /once each combat, [^.]*? can prevent (\d) damage from an opposing minion's strike[.,]|[^.]*? may prevent one damage each combat[.,]/, (e, m) => { e.pcomb = +(m[1] || 1); }],
  // ---- quando pode ser usada
  [null, /(?:during an action(?: directed at you(?: \(or a card you control\))?)?, )?(?:you can )?lock (?:this card |this location )?to give an? (?:ready )?([a-z' ]+?)(?: you control)? \+(\d) (stealth|intercept) or \+(\d) (stealth|intercept)[.,]?/, (e, m) => { e.loc = [...(e.loc || []), { k: BK[m[3]], n: +m[2], clan: m[1] }, { k: BK[m[5]], n: +m[4], clan: m[1] }]; }],
  [null, /lock to give an? ([a-z' ]+?) you control \+(\d) (stealth|intercept|bleed)[.,]?/, (e, m) => { (e.loc = e.loc || []).push({ k: BK[m[3]], n: +m[2], clan: m[1] }); }],
  [null, /during your unlock phase, a ready (?!vampire you)([a-z ]+?) you control can gain (\d) blood[.,]?/, (e, m) => { e.hg = +m[2]; e.hgc = m[1].replace(/ vampire$/, ''); }],
  [null, /lock during your influence phase to add (\d) blood to an? ([a-z' ]+?) in your uncontrolled region[.,]?/, (e, m) => { e.unc = { n: +m[1], clan: m[2] }; }],
  [null, /the blocking minion cannot attempt to block this action again[.,]?/, () => { }],
  [null, /,? ?even if stealth is not yet needed[.,]?/, () => { }],
  [null, /only usable to get to (close|long) range[.,]?/, (e, m) => { e.manTo = m[1]; }],
  [null, /not usable during the first round(?: of combat)?[.,]?/, e => { e.r2 = 1; }],
  [null, /if this minion is an ally, they do not unlock as normal during their next unlock phase[.,]?/, () => { }],
  [null, /with an additional \+(\d) intercept if (?:this [a-z]+|the acting minion) is titled[.,]?/, (e, m) => { e[/acting/.test(m[0]) ? 'intAT' : 'intT'] = +m[1]; }],
  [null, /this vampire gets a strength of (\d) this combat[.,]?/, (e, m) => { e.setStr = +m[1]; e.pre = 1; }],
  [null, /only usable if a younger vampire is bleeding you,? after blocks are declined[.,]?/, e => { e.decl = 1; e.yng = 1; }],
  [null, /the acting vampire can be the same age or older[.,]?/, e => { delete e.yng; }],
  [null, /only usable if a minion is bleeding you and the bleed amount is (\d) or more,? after blocks are declined[.,]? ?burn the acting minion[^.]*\.?(?: the action is not successful[.,]?)?/, (e, m) => { e.archon = +m[1]; e.oot = 1; }],
  [null, /cancel the referendum[.,]? if a political action card was played[^.]*\.(?: minions controlled by[^.]*\.)?/, e => { e.delay = 1; }],
  [null, /each methuselah not controlling a ready anarch burns (\d) pool during their unlock phase[.,]?/, (e, m) => { e.revolt = +m[1]; }],
  [null, /a methuselah not controlling a ready anarch burns (\d) pool during their unlock phase[.,]?/, (e, m) => { e.revolt = +m[1]; e.perm = 1; }],
  [null, /after a ready minion is burned or sent to torpor, their controller burns (\d) pool[.,]?/, (e, m) => { e.tension = +m[1]; e.perm = 1; }],
  ['P', /choose up to two minions\. successful referendum means the chosen minions cannot [^.]*this turn[.,]?/, e => { e.pol = { t: 'exp' }; }],
  ['P', /choose a ready younger vampire\. successful referendum means the chosen vampire is moved to[^.]*\.[^.]*\./, e => { e.pol = { t: 'banish' }; }],
  [null, /gets? (\d|an?) optional additional strike \(limited\) each combat[.,]?/, (e) => { e.oAddl = 1; }],
  [null, /(?:[a-z'’-]+ )?gets (\d) press \(mandatory\) each combat, only usable to continue combat[.,]?/, e => { e.oPress = 1; }],
  [null, /can burn (\d) blood to get \+(\d) stealth or \+(\d) bleed[.,]?/, (e, m) => { e.pay = [{ k: 'st', n: +m[2], c: +m[1] }, { k: 'bleed', n: +m[3], c: +m[1] }]; }],
  [null, /can lock a titled vampire controlled by another methuselah as a \+1 stealth \(d\) action that costs 1 blood[.,]?/, () => false],
  [null, /only usable during a bleed action directed at you[.,]?/, e => { e.bleedMe = 1; }],
  [null, /only usable during a bleed action[.,]?/, e => { e.onlyBleed = 1; }],
  [null, /only usable during the polling step of (?:a political action|any referendum|a referendum)[.,]?/, e => { e.poll = 1; }],
  [null, /only usable by a (?:locked|tapped) ([a-z ]+?)(?: during (a bleed action|an action) directed at you(?: \(or a card you control\))?)?(?: who has blocked, after block resolution)?[.,]/, (e, m) => { if (/who has blocked/.test(m[0])) { e.afterBlk = 1; return; } e.onlyLocked = 1; if (m[2]) e[m[2] === 'an action' ? 'dirMe' : 'bleedMe'] = 1; }],
  [null, /usable by a (?:locked|tapped) (?:vampire|minion)[.,]/, e => { e.okLocked = 1; }],
  [null, /only usable during an action directed at you(?: \(or a card you control\))?[.,]?/, e => { e.dirMe = 1; }],
  [null, /only usable (?:if|when) a minion is bleeding you,? after blocks are declined[.,]?/, e => { e.decl = 1; }],
  [null, /only usable if a minion controlled by your predator is acting[.,]?/, e => { e.predAct = 1; }],
  [null, /only usable as (?:the|an) action is announced[.,]?/, e => { e.ann = 1; }],
  [null, /only usable (?:if|when) a minion attempts to block[.,]?/, e => { e.attempt = 1; }],
  [null, /only usable (?:if|when) this minion is blocked,? before block resolution[.,]?/, e => { e.ifBlk = 1; }],
  [null, /only usable after resolution of a political action whose referendum passed[.,]?/, e => { e.after = 'pass'; }],
  [null, /only usable after resolution of a successful (?:directed )?action[.,]?/, e => { e.after = 'ok'; }],
  [null, /only usable after action resolution[.,]?/, e => { e.after = e.after || 'any'; }],
  [null, /only usable if the action (?:was|is) successful[.,]?/, e => { e.after = 'ok'; }],
  [null, /only usable if the action (?:was|is) blocked[.,]?/, e => { e.after = 'blk'; }],
  [null, /only usable by a ready [a-z ]+? other than the acting [a-z ]+[.,]?/, e => { e.other = 1; }],
  [null, /only usable before range is determined[.,]?/, e => { e.pre = 1; }],
  [null, /only usable at (close|long) range(?:,? before strikes are chosen)?[.,]?/, (e, m) => { e.range = m[1]; if (/before strikes/.test(m[0])) e.bstr = 1; }],
  [null, /only usable before strikes are chosen[.,]?/, e => { e.bstr = 1; }],
  [null, /only usable at the end of a round of combat[.,]?/, e => { e.eor = 1; }],
  [null, /not usable by a vampire being burned or going to torpor[.,]?/, () => { }],
  [null, /not usable during the first action in a minion phase[.,]?/, () => { }],
  [null, /only (?:one|1) [^.]*? (?:can|may) be played (?:each|per|during)[^.]*\./, e => { e.one = 1; }],
  [null, /(?:a|each) (?:vampire|minion) (?:can|may) play only one [^.]*\./, e => { e.one = 1; }],
  [null, /[^.]* and cards named <[^>]*> cannot both be played[^.]*\./, () => { }],
  [null, /do not replace until (?:your next (\w+) phase|the end of the action|the end of (?:this|the) combat|after combat)[.,]?/, (e, m) => { e.norep = m[1] || 'end'; }],
  [null, /requires an? (?:ready )?((?:titled )?(?:camarilla |sabbat |anarch |independent )?(?:titled )?)(primogen|prince|justicar|baron|archbishop|bishop|cardinal|regent|priscus|inner circle(?: member)?|vampire|anarch|minion)?(?: or (primogen|prince|justicar|baron|archbishop|bishop|cardinal|inner circle(?: member)?))?\./, (e, m) => {
    const t = [m[2], m[3]].filter(Boolean).map(x => x.replace(' member', '')); e.rt = t.filter(x => !/vampire|anarch|minion/.test(x)); if (/titled/.test(m[1])) e.rt = ['titled'];
    const s = (m[0].match(/camarilla|sabbat|anarch|independent/) || [])[0]; if (s) e.rs = s; if (!e.rt.length) delete e.rt;
  }],
  // ---- modificadores com habilidade de travar/pagar
  [null, /(?:during an action(?: directed at you(?: \(or a card you control\))?)?, )?you can lock (?:this|the) (?:card|location) to give an? (?:ready )?([a-zà-ú' ]+?) you control (?:an additional )?\+(\d) (stealth|intercept|bleed)(?:(?:,)? even if stealth is not yet needed)?[.,;]?/, (e, m) => { (e.loc = e.loc || []).push({ k: BK[m[3]], n: +m[2], clan: m[1] }); }],
  [null, /you can lock (?:this|the) (?:card|location) as an? ([a-z' ]+?) you control announces an undirected action to give that vampire \+(\d) stealth(?:, even if stealth is not yet needed)?[.,]?/, (e, m) => { (e.loc = e.loc || []).push({ k: 'st', n: +m[2], clan: m[1], und: 1 }); }],
  [null, /you can lock (?:this|the) (?:card|location) during the polling step of (?:any|a) (?:referendum|political action) to get \+(\d) votes?[.,]?/, (e, m) => { (e.loc = e.loc || []).push({ k: 'votes', n: +m[1] }); }],
  [null, /(?:you can lock (?:this|the) (?:card|location) during the polling step of a political action|during the polling step of a political action, you can lock (?:this|the) (?:card|location)) to give each ([a-z' ]+?) you control \+(\d) votes?[.,]?/, (e, m) => { (e.loc = e.loc || []).push({ k: 'votes', n: +m[2], each: m[1] }); }],
  [null, /(?:you can lock (?:this|the) (?:card|location) during your influence phase|during your influence phase, you can lock (?:this|the) (?:card|location)) to add (\d) blood to an? ([a-z' ]+?) in your uncontrolled region[.,]?/, (e, m) => { e.unc = { n: +m[1], clan: m[2] }; }],
  [null, /(?:during your influence phase, )?you can lock (?:this|the) (?:card|location)(?: during your influence phase)? to get \+(\d) transfers?[.,]?/, (e, m) => { e.lockTrans = +m[1]; }],
  [null, /you can lock (?:this|the) (?:card|location) to discard a card(?: \(draw up afterward\))?[.,]?/, e => { e.lockDisc = 1; }],
  [null, /during your unlock phase, a ready vampire you control (with no blood )?can gain (\d) blood[.,]?/, (e, m) => { e.hg = +m[2]; if (m[1]) e.hg0 = 1; }],
  [null, /a vampire can gain blood from only one hunting ground each turn[.,]?/, () => { }],
  [null, /(?:once each (?:action|turn|combat|round)[a-z ]*, |during an action, |if [a-z ]+? is ready, )?(?:[a-z0-9'’,.àáâãéêíóôõúüñç-]+ ){1,4}?(?:can|may) burn (\d|a|an) blood (?:during an action )?to get \+(\d) (stealth|intercept|bleed)(?: for the current action)?[.,]/, (e, m) => { e.pay = [...(e.pay || []), { k: BK[m[3]], n: +m[2], c: num(m[1]) }]; }],
  [null, /(?:any |other |titled )?(minions?|vampires?|[a-z]+ vampires) (?:can|may) (burn|steal) this (?:card|location|equipment) as a (?:\+(\d) stealth )?\(d\) action(?: that costs (\d) (?:blood|pool))?[^.;]*[.;]/, (e, m) => { e[m[2] + 'Act'] = { who: m[1], st: +(m[3] || 0) }; }],
  // ---- reações
  [null, /(?:this|the chosen) (?:vampire|minion|reacting vampire) wakes(?: \([^)]*\))?(?: and attempts to block)?[.,]?/, e => { e.wake = 1; }],
  [null, /(lock this reacting (?:vampire|minion)\. )?change the target of the bleed to another methuselah(?: other than the acting (?:minion|vampire)'s controller)?(?: \([^)]*\))?[.,]?/, (e, m) => { e.bounce = 1; e.bounceLock = m[1] ? 1 : 0; }],
  [null, /,? ?but do not lock this (?:reacting )?vampire[.,]?/, e => { e.bounceLock = 0; }],
  [null, /reduce (?:the|a) bleed(?: amount)?(?: against you)? by (\d)(?: or this vampire gains \+(\d) votes against the referendum)?[.,]?/, (e, m) => { e.reduce = +m[1]; e.decl2 = 1; }],
  [null, /this (?:primogen|vampire|minion) (?:burns (\d) blood to unlock|unlocks) and attempts? to block(?: with \+(\d) intercept(?:, even if intercept is not yet needed)?)?[.,]?/, (e, m) => { e.unl = 1; e.wake = 1; e.extra = +(m[1] || 0); if (m[2]) e.int = +m[2]; }],
  [null, /if this vampire blocks, they can burn 1 blood to unlock after block resolution[.,]?/, e => { e.reUnl = 1; }],
  // ---- ações
  ['A', /search your library for an equipment card and equip this vampire with it(?: \([^)]*\))?[.,]?/, e => { e.act = { t: 'search' }; }],
  ['A', /\(d\) bleed(?: your prey)?(?: with \+(\d) bleed)?[.,]?/, (e, m) => { e.act = { t: 'bleed', n: +(m[1] || 0) }; }],
  ['A', /bleed (?:your prey )?with \+(\d) bleed[.,]?/, (e, m) => { e.act = { t: 'bleed', n: +m[1] }; }],
  [null, /\(d\) (?:this vampire )?enters? combat with (and lock )?(?:an? |any )?(?:ready )?(younger vampire|minion or retainer|minion|vampire|ally)(?: controlled by (your prey|your predator or prey|another methuselah))?[.,]?/, (e, m) => { e.act = { t: 'fight', who: m[2], lock: m[1] ? 1 : 0, scope: m[3] || '' }; }],
  ['A', /the target vampire is considered the acting minion during that combat[.,]?/, e => { e.act.rev = 1; }],
  ['A', /add (\d) blood to an? (younger |)(?:vampire|[a-z' ]+?) in your uncontrolled region[.,]?/, (e, m) => { e.act = { t: 'unc', n: +m[1], y: !!m[2] }; }],
  ['A', /\(d\) (burn|steal) an? (location|equipment)[a-z' ]*?(?: controlled by (?:your prey|another methuselah))?[.,]/, (e, m) => { e.act = { t: m[1], what: m[2] }; }],
  ['A', /\(d\) (?:your prey burns|burn) (\d) pool[.,]?/, (e, m) => { e.act = { t: 'drain', n: +m[1] }; }],
  ['A', /\(d\) look at your prey's hand and discard (?:one card|up to (\w+) cards) of your choice from it[.,]?/, (e, m) => { e.act = { t: 'peek', n: m[1] ? num(m[1]) : 1 }; }],
  ['A', /(?:this vampire gains|gain) (\d) blood[.,]?/, (e, m) => { e.act = e.act || { t: 'gain', n: +m[1] }; }],
  ['A', /(?:you )?gain (\d) pool[.,]?/, (e, m) => { e.act = e.act || { t: 'pool', n: +m[1] }; }],
  [null, /if the bleed is successful \(for 1 or more\), the target methuselah discards (\d|a) cards?(?: of their choice| at random)?[.,]?/, (e, m) => { e.bleedDisc = num(m[1]); }],
  ['A', /put this card on this vampire(?: with (\d) counters?)?[.,]/, e => { e.act = e.act || { t: 'self' }; e.perm = 1; }],
  // ---- modificadores de ação
  [null, /with an additional \+(\d) bleed if this vampire is ([a-z ]+?)(?= \(limited\)|[.,])/, (e, m) => { e.blClan = [m[2], +m[1]]; }],
  ['AM', /\+(\d) bleed if the target methuselah has (\d+) or fewer pool/, (e, m) => { e.bl = +m[1]; e.maxPool = +m[2]; }],
  ['AM', /the acting (?:minion|camarilla vampire|vampire) gets \+(\d) stealth[.,]?/, (e, m) => { e.st = +m[1]; }],
  ['AM', /the (?:blocking minion|minion attempting to block) gets -(\d) intercept[.,]?/, (e, m) => { e.bint = +m[1]; }],
  ['AM', /allies and younger vampires get -(\d) intercept[.,]?/, (e, m) => { e.bintY = +m[1]; e.bint = +m[1]; }],
  ['AM', /(?:burn (\d) blood to have that attempt fail|that attempt fails|the block attempt fails)[;.,]?(?: the blocking minion cannot attempt to block this action again[.,]?)?/, (e, m) => { e.fail = 1; e.extra = +(m[1] || 0); e.attempt = 1; delete e.bint; }],
  ['AM', /minions who attempt to block this action and fail become locked before action resolution[.,]?/, e => { e.lockFail = 1; }],
  ['AM', /vampires cannot block this action[.,]?/, e => { e.noV = 1; e.ann = e.ann || 2; }],
  ['AM', /(?:choose a (?:locked|ready|younger)? ?vampire\. )the chosen vampire cannot block this action[.,]?/, e => { e.noOne = 'any'; }],
  ['AM', /(?:but )?this vampire takes (\d) unpreventable environmental aggravated damage(?: after action resolution)?[.,]?/, (e, m) => { e.selfAgg = +m[1]; }],
  ['AM', /(?:if this action is blocked, )?lock the blocking minion and end the action before block resolution[.,]?/, e => { e.mirror = 1; }],
  ['AM', /the action ends(?: \(unsuccessfully\))?[.,]?/, e => { e.endAct = 1; }],
  ['AM', /this minion cannot perform the same action again this turn[.,]?/, () => { }],
  ['AM', /this vampire gains 1 blood for each vote by which the referendum passed[.,]?/, e => { e.capt = 1; }],
  ['AM', /,? ?but move up to (\d) of those blood to your pool instead of this vampire[.,]?/, (e, m) => { e.captPool = +m[1]; }],
  [null, /unlock (?:this|the) (?:acting |reacting )?(?:vampire|minion)(?: before combat ends)?[.,]?/, e => { e.unl = 1; }],
  // ---- combate
  ['C', /strike: dodge or strike: hand strike at \+(\d) damage[.,]?/, (e, m) => { e.strike = { hand: +m[1] }; e.strike2 = { dodge: 1 }; }],
  ['C', /with (\d) additional strike: hand strike at \+(\d) damage/, (e, m) => { e.addl = +m[1]; e.addlStrike = { hand: +m[2] }; }],
  [null, /with (\d) additional strikes?/, (e, m) => { e.addl = +m[1]; }],
  ['C', /^\s*(?:(\d) )?additional strikes?/, (e, m) => { e.addl = +(m[1] || 1); }],
  [null, /strike: send the opposing vampire to torpor or burn the opposing ally[.,]?/, e => { e.strike = { ko: 1 }; }],
  ['C', /strike: hand strike(?: at \+(\d) (?:aggravated )?damage)?/, (e, m) => { e.strike = { hand: +(m[1] || 0), agg: /aggravated/.test(m[0]) ? 1 : 0 }; }],
  [null, /strike(?:, ranged)?: steal (\d) blood(?: or life)?(?: \(becoming blood\))?/, (e, m) => { e.strike = { steal: +m[1], r: /ranged/.test(m[0]) ? 1 : 0 }; }],
  [null, /strike(?:, ranged)?: strength( ?[+-] ?\d)? ?(r)?( aggravated)?(?: damage)?/, (e, m) => { e.strike = { hand: m[1] ? +m[1].replace(/ /g, '') : 0, r: m[2] || /ranged/.test(m[0]) ? 1 : 0, agg: m[3] ? 1 : 0, wpn: 1 }; }],
  [null, /strike(?:, ranged)?: (\d)(r)?( unpreventable)?( aggravated)? damage(?: on the opposing minion and \d+r? damage on all retainers on the opposing minion)?/, (e, m) => { e.strike = { dmg: +m[1], r: m[2] || /ranged/.test(m[0]) ? 1 : 0, agg: m[4] ? 1 : 0, unp: m[3] ? 1 : 0 }; }],
  ['CETLK', /(?:once each combat, )?(?:[a-z'’, -]+ )?(?:can |may )?strike: dodge/, (e) => { if (e.strike && !e.strike.ce) e.strike2 = { dodge: 1 }; else e.strike = { dodge: 1 }; }],
  ['CETLK', /(?:(?:once each combat, )?[a-z'’, -]+ )?(?:can burn (\d) blood to |can )?strike: combat ends/, (e, m) => { e.strike = { ce: 1, c: +(m[1] || 0) }; }],
  ['C', /strike: (?:destroy|burn) (?:an? |one )?(?:weapon|equipment)[^.]*/, e => { e.strike = { breakW: 1 }; }],
  [null, /(?:and |with )?first strike/, e => { if (e.strike) e.strike = { ...e.strike, fs: 1 }; }],
  ['C', /strikes that are not hand strikes cannot be used this round(?: \(by either combatant\))?[.,]?/, e => { e.grap = 1; e.bstr = 1; }],
  ['C', /if another round of combat occurs, that round is at close range(?: \([^)]*\))?[.,]?/, e => { e.keep = 1; }],
  [null, /,? ?with (?:1|an) optional (maneuver|press)(?: (?:each|during (?:the resulting|the first round of|this)) ?[a-z ]*)?(?: if this vampire blocks)?[.,]?/, (e, m) => { e[m[1] === 'press' ? 'oPress' : 'oMan'] = 1; }],
  [null, /(?:[a-z'’, ]+ )?(?:gets?|has) (?:1|an) optional (maneuver|press)(?: and (?:1|an) optional (press))?(?: each combat| (?:during|on) the first round of combat)?[.,]/, (e, m) => { e[m[1] === 'press' ? 'oPress' : 'oMan'] = 1; if (m[2]) e.oPress = 1; }],
  ['C', /prevent x(\+(\d))? damage[.,]?/, (e, m) => { e.prevX = +(m[2] || 0); }],
  ['C', /burn (\d) blood to prevent all damage from the opposing minion's strikes this round[.,]?/, (e, m) => { e.prev = 99; e.extra = +m[1]; e.prevRound = 1; }],
  ['C', /prevent all (?:non-aggravated )?damage[^.]*[.,]?/, e => { e.prev = 99; }],
  ['C', /prevent (?:up to )?(\d) (?:non-aggravated )?damage(?: from the opposing minion's strikes?)?[.,]?/, (e, m) => { e.prev = +m[1]; }],
  [null, /(?:once each combat, )?(?:[a-z'’, ]+ )?(?:can|may) prevent (\d) damage(?: each combat| during the first round of the resulting combat if they block)?(?: from gun strikes or 1 damage from any other source)?[.,]?/, (e, m) => { e.pcomb = +(/gun strikes/.test(m[0]) ? 1 : m[1]); }],
  ['C', /this combat, the opposing minion takes (\d)r environmental damage each round during normal strike resolution[.,]?/, (e, m) => { e.env = +m[1]; }],
  ['C', /,? ?but for (\d)r environmental damage[.,]?/, (e, m) => { e.env = +m[1]; }],
  ['T', /[a-z' ]+ inflicts (\d)r damage on the opposing minion each round of combat during normal strike resolution[.,]?/, (e, m) => { e.renv = +m[1]; }],
  [null, /(?:the )?damage from (?:[a-z'’ ]+?) hand strikes is aggravated(?: this (?:round|combat))?[.,]?/, e => { e.aggH = 1; }],
  ['C', /this vampire's hand (?:strikes|damage) (?:inflicts?|deals?|is|are) aggravated(?: damage)?(?: (?:this|for the) [a-z ]+)?[.,]?/, e => { e.aggH = 1; }],
  ['C', /(?:for (?:this|the remainder of) (?:round|combat)|this (?:round|combat))?,? ?this vampire gets \+(\d) strength(?: (?:for|until|this)[a-z ]*)?[.,]?/, (e, m) => { e.str = +m[1]; e.rnd = /round/.test(m[0]) ? 1 : 0; }],
  ['C', /\+(\d) strength(?: (?:this|for)[a-z ]*)?[.,]?/, (e, m) => { e.str = +m[1]; e.rnd = /round/.test(m[0]) ? 1 : 0; }],
  ['C', /this vampire gains blood equal to the amount of blood lost by the opposing vampire to damage this round[.,]?/, e => { e.taste = 1; }],
  ['C', /this vampire gains (\d) blood[.,]?/, (e, m) => { e.cgain = +m[1]; }],
  ['C', /\bpress, or maneuver/, e => { e.press = 'any'; e.man = 1; }],
  ['C', /\bmaneuver or press/, e => { e.press = 'any'; e.man = 1; }],
  ['C', /\bpress(?:, only usable to (continue|end) combat)?[.,]?/, (e, m) => { e.press = m[1] === 'continue' ? 'cont' : m[1] || 'any'; }],
  ['C', /\bmaneuver(?: to (long|close) range)?[.,]?/, (e, m) => { e.man = 1; }],
  // ---- mestres e permanentes
  ['M', /^\s*(?:do not replace[^.]*\. )?lock a minion[.,]?/, e => { e.minst = { t: 'lock' }; }],
  ['M', /out-of-turn[.,]?/, e => { e.oot = 1; }],
  ['M', /cancel a master card as it is played by another methuselah, and its cost is not paid[.,]?/, e => { e.sudden = 1; }],
  ['M', /add (\d) blood to a ready vampire(?: you control)?[.,]?/, (e, m) => { e.minst = { t: 'blood', n: +m[1] }; }],
  ['M', /(?:you )?gain (\d) pool[.,]?/, (e, m) => { e.minst = e.minst || { t: 'pool', n: +m[1] }; }],
  ['M', /put this card on an? (ready |)(vampire|minion|[a-z ]+?)( you control)?(?: with [^.]*)?[.,]/, (e, m) => { e.on = m[3] ? 'mine' : 'any'; e.perm = 1; }],
  ['M', /this vampire gets \+1 level of [a-z ]+\[(\w{3})\] and \+1 capacity[.,]?/, (e, m) => { e.disc = m[1]; e.on = 'mine'; e.perm = 1; }],
  ['M', /cannot be put on a vampire with superior [^.]*\./, () => { }],
  [null, /this (?:minion|vampire) cannot block[.,]?/, e => { e.noBlk = 1; }],
  ['M', /put this card in play(?: with (\d) counters?)?[.,]?/, (e, m) => { e.perm = 1; e.start = +(m[1] || 0); }],
  ['A', /put this card in play(?: with (\d) counters?)?[.,]?/, (e, m) => { e.act = e.act || { t: 'play' }; e.perm = 1; e.start = +(m[1] || 0); }],
  ['AM', /during your unlock phase, your prey burns (\d) pool[.,]?/, (e, m) => { e.drain = +m[1]; }],
  [null, /during your unlock phase, your prey burns (\d) pool[.,]?/, (e, m) => { e.drain = +m[1]; }],
  [null, /during your unlock phase, you gain (\d) pool[.,]?/, (e, m) => { e.income = +m[1]; }],
  // ---- política
  ['P', /allocate (\d) points among (?:two|one|2|1) or more methuselahs[.,]?/, (e, m) => { e.pol = { t: 'alloc', n: +m[1], min: /two|2/.test(m[0]) ? 2 : 1 }; }],
  ['P', /(?:successful referendum means |(?:,|and) )?each methuselah burns 1 pool for each point allocated(?: to them)?[.,]?/, e => { e.pol = e.pol || { t: 'alloc', n: 3, min: 2 }; }],
  ['P', /choose a clan\. successful referendum means each methuselah gains 1 pool for each vampire of the chosen clan they control[.,]?/, e => { e.pol = { t: 'boon' }; }],
  ['P', /successful referendum means each methuselah (burns|gains) (\d) pool for each (minion|ready vampire|vampire|ally|location|titled vampire)[a-z ]*?(?: they control)?[.,]/, (e, m) => { e.pol = { t: 'per', s: m[1] === 'burns' ? -1 : 1, n: +m[2], of: m[3] }; }],
  ['P', /successful referendum means each methuselah (burns|gains) (\d) pool[.,]/, (e, m) => { e.pol = { t: 'all', n: (m[1] === 'burns' ? -1 : 1) * m[2] }; }],
  ['P', /choose a ready ([a-z' ]+?)\. successful referendum means this card is put on the chosen [a-z' ]+? to represent the unique ([a-z]+) title of ([^.]+?)\./, (e, m) => { e.pol = { t: 'title', clan: m[1], title: (m[3].match(/justicar|prince|baron|archbishop|inner circle/) || ['justicar'])[0], key: m[3] }; e.perm = 1; }],
  ['P', /choose a ready ([a-z' ]+?)\. [^.]*title of prince of ([^.]+?)\./, (e, m) => { e.pol = { t: 'title', clan: m[1], title: 'prince', key: 'prince of ' + m[2] }; e.perm = 1; }],
  ['P', /in this referendum, each ready ([a-z' ]+?) gets \+(\d) votes?[.,]?/, (e, m) => { e.clanVote = [m[1], +m[2]]; }],
  // ---- habilidades próprias
  [null, /(?:[a-z0-9'’, àáâãéêíóôõúüñç-]+ )?(?:can|may) enter combat with (?:an?|any) (?:ready )?(ally or younger vampire|younger vampire|minion|vampire|ally)(?: controlled by (your prey|your predator or prey|your prey or predator|another methuselah))? as a (?:\+(\d) stealth )?\(d\) action[.,]?/, (e, m) => { e.fightAct = { st: +(m[3] || 0), who: m[1], scope: m[2] || '' }; }],
  ['L', /(\d|one|two|three)? ?(?:unique )?[a-z ]*? ?with (\d) life[.,]?/, (e, m) => { e.life = +m[2]; }],
  ['L', /(\d) strength, (\d) bleed[.,]?/, (e, m) => { e.s0 = +m[1]; e.b0 = +m[2]; }],
  ['TL', /as above, but [a-z0-9'’ ]+ has (\d) life(?: and (\d) strength)?[.,]?/, (e, m) => { e.life = +m[1]; if (m[2]) e.s0 = +m[2]; }],
  ['TL', /but [a-z0-9'’ ]+ has (\d) life(?: and (\d) strength)?[.,]?/, (e, m) => { e.life = +m[1]; if (m[2]) e.s0 = +m[2]; }],
  ['T', /[a-z ]*with (\d) life[.,]?/, (e, m) => { e.life = +m[1]; }],
  ['L', /this ally can perform actions the turn it is recruited[.,]?/, e => { e.haste = 1; }],
  [null, /(?:a|each) (?:minion|vampire) can have only one [^.]*\./, e => { e.one1 = 1; }],
  ['C', /this strike cannot be dodged[.,]?/, e => { if (e.strike) e.strike = { ...e.strike, nd: 1 }; }]
];
// Bônus contínuos (vampiros, equipamentos, lacaios, aliados, mestres ligados)
const BONUS = /(?:(?:the (?:bearer|employer)|this (?:vampire|minion|ally)|he|she|they|you|[a-z0-9'’àáâãéêíóôõúüñç-]+(?: [a-z0-9'’àáâãéêíóôõúüñç-]+){0,3}) (?:gets?|has|have) )?([+-]\d) (bleed|strength|stealth|intercept|hunt|hand size|transfers?|master phase action|discard phase action)( when hunting| (?:on|during) political actions| (?:on|during) undirected actions| during bleed actions directed at you| when bleeding| during actions directed at (?:you|their controller)| on (?:each of )?(?:his|her|their) actions)?(?= ?[.,]| and |$)/;
const SIMPLE = /\b(gets|non-unique|unique|location|hunting ground|haven|trifle|discipline|animal|vehicle|weapon: gun|weapon|melee weapon|gun|boon|title|frenzy|grapple|archetype|burn option|sterile|blood cursed|black hand|infernal|seraph|red list|flight|government|haqim's law|limited|also|as above|this vampire|and|is|but|with|damage|mortal|electronic|aye|orun|ghoul|zombie|wraith|\(d\)|strike|contract|aim|master|gehenna|inconnu|event)\b/g;
const STOP = new Set('a an the this that these they them it its he she his her their for or of to on in as at by x s r d n can may each any would be are was has have get also one only usable'.split(' '));

// Cartas cujo texto foge do padrão: efeito escrito à mão.
const HAND = {
  'Blood Doll': e => ({ perm: 1, on: 'mine', doll: 'master' }), 'Vessel': e => ({ perm: 1, on: 'mine', doll: 'unlock' }),
  'Villein': e => ({ minst: { t: 'tap', min: 2, max: 5 } }), 'Minion Tap': e => ({ minst: { t: 'tap', min: 1, max: 99 } }),
  'Smiling Jack, The Anarch': e => ({ ...e, perm: 1, jack: 1 }), 'Fame': e => ({ perm: 1, on: 'any', fame: 1 }),
  'Pentex™ Subversion': e => ({ ...e, perm: 1, on: 'any', noBlk: 1 }), 'Pentex(TM) Subversion': e => ({ ...e, perm: 1, on: 'any', noBlk: 1 }),
  'Anarch Troublemaker': e => ({ perm: 1, trouble: 1 }), 'The Coven': e => ({ perm: 1, coven: 1 }),
  'Dreams of the Sphinx': e => ({ perm: 1, dreams: 1 }), 'Wider View': e => ({ perm: 1, wider: 1 }),
  'Parity Shift': e => ({ ...e, pol: { t: 'parity' } }), "Camarilla's Iron Fist": e => ({ ...e, pol: { t: 'alloc', n: 5, min: 2, fist: 1 } }),
  'Family Gathering': e => ({ minst: { t: 'family' } }), 'Respected Representative': e => ({ perm: 1, on: 'mine', rep: 1 }),
  "The Sleeping Mind": e => e, 'Chantry': e => ({ ...e, perm: 1, chantry: 'Tremere' }), 'Visit from the Capuchin': e => ({ perm: 1, start: 4, capuchin: 1 }),
  'Guardian Angel': e => ({ perm: 1, on: 'mine', b: { intMe: 1 }, pcomb: 1 }), 'Creeping Sabotage': e => ({ ...e, act: { t: 'play' }, perm: 1, drain: 1 }),
  'Change of Target': e => ({ ifBlk: 1, unl: 1, endAct: 1 }), 'Haven Uncovered': e => ({ perm: 1, on: 'any', haven: 1 }),
  'Giant\'s Blood': e => ({ minst: { t: 'fill' } }), 'Information Highway': e => ({ perm: 1, b: { trans: 2 } }),
  'Shroud of Decay': e => e, 'Protected District': e => ({ ...e, rt: ['primogen'], reduce: 3, bleedMe: 1 }),
  'Second Tradition: Domain': e => e, 'Information Exchange': e => ({ ...e, pol: { t: 'alloc', n: 3, min: 1 } }),
  'Elysium: The Palace of Versailles': e => ({ perm: 1, loc: [{ k: 'votes', n: 1, each: 'titled' }] }),
  'Perfectionist': e => ({ perm: 1, on: 'mine', perfect: 1 }), 'War of Ages': e => ({ ...e, pol: { t: 'perm' }, perm: 1, drain: 1 }), 'Archon Investigation': e => ({ ...e, archon: e.archon || 3, oot: 1 }), 'Amici Noctis': e => ({ after: 'pass', amici: 1 }),
  'Immortal Grapple': e => ({ ...e, range: 'close', bstr: 1, grap: 1 })
};

function applyRules(text, kind, e) {
  let t = ' ' + text.toLowerCase().replace(/ⓓ/g, '(d)').replace(/\s+/g, ' ').trim() + ' ';
  if (kind === 'P') t = t.replace(/if (?:this|the) referendum (?:is successful|passes|succeeds), put this card (on|in)/g, (m, a) => `successful referendum means this card is put ${a}`).replace(/if (?:this|the) referendum (?:is successful|passes|succeeds), /g, 'successful referendum means ').replace(/(?:during|in) this referendum, each (?:ready )?([a-z' ]+?) gets (?:\+|an |a )?(\d )?(?:an? )?(?:additional |extra )?votes?/, (m, a, n) => `in this referendum, each ready ${a} gets +${(n || '1').trim()} vote`).replace(/this could lead to a contested title\./, '');
  const bs = t.match(/\+(\d) stealth (?:\(d\) )?(?:[a-z]+ )?action\.?/);
  if (bs && 'AP'.includes(kind)) { e.bst = +bs[1]; t = t.replace(bs[0], '(d)'.repeat(/\(d\)/.test(bs[0]))); }
  else if (bs && kind === 'A') e.bst = +bs[1];
  t = t.replace(/(?:, )?but this is a \+(\d) stealth action\.?/, (m, n) => { e.bst = +n; return ''; }).replace(/(?:, )?but for \+(\d) stealth\.?/, (m, n) => { e.st = +n; return ''; });
  if (/\(d\)/.test(t)) e.dir = 1; if (/\b(?:an? )?[a-z ]*non-unique/.test(t)) t = t.replace(/non-unique/g, '');
  const perm = 'KETL'.includes(kind) || /put this card on|put this card in play|location|this vampire gets \+1 level/.test(t) || kind === 'M';
  for (const [ks, re, fn] of RULES) {
    if (ks && !(ks === kind || (ks.length > 1 && ks !== 'AM' && ks.includes(kind)))) continue;
    for (let i = 0; i < 3; i++) { const m = t.match(re); if (!m || m[0].trim() === '') break; if (fn(e, m) === false) break; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); }
  }
  for (let i = 0; i < 8; i++) {
    const m = t.match(BONUS); if (!m) break;
    const k = BK[m[2]], n = +m[1], c = (m[3] || '').trim();
    const lead = t.slice(Math.max(0, t.lastIndexOf('.', m.index) + 1), m.index + 1);
    if (/ (if|while|can|may|during|lock|burn|when|to) /.test(lead + ' ')) { t = t.slice(0, m.index) + ' condicional ' + t.slice(m.index + m[0].length); continue; }
    if (perm && !(kind === 'AM' || kind === 'R' || kind === 'C')) addB(e, k + (/hunting/.test(c) ? 'Hunt' : /political/.test(c) ? 'Pol' : /undirected/.test(c) ? 'Und' : /during actions directed/.test(c) ? 'Dir' : /directed at you/.test(c) ? 'Me' : /bleeding/.test(c) ? 'Bleed' : ''), n);
    else if (k === 'st') e.st = n; else if (k === 'int') e.int = n; else if (k === 'bleed') e.bl = n; else addB(e, k, n);
    t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
  }
  t = t.replace(/\+(\d) (stealth|intercept|bleed|votes?)/g, (m, n, k) => { if ('M'.includes(kind)) return m; e[{ stealth: 'st', intercept: 'int', bleed: 'bl' }[k] || 'votes'] = +n; return ''; });
  if (/\(limited\)/.test(t)) { if (e.bl) e.lim = 1; t = t.replace(/\(limited\)/g, ''); }
  t = t.replace(/this vampire gets\s*[.,]/g, '').replace(/\[[a-z0-9 ]+\]/g, '').replace(SIMPLE, '').replace(/[^a-zà-ú ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).join(' ');
  e.rem = t; return t ? t.split(' ').length : 0;
}

function parseCard(c) {
  if (c.modes) return c.modes;
  const kinds = c.ty.map(t => KIND[t] || 'W'), lines = c.x.split('\n').map(s => s.trim()).filter(Boolean), out = []; let pre = [], left = 0, total = 0;
  if (c.k) {
    const cut = c.x.indexOf('[MERGED]'), mt = cut < 0 ? '' : c.x.slice(cut + 8); let x = (cut < 0 ? c.x : c.x.slice(0, cut)).replace(/Washington, D\.C\./g, 'Washington DC'), mleft = 0; const h = x.match(/^\s*([^:.]*?)(?::|\.(?=\s|$))/), e = {}; c.sect = 'independent'; c.city = '';
    if (h && /camarilla|sabbat|independent|anarch|laibon/i.test(h[1])) { c.sect = h[1].match(/camarilla|sabbat|independent|anarch|laibon/i)[0].toLowerCase(); c.city = (h[1].match(/ of (?:the )?(.+)$/) || [])[1] || ''; x = x.slice(h[0].length); }
    const own = norm(c.n).split(' '); if (/\bscarce\b/i.test(x)) e.scarce = 1; if (/cannot commit diablerie/i.test(x)) e.noDiab = 1; if (/non-unique/i.test(x)) e.nonU = 1;
    x = x.replace(/scarce\.|[^.]*cannot commit diablerie\.|[^.]*has \d votes? \(titled\)\./ig, '');
    const base = { ...e }, gram = (t, o) => (typeof Grammar === 'undefined' ? t : Grammar.run(c, t, o)), clean = t => t.replace(/Dr\.|Mr\.|St\./g, '');
    left = applyRules(clean(x), 'K', e);
    if (mt) { // texto que só vale depois da fusão
      const g = { e: {} }, q = mt.match(/^\s*(?:(camarilla|sabbat|independent|anarch|laibon)\b\s*)?(?:[a-z' ]*?(primogen|prince|justicar|inner circle|archbishop|bishop|cardinal|regent|priscus|baron|magaji)\b(?: of (?:the )?([^.:]+))?)?\s*[.:]/i); let y = mt;
      if (q && (q[1] || q[2])) { g.sect = q[1]?.toLowerCase(); g.title = q[2]?.toLowerCase(); g.city = q[3] || ''; y = y.slice(q[0].length); } if (y.trim()) { y = gram(y, g.e); mleft = y.trim() ? applyRules(clean(y), 'K', g.e) : 0; } e.mg = g;
    }
    const H = HAND[c.adv ? c.n + ' (ADV)' : c.n], R = H && c.ty.includes('Vampire') && H(e, { k: 'K', c }); if (R) { const was = left; Object.assign(e, R); left = e.part ? Math.max(1, was) : 0; if (e.mgOK) mleft = 0; }
    else { const z = { ...base }, y = gram(x, z), n = y.trim() ? applyRules(clean(y), 'K', z) : 0; if (e.mg) z.mg = e.mg; for (const k in e) delete e[k]; Object.assign(e, z); left = n; } // no script of its own: the grammar reads it
    left += mleft;
    c.auto = !left ? 2 : Object.keys(e).some(k => k !== 'rem') ? 1 : 0; return c.modes = [{ k: 'K', req: [], e }];
  }
  const raw = [];
  for (const l of lines) {
    const m = l.match(/^((?:\[[A-Za-z0-9 ]+\]\s*(?:(?:or|and)\s+(?=\[))?)+)/);
    if (m && /\[(?:[a-z]{3}|[A-Z]{3}|COMBAT|REACTION|ACTION|ACTION MODIFIER)\]/.test(m[1])) {
      const toks = [...m[1].matchAll(/\[([^\]]+)\]/g)].map(x => x[1]), req = [], mk = [];
      for (const t of toks) if (/^(ACTION MODIFIER|COMBAT|REACTION|ACTION)$/.test(t)) mk.push({ 'ACTION MODIFIER': 'AM', COMBAT: 'C', REACTION: 'R', ACTION: 'A' }[t]); else if (t.length === 3) req.push([t.toLowerCase(), t === t.toUpperCase() ? 2 : 1]);
      raw.push({ req, alt: / or /.test(m[1]), mk, x: l.slice(m[0].length) });
    } else if (raw.length) raw[raw.length - 1].x += ' ' + l; else pre.push(l);
  }
  if (!raw.length) raw.push({ req: c.dr.map(d => [d, 1]), alt: false, mk: [], x: '' });
  // Duas tecnologias numa linha: "[obf] [ACTION MODIFIER] ..."
  const said = k => typeof Grammar !== 'undefined' && !HAND[c.n] && Grammar.card(c, k);
  let prev = null;
  for (const r of raw) {
    for (const k of (r.mk.length ? r.mk : kinds)) {
      const above = /as above/i.test(r.x), e = above && prev ? JSON.parse(JSON.stringify(prev.e)) : {};
      const txt = (above ? '' : pre.join(' ') + ' ') + r.x; total += txt.split(' ').length;
      const own = said(k); let l = own ? (Object.assign(e, own.e), own.rest.trim() ? applyRules(own.rest, k, e) : 0) : applyRules(txt, k, e); if (above && prev) l += prev.left * 0;
      const mo = { k, req: r.req, alt: r.alt, e, x: r.x || pre.join(' '), left: l }; out.push(mo); if (!above || !prev) prev = mo; left += l;
    }
  }
  const h = HAND[c.n];
  if (h) { for (const m of out) m.e = h(m.e, m); for (let i = out.length - 1; i >= 0; i--) if (out[i].e.drop) out.splice(i, 1); left = out.some(m => m.e.part) ? 1 : 0; }
  for (const m of out) {
    const e = m.e; e.uniq = /\bunique\b/i.test(c.x.replace(/non-unique/ig, '')) ? 1 : 0; e.isLoc = /\blocation\b/i.test(pre[0] || '') ? 1 : 0;
    if (e.isLoc || (m.k === 'M' && (e.loc || e.hg || e.unc || (e.b && !e.on && !e.minst)))) e.perm = 1;
    if ((m.k === 'E' || m.k === 'T') && e.strike && /weapon/i.test(c.x)) e.strike = { ...e.strike, wpn: 1, gun: /gun/i.test(c.x) ? 1 : 0 };
  }
  const meaningful = m => Object.keys(m.e).some(k => !['rem', 'uniq', 'isLoc', 'one', 'oneT', 'norep', 'rt', 'rs', 'rc', 'rinf', 'rns', 'rbh', 'g1', 'r1', 'r2', 'multi', 'noBleed', 'nrp', 'part', 'onlyBleed', 'poll', 'dir', 'one1', 'pre', 'bst', 'ann', 'after', 'dirMe', 'onlyLocked', 'attempt', 'ifBlk', 'bintY', 'okLocked', 'bleedMe', 'range', 'bstr', 'eor', 'decl', 'yng', 'other', 'uniq', 'extra'].includes(k) && m.e[k]) || (m.k === 'M' && m.e.perm && m.left === 0);
  for (const m of out) m.ok = meaningful(m) && m.k !== 'W' && !(m.k === 'V' && !m.e.ev) && !(m.k === 'A' && !m.e.act) && !(m.k === 'P' && !m.e.pol);
  const okn = out.filter(m => m.ok).length;
  c.auto = !okn ? 0 : (left <= 0 && okn === out.length) ? 2 : 1;
  return c.modes = out;
}

const DISC = { ani: 'Animalism', aus: 'Auspex', cel: 'Celerity', dom: 'Dominate', for: 'Fortitude', obf: 'Obfuscate', pot: 'Potence', pre: 'Presence', pro: 'Protean', tha: 'Blood Sorcery', obl: 'Oblivion', dem: 'Dementation', qui: 'Quietus', ser: 'Serpentis', vic: 'Vicissitude', chi: 'Chimerstry', obt: 'Obtenebration', nec: 'Necromancy', tem: 'Temporis', san: 'Sanguinus', val: 'Valeren', vis: 'Visceratika', mel: 'Melpominee', myt: 'Mytherceria', spi: 'Spiritus', abo: 'Abombwe', dai: 'Daimoinon', tha2: '' };
const TYPEPT = { Action: 'Action', 'Action Modifier': 'Action Modifier', Reaction: 'Reaction', Combat: 'Combat', Master: 'Master', 'Political Action': 'Political Action', Equipment: 'Equipment', Retainer: 'Retainer', Ally: 'Ally', Event: 'Event', Vampire: 'Vampire', Imbued: 'Imbued', Power: 'Power', Conviction: 'Conviction' };

// Resumo curto do efeito, em português, para os botões.
function brief(e, k) {
  const o = [], s = e.strike;
  if (e.act) o.push({ bleed: e.act.n ? `bleed +${e.act.n}` : "bleed", fight: 'enter combat', unc: `+${e.act.n} blood on an uncontrolled vampire`, self: 'stays on this vampire', play: 'enters play', search: 'search for equipment', burn: 'burn ' + (e.act.what === 'location' ? 'location' : 'equipment'), steal: 'steal ' + (e.act.what === 'location' ? 'location' : 'equipment'), drain: `prey burns ${e.act.n}`, peek: "look at your prey's hand", gain: `+${e.act.n} blood`, pool: `+${e.act.n} pool` }[e.act.t]);
  if (e.st) o.push(`+${e.st} stealth`); if (e.int) o.push(`+${e.int} intercept`); if (e.bl) o.push(`+${e.bl} bleed`); if (e.votes) o.push(`+${e.votes} votes`);
  if (e.bint) o.push(`−${e.bint} intercept`); if (e.fail) o.push('block fails'); if (e.wake) o.push('wake'); else if (e.unl) o.push('unlock'); if (e.bounce) o.push('redirect the bleed'); if (e.setStr) o.push('strength ' + e.setStr); if (e.archon) o.push('burn the bleeding minion'); if (e.delay) o.push('cancel the referendum'); if (e.reduce) o.push(`−${e.reduce} bleed`);
  if (s) o.push(strikeName(s)); if (e.strike2) o.push('or dodge'); if (e.addl) o.push(`${e.addl} additional strike`); if (e.man || e.oMan) o.push('maneuver'); if (e.press || e.oPress) o.push('press');
  if (e.prev) o.push(e.prev > 50 ? 'prevent all' : `prevent ${e.prev}`); if (e.prevX !== undefined) o.push(`prevent X+${e.prevX}`); if (e.str) o.push(`+${e.str} strength`); if (e.env) o.push(`${e.env} environmental damage`); if (e.grap) o.push('hand strikes only'); if (e.taste) o.push('regain blood'); if (e.noV) o.push('vampires cannot block'); if (e.capt) o.push('blood for votes'); if (e.endAct) o.push('end the action');
  return o.filter(Boolean).join(', ');
}
const strikeName = s => s.ce ? 'combat ends' : s.dodge ? 'dodge' : s.ko ? 'send to torpor' : s.breakW ? 'destroy weapon' : s.steal ? `steal ${s.steal} blood` : s.hand !== undefined ? (s.wpn ? 'weapon' : 'hand') + (s.hand ? ` +${s.hand}` : '') + (s.agg ? ' aggravated' : '') : `${s.dmg}${s.r ? 'R' : ''} damage${s.agg ? ' aggravated' : ''}`;
