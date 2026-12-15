# Antediluvian Tales

Cliente solo de *Vampire: The Eternal Struggle* com bots e resolução automática, para testar decks. HTML, CSS e JavaScript puros: `index.html` abre direto no navegador.

## Baixar

Cada envio para `main` gera os instaladores em **Actions → desktop → Artifacts**. Uma tag `v1.0.0` publica os mesmos arquivos em **Releases**.

| Sistema | Arquivo |
| --- | --- |
| Windows x64 | `.exe` (NSIS), `.msi` e executável portátil |
| macOS Intel | `.dmg` e `.app.zip` (`x86_64-apple-darwin`) |
| macOS Apple Silicon | `.dmg` e `.app.zip` (`aarch64-apple-darwin`) |

Nenhum binário tem assinatura paga. No Windows, o SmartScreen pede **Mais informações → Executar assim mesmo**. No macOS, abra uma vez e libere em **Ajustes do Sistema → Privacidade e Segurança → Abrir Mesmo Assim**. Para tirar os avisos é preciso um certificado de assinatura de código (Windows) e uma conta Apple Developer com notarização (macOS).

## Compilar

- `scripts/build-windows-lite.ps1`: executável leve, só com o que vem no Windows; abre no Edge do sistema.
- `scripts/build-windows.ps1`: instaladores Tauri (Node, Rust e Build Tools C++).
- `scripts/build-macos.sh [x86_64|aarch64|universal]`: app e DMG (Node, Rust e Xcode CLT).
- `node tests/smoke.mjs`: 60 partidas completas entre bots.

## Sem internet

Regras, textos, fontes e ícones vão no pacote. As artes não: são baixadas do KRCG na primeira vez em que a carta aparece e ficam guardadas no aparelho.

## Roteiro de teste

1. **Login:** clique no selo com o campo vazio (aviso de uma linha, foco no campo). Escreva um apelido e tecle Enter.
2. **Onboarding:** escolha um dos três estilos com as setas e Enter; escolha nome e brasão.
3. **Cenas:** arraste a carta até a presa; jogue a Disciplina no vampiro que age; gaste o último sangue e toque no vampiro em torpor.
4. **Partida:** abra **?** no meio do turno, jogue uma cena e volte: nada pode ter mudado.
5. **Teclado:** Tab, setas, Enter, Esc; `I` inspeciona, `H` abre o histórico.
6. **Movimento reduzido:** ligue a opção do sistema e repita; nada deve se mover.
7. **Pacote:** abra o executável sem internet e confira se o perfil continua lá na segunda vez.

## Créditos

Projeto de fã, sem vínculo oficial. *Vampire: The Eternal Struggle* e seus textos pertencem à Paradox Interactive AB. Dados de cartas: [KRCG](https://static.krcg.org). Fontes Cinzel e Alegreya Sans: SIL Open Font License.