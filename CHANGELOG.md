# Carmesim — changelog

## 1.2.8 (não publicada)

- **Passada profissional de proporção/alinhamento mobile** (feedback do
  Felipe na 1.2.7: proporções erradas, desalinhado, ícones fora dos
  campos, tudo muito grande, sem margem de respiro). Escala medida em
  360px: margem lateral consistente de 24px, título 28, menu 20/23,
  corpo 15, meta 12, logo do menu 176px (49% da largura), ícones 20px
  contidos em campos de 44px alinhados à margem, botões de 52px com
  caps recuados para dentro da placa e texto nunca sob o cap, chips em
  grade 3x2 sem truncar, avatar do profile sem sobrepor o nome, editor
  sem vão morto, library/codex/online/settings na mesma escala.
  Linguagem Diablo IV x Dark Souls aprovada intacta, board intocado,
  zero assets novos.
- Versões alinhadas em 1.2.8: Android (10208), Tauri e launcher desktop.

## 1.2.7 (não publicada)

- **Correção do aparelho real (POCO, 360px)**: a 1.2.6 quebrou no menu
  logado com Continue Match — título em duas linhas, meta sobreposta,
  losangos cortados, rodapé colidindo e catedral preta. Causa: previews
  em 412px sem Continue Match, tamanhos fixos e `.mi` em linha. Agora
  tipografia/espaçamento fluidos com `clamp()` por largura e altura,
  meta abaixo do título, losangos dentro da margem, rodapé em grade,
  caps de botão proporcionais, segmentos sem truncar e catedral como
  camada CSS garantida sobre o canvas. Board intocado, zero assets novos.
- Versões alinhadas em 1.2.7: Android (10207), Tauri e launcher desktop.

## 1.2.6 (não publicada)

- **Auditoria AAA mobile da interface** (brief do Felipe): safe areas do
  Android recolocadas nos paddings que a interface sobrescrevia, alvos de
  toque mínimos de 48dp (rodapé, som, chips, switches, olho/keep), piso
  tipográfico de 12px nos meta labels, contraste corrigido (muted 6.9:1,
  faint 5.2:1), CTA New Match em destaque absoluto, moldura duplicada dos
  painéis removida, transição de letter-spacing fora (60fps) e versão do
  rodapé alinhada. Introdução verificada conectada antes do login/menu,
  pulável em qualquer toque. Board intocado, zero assets novos.
- Versões alinhadas em 1.2.6: Android (10206), Tauri e launcher desktop.

## 1.2.5 (não publicada)

- **Botões na referência do Felipe**: o botão-placa foi refeito a partir das
  duas referências enviadas — primário em placa vermelha profunda com fios
  vermelhos vivos e secundário escuro com brasa no centro e texto que acende
  em laranja no hover. Extremidades com cap metálico vetorial redesenhado
  (`assets/ui/button-cap.svg`: espigão externo facetado, barra escura, cunhas
  longas em cima/baixo, traceria gótica sobre os lobos da placa e filigrana
  nos cantos), bronze envelhecido fosco amostrado das referências. Cap escala
  pela altura sem distorcer, placa estica, board intocado. O SVG próprio do
  Felipe, quando chegar, substitui o cap direto.
- Versões alinhadas em 1.2.5: Android (10205), Tauri e launcher desktop.

## 1.2.4 (não publicada)

- **Interface Diablo IV × Dark Souls**: sistema de design unificado — uma
  fonte de tokens, dois territórios. A interface inteira (abertura, login,
  menu, Decks, Profile, Settings, New Match, Online, editor, Tutorial,
  Library, Codex, Lineages e modais) ganha a linguagem aprovada nos
  previews: preto quente, painéis de pedra translúcidos, bronze envelhecido
  fosco com losangos, hairlines pálidas, vermelho profundo só em seleção,
  CTA e foco, serifada osso espaçada sobre a catedral. **Desdobrado também
  no desktop**, no mesmo sistema e sem reinterpretar o layout. Animações
  contidas, reduced-motion respeitado. O botão-placa atual é placeholder do
  SVG ativo/apagado do Felipe, que entra pelo mesmo mecanismo de
  `border-image` quando chegar.
- **Logo correto**: o lettering desenhado pelo Felipe, tratado em osso sobre
  transparência (`assets/key/logo.png`, embutido em `data/plate.js`), no
  lugar do anterior em todas as telas — abertura, login, menu e barra.
  Nunca redigitado em fonte; a placa da catedral fica. Um PNG transparente
  ou vetor dele substitui o arquivo quando vier.
- **Ícone novo**: o C carmesim em alto-relevo aprovado, em tudo — favicon e
  manifest web, Android (mipmaps legados + ícone adaptativo com a moldura
  inteira dentro da zona segura) e desktop/Tauri (`.ico`, `.icns` e PNGs,
  incluindo o launcher leve do Windows).
- **Board intocado**: veludo, material das cartas, HUD, animações de jogo e
  regras de leitura exatamente como estavam, no mobile e no desktop. O
  dourado fica só no board e nas cartas; a interface usa bronze.
- Versões alinhadas em 1.2.4: Android (10204), Tauri e launcher desktop.

## 1.2.3 (não publicada)

- **Topo do board no mobile**: régua de fases protagonista numa linha,
  integrada ao veludo (véu vinho dissolvendo, fio dourado fino, segmentos
  latão/carmesim/osso), cinco fases nomeadas com a atual dominante e sem
  coroa; a mesma régua serve aos passos de combate. Os seis ícones da
  direita viram um único menu com painel (Help, Pause, Next play, Sound,
  History, Settings) em linhas de 48px no material do painel de ações.
  Desktop e mecânicas intocados.

## 1.2.2 (não publicada)

- **UI mobile clean**: fluxo inteiro redesenhado e aprovado por etapas —
  introdução, login sem caixa, menu, Decks, Profile, Settings, New Match,
  Online, editor, Tutorial, Card Library, Codex e Lineages. Sem molduras
  góticas pesadas, margens generosas, hierarquia com contraste, alvos de
  toque de 48px e safe areas. Board e desktop intocados.
- **APK 1.2.1**: recuperação de crash do WebView, largeHeap e abertura
  mais leve no mobile.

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
