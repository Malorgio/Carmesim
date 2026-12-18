# Ligar o online — checklist do Felipe

**Estado em 2026-12-17:** projeto criado, schema rodado e jogo ligado (passos 1, 2 e 4 feitos). Falta a fundação (passo 3) e a conferência (passo 5).
Nenhuma credencial foi inventada; nada aqui vai para o repositório além da
URL pública e da chave publicável.

## 1. Criar o projeto — ✅ feito (2026-12-17)

Projeto `carmesim` criado no Supabase, região sa-east-1 (São Paulo), plano gratuito.

1. Entre em supabase.com e crie um projeto novo (plano gratuito basta
   para as 111 contas). Guarde a senha do banco que você definir lá —
   ela não entra no jogo.
2. No projeto, abra **SQL Editor**.

## 2. Criar as tabelas e funções — ✅ feito (2026-12-17)

Schema rodado no SQL Editor; censo conferido via REST: `total=0`, `capacity=111`.

3. Cole todo o conteúdo de `server/schema.sql` no SQL Editor e rode uma
   vez. Sem erros = tabelas, funções `cr_*` e travas criadas.

## 3. A fundação (uma vez só, irreversível)

4. Rode no SQL Editor, trocando logins e senhas pelos três fundadores
   (o primeiro é o administrador). **Não salve esse texto no repositório**
   — se salvar em arquivo, use extensão `.local.sql` (já ignorada pelo git):

   ```sql
   select * from carmesim.found('[
     {"login": "SEU_LOGIN", "password": "SUA_SENHA_FORTE", "admin": true},
     {"login": "FUNDADOR_2", "password": "SENHA_DELE"},
     {"login": "FUNDADOR_3", "password": "SENHA_DELE"}
   ]');
   ```

5. A resposta traz as **nove chaves** (3 por fundador). Guarde-as fora do
   repositório. Uma segunda fundação é recusada pelo banco.

## 4. Ligar o jogo — ✅ feito (2026-12-17)

URL do projeto e chave publishable já estão em `js/config.js` (branch `feat/online-ligado`).

6. No Supabase: **Project Settings → API**. Copie a **Project URL** e a
   chave **publishable (anon)** — nunca a secret/service_role.
7. Cole as duas em `js/config.js`:

   ```js
   const SERVER = { url: 'https://SEU-PROJETO.supabase.co', key: 'SUA_CHAVE_PUBLICAVEL' };
   ```

   Para testar antes de commitar, no console do navegador:
   `localStorage.setItem('cr-server', JSON.stringify({url:'...',key:'...'}))`
   e recarregue. Para desligar: `localStorage.removeItem('cr-server')`.

## 5. Conferir

8. Abra o jogo, entre com seu login de fundador e veja sua geração (I),
   suas 3 chaves no Profile e a página Online.
9. No Profile, **Share Invite** compartilha um link com a sua chave
   (`#key=...`): quem abrir cai direto na tela de apresentar a chave.
10. Abra uma mesa online e jogue contra bots para validar as decisões.

## Limites conhecidos

- Quem inspecionar a memória do próprio programa pode ver cartas ocultas
  (a mesa é reconstruída em cada cliente). Serve para o grupo por convite;
  ranqueado público exigiria o motor no servidor.
- Mesas paradas há 30 dias são removidas.
- Os testes do servidor (`tests/progeny.sql`, `tests/race.sh`) rodam no CI
  contra um Postgres descartável — nunca rode contra o banco real.
