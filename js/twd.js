// Tournament Winning Decks: listas vencedoras reais do TWDA (arquivo da VEKN, via KRCG),
// transcritas como foram jogadas, com o evento e o ano de cada vitória.
const TWD_ARCHS = ['Bleed', 'Wall', 'Combat', 'Vote', 'Allies'];
const TWD_RAW = [
  { name: 'Break the bonds', arch: 'Bleed', clan: 'Ravnos', event: '8th Tragic Love Affair, Helsinki 2026', list: `
2x Hafthor Thorsteinsson
2x Roberto Rivamonte
2x Gathii
2x Phaibun
2x Jean-François
1x Oleg Kaprizov
1x Roy
1x Anarch Free Press, The
1x Anarch Railroad
1x Black Market Cache
3x Dabbler
1x Fortune Teller Shop
4x Hackerspace
1x Kumpania
4x Villein
1x Week of Nightmares
13x Break the Bonds
8x .44 Magnum
1x Feral Hound
2x Cloak the Gathering
2x Lost in Crowds
2x Memory Rift
1x Monkey Wrench
2x Power of One
1x Spying Mission
1x Visions of Gehenna
2x Swallowed by the Night
1x Delaying Tactics
5x Dogged Pursuit
2x Night Terrors
3x On the Qui Vive
2x Party Out Of Bounds
2x Protection Racket
5x Contraband
4x Taste of Vitae
1x Terror Frenzy` },
  { name: "Malk '22", arch: 'Bleed', clan: 'Malkavian', event: 'Torneio Mensal Curitiba 2024', list: `
3x Abraham Mellon
3x Gilbert Duane (G6)
1x Andi Liu
1x Darius Shirazi
1x Gelasia Fotiou
1x Colette
1x Sully
1x Ashley
1x Asylum Hunting Ground
1x Barrens, The
3x Blood Doll
1x Dreams of the Sphinx
1x Giant's Blood
1x Jake Washington
1x Pentex(TM) Subversion
2x Sudden Reversal
1x Wider View
1x Dominate Kine
15x Govern the Unaligned
2x Cloak the Gathering
5x Conditioning
3x Elder Impersonation
3x Faceless Night
3x Foreshadowing Destruction
6x Lost in Crowds
4x Spying Mission
3x Swallowed by the Night
7x Deflection
2x Eyes of Argus
5x On the Qui Vive
4x No Trace` },
  { name: 'Banu bleed', arch: 'Bleed', clan: 'Banu Haqim', event: 'Falha Bestial, São Paulo 2025', list: `
4x Kalinda (G6)
2x Wise Frog
2x Alu
1x Khadija Al-Kindi
1x Arjun Shah
1x Greg Mazouni
1x Adisa
1x Coven, The
1x Dreams of the Sphinx
8x Haqim's Law: Retribution
1x Information Highway
1x Khabar: Community, The
1x Obfuscate
1x Parthenon, The
3x Villein
3x Embrace, The
2x Khabar: Glory
2x Web of Knives Recruit
2x Cloak the Gathering
2x Elder Impersonation
2x Faceless Night
4x Lost in Crowds
2x Spying Mission
2x Veil the Legions
6x Resist Earth's Grasp
31x Swallowed by the Night
3x Wind Dance
1x Bitter and Sweet Story, The
1x Narrow Minds` },
  { name: 'Gangrel do Job', arch: 'Wall', clan: 'Gangrel', event: 'Águas de Março, Recife 2026', list: `
2x Casey Snyder
1x Massimiliano
1x Vivian VI
1x André the Manipulator
1x Kuyén
1x Kamile Paukstys
1x Hanna Nokelainen
1x Nathan Turner
1x Indira
1x Joaquín de Cádiz
1x Lillian
1x Ruslan Fedorenko
1x Anarch Railroad
1x Backways
1x Carfax Abbey
1x Dreams of the Sphinx
1x Ecoterrorists
5x Effective Management
1x Ennoia's Theater
1x Garibaldi-Meucci Museum
1x Giant's Blood
2x Information Highway
2x Parthenon, The
1x Powerbase: Montreal
7x Vessel
1x Rewilding
14x Thing
2x Consanguineous Boon
3x Revolutionary Council
2x Daring the Dawn
4x Earth Control
6x Propaganda of the Deed
4x Form of the Bat
5x Bait and Switch
2x Deep Ecology
6x Organized Resistance
2x Poison Pill
2x Claws of the Dead
8x Earth Meld
4x Form of Mist` },
  { name: 'Anarch Auspex', arch: 'Wall', clan: 'Malkavian', event: 'Vaulderie de Novembro 2025', list: `
5x Anarch Convert
2x Cornelius Ottavio
1x Adonai
1x Ozmo
1x Quira, The Bitch Queen
1x Sheila Mezarin
1x Victoria
1x Anarch Free Press, The
1x Asylum Hunting Ground
1x Club Illusion
4x Hackerspace
1x Poacher's Hunting Ground
1x Powerbase: Montreal
1x Rack, The
1x Smiling Jack, The Anarch
1x Vessel
6x Villein
6x .44 Magnum
1x Bowl of Convergence
1x Heart of Nizchetus
1x Sniper Rifle
1x Sport Bike
3x Monkey Wrench
4x Delaying Tactics
5x Eagle's Sight
2x Enhanced Senses
10x Eyes of Argus
3x My Enemy's Enemy
3x On the Qui Vive
1x Precognition
2x Spirit's Touch
7x Telepathic Misdirection
4x Aura Reading
7x Concealed Weapon
3x Groundfighting
4x Target Vitals
4x Taste of Vitae` },
  { name: 'Goratrix High Tower', arch: 'Wall', clan: 'Tremere antitribu', event: 'Conclave Brujah V5, Fortaleza 2023', list: `
4x Goratrix
3x Anarch Convert
2x Anastasz di Zagreb
1x Omaya
1x Darva Felispa
1x Mouse
3x Anarch Revolt
1x Animalism
1x Direct Intervention
1x Erciyes Fragments, The
1x Giant's Blood
1x Guardian Angel
1x Pentex(TM) Subversion
1x Powerbase: Montreal
1x Rack, The
1x Smiling Jack, The Anarch
1x Sudden Reversal
2x Vessel
3x Villein
1x Wider View
1x Army of Rats
1x Constant Revolution
2x Creeping Sabotage
4x Magic of the Smith
1x Carlton Van Wyk
1x Bowl of Convergence
1x Heart of Nizchetus
1x Ivory Bow
1x Kevlar Vest
1x Ruins of Ceoris
3x Murder of Crows
6x Cats' Guidance
1x Delaying Tactics
6x Eagle's Sight
3x Enhanced Senses
9x Eyes of Argus
2x My Enemy's Enemy
2x On the Qui Vive
9x Sense the Savage Way
6x Telepathic Misdirection
2x Canine Horde
5x Carrion Crows
3x Rego Motum` },
  { name: 'The Path of Enkidu', arch: 'Combat', clan: 'Gangrel antitribu', event: 'Adeus 2025, Vila Velha', list: `
4x Enkidu, The Noah
2x Ermenegildo, The Rake
2x Paulo de Castille
1x Alessandro Garcia
1x Gavrylo
1x Leila Monroe
1x Volo
1x Carver's Meat Packing and Storage
1x Dreams of the Sphinx
2x Fame
1x Giant's Blood
1x Monster
1x Tension in the Ranks
2x Vessel
3x Villein
1x Yawp Court
3x Abuse of Power
2x Deep Song
1x Graverobbing
3x Pillars Fall
1x Book of Going Forth by Night, The
1x Twisted Bloodhound
3x Forced March
4x Freak Drive
4x Shadow Boxing
3x Deflection
1x Delaying Tactics
2x Sense the Savage Way
2x Sentry Signal
3x Claws of the Dead
4x Drawing Out the Beast
5x Flesh of Marble
3x Hidden Strength
3x Hunting the Quarry
8x Immortal Grapple
4x Pursuit
6x Soulgrinder
5x Taste of Vitae
5x Wall of Filth
1x Wolf Claws` },
  { name: 'Water Dog - Illegal Tactics', arch: 'Combat', clan: 'Brujah', event: 'Danse Macabre II, Vidor 2024', list: `
2x Aline Gädeke
2x Brandon Grime
1x Saku Pihlajamäki
1x Valeriya Zinovieva
1x Atiena
1x Leumeah
1x Octane
1x Siarhei Levchenko
1x Anita Wainwright
1x Ariane
2x Archon Investigation
1x Carfax Abbey
4x Chimerstry
4x Dabbler
2x Dreams of the Sphinx
1x Garibaldi-Meucci Museum
2x New Carthage
1x Powerbase: Los Angeles
1x Thaumaturgy
5x Villein
1x Warzone Hunting Ground
10x Illegalism
9x Line Brawl
1x Open War
2x Patsy
2x CrimethInc.
6x Power of One
2x Smoke and Mirrors
5x Bait and Switch
6x Organized Resistance
3x Bollix
9x Dust Up
3x Immortal Grapple
2x Pursuit
2x Side Strike
4x Taste of Vitae` },
  { name: 'Girls WILL Find YOU!', arch: 'Combat', clan: 'Baali', event: 'Veil the Legions, Budapest 2023', list: `
4x Anarch Convert
3x Cybele
3x Aksinya Daclau
2x Nana Buruku
5x Anarch Revolt
1x Archon Investigation
12x Ashur Tablets
1x Dreams of the Sphinx
1x Information Highway
6x Liquidation
1x Metro Underground
1x Parthenon, The
1x Tension in the Ranks
5x Villein
8x Zillah's Valley
7x Deep Song
2x Unleash Hell's Fury
1x Guard Dogs
1x Lost in Translation
8x Aid from Bats
7x Carrion Crows
2x Glancing Blow
3x Taste of Vitae
2x Terror Frenzy` },
  { name: "Juliet's Dream", arch: 'Vote', clan: 'Malkavian', event: 'Finnish NC 2026', list: `
3x Juliet Parr
3x Modius
1x Kasim Bayar
1x Alexander Silverson
1x Oluwafunmilayo
1x Belinde
1x Donny Kowalczyk
1x Warmaksan
1x Archon Investigation
6x Ashur Tablets
1x Bleeding the Vine
2x Camarilla Conclave
1x Coven, The
2x Direct Intervention
2x Dreams of the Sphinx
1x Elysium: The Palace of Versailles
1x Giant's Blood
3x Information Highway
1x Kaymakli Nightmares
2x Monastery of Shadows
2x Papillon
6x Parthenon, The
7x Villein
2x Wider View
8x Zillah's Valley
2x Heart of Nizchetus
1x Anarchist Uprising
1x Ancilla Empowerment
2x Banishment
4x Camarilla's Iron Fist
4x Kine Resources Contested
7x Parity Shift
1x Political Stranglehold
1x Rumors of Gehenna
1x Faceless Night
5x Forgotten Labyrinth
5x Lost in Crowds
2x Eyes of Argus
1x Second Tradition: Domain
4x Telepathic Misdirection
1x Bitter and Sweet Story, The` },
  { name: 'Lutz Politics', arch: 'Vote', clan: 'Malkavian', event: 'Ressaca de Carnaval, Niterói 2026', list: `
4x Lutz von Hohenzollern
2x Adana de Sforza
2x Rafael de Corazon
2x Unmada
2x Dmitra Ilyanova
2x Archon Investigation
1x Camarilla Conclave
1x Elder Library
1x Giant's Blood
2x Golconda: Inner Peace
2x Information Highway
1x Secure Haven
1x Smiling Jack, The Anarch
1x Sudden Reversal
6x Villein
6x Zillah's Valley
1x Ancient Influence
2x Banishment
5x Camarilla's Iron Fist
6x Kine Resources Contested
1x Political Stranglehold
1x Reins of Power
4x Awe
4x Elder Impersonation
5x Forgotten Labyrinth
5x Lost in Crowds
4x Voter Captivation
8x Eyes of Argus
7x Telepathic Misdirection
4x Charismatic Aura
4x Majesty
3x No Trace` },
  { name: 'Aaradhya Vote', arch: 'Vote', clan: 'Ventrue', event: 'Back From Torpor, Poznań 2025', list: `
5x Aaradhya, The Callous Tyrant
1x Carolina Vález
1x Dark Selina
1x De Sade
1x Věnceslava, The Implacable
1x Rexton "Savage" Abernathy
1x Üresség
1x Khin Aye
1x Black Forest Base
2x Dreams of the Sphinx
1x Giant's Blood
4x Information Highway
1x Monastery of Shadows
1x Secure Haven
1x Ventrue Headquarters
6x Villein
5x Govern the Unaligned
4x Banishment
6x Cold War
4x Kine Resources Contested
1x Political Stranglehold
1x Reins of Power
4x Dominant Personality
1x Enkil Cog
5x Iron Glare
4x Perfect Paragon
2x Private Audience
4x Relentlessness
5x Unthinkable Humiliation
5x Voter Captivation
5x Force of Personality
7x Deflection` },
  { name: 'Nephandus 2025', arch: 'Allies', clan: 'Tremere antitribu', event: 'Fee Stake: Lublin 2025', list: `
6x Antonio d'Erlette
3x Tupdog
1x Ember Wright
1x Keith Moody
1x Saiz
1x Archon Investigation
9x Ashur Tablets
1x Direct Intervention
3x Dreams of the Sphinx
1x Frontal Assault
2x Haven Uncovered
1x Jake Washington
4x Liquidation
4x Parthenon, The
3x Secure Haven
1x Shard, London, The
1x Carlton Van Wyk
10x Nephandus
4x Mirror Walk
7x Deflection
2x Delaying Tactics
4x On the Qui Vive
8x Target Vitals
1x FBI Special Affairs Division
3x Unmasking, The` },
  { name: 'Oblivion de la muerte', arch: 'Allies', clan: 'Hecata', event: 'No Joke with War Ghouls 2026', list: `
3x Frau Schädel
3x Sakura, The Merciless
1x Parijat, the Dark Oracle
1x Tommaso Sforza
1x Aitana, The Unholy
1x Zbigniew, Hunter of Mekhet
1x El Monseñor
1x Yurena, The Boor
1x Burial Site Hunting Ground
2x Charisma
1x Dark Influences
1x Direct Intervention
2x Dreams of the Sphinx
4x Perfectionist
4x Vessel
1x Wider View
2x Dance of the Dead
3x Putrescent Sustenance
6x Shroud of Decay
1x Split the Veil
1x Fiorella, Empty One
10x Freakish Conglomeration
1x Heartrender
1x Ponticulus
8x Spectral Servitor
6x Gifts From Hereafter
6x Paths in Two Worlds
3x Shadow Cloak
3x Stygian Shroud
4x Where the Veil Thins
6x Deflection
2x Delaying Tactics
3x On the Qui Vive
3x Shadow Sentinel
3x Pass Through Shadow
2x Unmasking, The` },
  { name: 'Emerald Legionnaire', arch: 'Allies', clan: 'Harbinger of Skulls', event: 'Kiss of Cathari 2025', list: `
4x Erlik
3x Babalawo Alafin
1x Erebus
1x Mina Grotius
1x Zygodat
1x Nicomedes
1x Solomon Batanea
1x Anarch Troublemaker
1x Archon Investigation
1x Charisma
1x Coven, The
1x Direct Intervention
1x Giant's Blood
3x Liquidation
1x Not to Be
5x Villein
1x Wider View
12x Disciple of Lazarus
4x Soul Feasting
10x Emerald Legionnaire
3x Call of the Hungry Dead
8x Freak Drive
4x Breath of Thanatos
4x Delaying Tactics
3x Eyes of Argus
4x My Enemy's Enemy
3x On the Qui Vive
6x Telepathic Misdirection
9x Spiritual Intervention
1x FBI Special Affairs Division
1x Scourge of the Enochians
2x Unmasking, The` },
];
function buildTWD() {
  DB.twd = TWD_RAW.map((d, i) => {
    const r = Decks.parse(d.list);
    return { id: 'twd:' + i, name: d.name, arch: d.arch, clan: d.clan, event: d.event, tag: d.event, twd: true, pre: true, cards: r.cards, miss: r.miss };
  }).filter(d => !d.miss.length && !Decks.check(d).length);
}
