# Carmesim — changelog

## 1.2.0 (não publicada)

A noite em que o Carmesim cresceu: abertura, perfil, tutorial, mobile e
mais cartas automáticas.

- **Abertura parallax**: a catedral sobe em camadas, fade to black,
  "The Jyhad Begins…", CARMESIM em metal cinza gasto sem gota, e o mesmo
  logo assenta no menu centrado. Pulável, respeita reduced-motion.
- **Menu centrado** no desktop e no mobile, logo sem amarelo, hover
  refinado (luz carmesim contida, hairline, tracking abrindo).
- **Fundo em alta resolução** (2560×1440) em todos os menus.
- **Profile v4**: identidade lateral, avatar circular com upload local,
  Generation/Progenitor, Friends e Embrace com link direto da chave.
- **Decks**: seção Tournament Winning Decks com 15 listas vencedoras reais
  por arquétipo (Bleed, Wall, Combat, Vote, Allies).
- **Tutorial expandido**: 17 cenas jogáveis no motor real — mecânicas
  (turno, influence, hunt, combate, rescue, voto, bounce, equip/recruit,
  oust/VP) e os cinco arquétipos.
- **Som de luxo**: menu sem latão batido; Magnum com disparo grave ecoando;
  shotgun, lâmina, garras, dano, bleed e torpor próprios.
- **Mobile**: menu centrado, carrossel de oponente um board por vez
  girando para o jogador ativo, mão com as 7 cartas visíveis, fase clara.
  Android agora vive no repositório (`android/`, `scripts/build-android.sh`,
  CI) — ver `android/README.md` sobre a chave de assinatura.
- **Símbolos de clã offline**: 47 SVGs oficiais do KRCG em `assets/clan/`.
- **Automação de cartas**: 2.260 → 2.680 totalmente automáticas de 4.212
  (420 cartas fechadas em 33 lotes, com testes e textos validados na base
  do playgroup; restam em deck só 158 cartas de 1 cópia).
- **Bots por arquétipo**: o bot classifica o próprio deck (vote,
  stealth-bleed, wall, combat, grinder, swarm, toolbox) e ajusta política,
  conta de intercept em sequência, teto de bleed contra Archon
  Investigation, cancelamentos e gestão de pool/mão.
- **Test Lab removido.**
- **Online no ar**: servidor Progeny ligado (Supabase, São Paulo) e
  fundado com três fundadores de geração I e nove chaves de convite.
  Mesas online por convite, Embrace com link direto da chave.

## 1.1.0

Versão anterior: jogo solo com bots, Progeny desenhado, builds desktop
Windows/macOS via Tauri.
