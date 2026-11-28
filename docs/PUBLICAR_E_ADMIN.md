# Publicar a calculadora e gerir os sets (guia completo)

## Como funciona

- O site é **estático** (GitHub Pages, grátis, como a calculadora antiga que indicaste). Não há servidor nem base de dados.
- Os jogadores só **usam a calculadora**. Não podem adicionar nem votar em sets, por isso não há sets falsos.
- Os sets estão num único ficheiro: `frontend/data/sets.json`. **Só tu o alteras**, com a tua **app de administração** (`admin/index.html`), que escreve esse ficheiro diretamente no teu repositório GitHub com um token que só tu tens. Passado ~1–2 min o site mostra a mudança.

## Parte A · Publicar o site (uma vez)

1. Cria conta no GitHub e um repositório **público** (ex.: `pokemmo-randoms-calc`). O Pages grátis exige repositório público.
2. Na pasta do projeto, num terminal (ou GitHub Desktop):

```bash
cd Random_Calculator
git init
git add .
git commit -m "Beta 0.9.0-beta.2"
git branch -M main
git remote add origin https://github.com/O-TEU-UTILIZADOR/pokemmo-randoms-calc.git
git push -u origin main
```

   A pasta `admin/` **não é enviada** (está no `.gitignore`). A tua app de administração fica só no teu computador.
   Se enviares os ficheiros pelo site do GitHub (arrastar), **não arrastes a pasta `admin`**.
3. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.**
4. Ao fim de 1–2 min o site fica em `https://O-TEU-UTILIZADOR.github.io/pokemmo-randoms-calc/`.
5. (Recomendado) Ativa o botão de feedback: abre `frontend/index.html`, procura `GITHUB_REPO`, tira o `//` e põe o teu repositório; faz commit e push. Cada feedback dos jogadores vira um *Issue* no teu repositório (os jogadores precisam de conta GitHub). Alternativa: `FEEDBACK_FALLBACK_URL` com o convite do teu Discord.

> A pasta `calculator/` e `modules/` são de uma versão antiga e também seriam publicadas. Não são usadas; podes apagá-las antes do passo 2 para o repositório ficar mais leve. A pasta `legacy_server/` também não é usada.

## Parte B · Criar o teu token (uma vez)

O token é a "chave" que permite à app de administração alterar o ficheiro dos sets.

1. GitHub → a tua foto → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. **Repository access** → *Only select repositories* → escolhe **só** o repositório da calculadora.
3. **Repository permissions → Contents → Read and write**. Mais nada.
4. Escolhe uma validade (ex.: 90 dias) e gera. Copia o token (`github_pat_…`) e guarda-o num gestor de passwords.

Quando expirar, cria outro da mesma forma. Se achares que alguém o viu, apaga-o no GitHub (Developer settings) e cria um novo.

## Parte C · Usar a app de administração

1. No teu computador, abre o ficheiro `admin/index.html` com duplo clique (abre no browser).
2. Preenche **Repository** (`o-teu-utilizador/pokemmo-randoms-calc`), **Branch** (`main`) e cola o **token**. Carrega **Connect**. (Podes marcar "Remember" para não colar sempre; só no teu computador.)
3. **Adicionar um set:** escreve o Pokémon, escolhe habilidade, item e os 4 moves (só aceita o que existe nos dados da calculadora e dá erro claro se algo estiver errado) → **Add set**.
4. **Editar:** botão **Edit** na linha do set, altera e **Save changes**.
5. **Apagar:** botão **Delete** (pede confirmação). Fica marcado a vermelho e podes fazer **Undo** antes de publicar.
6. Quando terminares, carrega **Publish to the calculator**. Isto grava tudo num só commit. Em ~1–2 min o site está atualizado.
7. **Backup:** o botão *Backup* descarrega uma cópia do ficheiro. Todo o histórico fica também no GitHub (separador *Commits* do ficheiro `frontend/data/sets.json`), por isso podes recuperar qualquer versão antiga.

Outros avisos da app:
- "The sets file changed on GitHub…" → alteraste o ficheiro noutro sítio; carrega **Reload** e repete as alterações.
- "GitHub rejected the token" → token errado ou expirado.
- "needs Contents → Read and write" → o token não tem a permissão certa nesse repositório.

## Parte D · Receber prints dos jogadores (beta.5, uma vez)

Como funciona: o jogador envia o print em **📷 Send Team Preview** → um pequeno **relay no Cloudflare** (grátis) guarda-o num **repositório GitHub privado** → uma **GitHub Action** lê o print com OCR nos servidores do GitHub (funciona com o teu PC desligado) → os sets aparecem em **Admin → Suggestions / Prints** para Adicionar, editar ou Excluir.

O relay é necessário porque um site estático não pode escrever num repositório privado sem uma credencial, e essa credencial não pode estar no site. No relay fica guardada como segredo e só serve para esse repositório.

**D1 · Repositório privado**
1. GitHub → **New repository** → nome `pokemmo-randoms-inbox`, **Private**.
2. Copia para lá o conteúdo da pasta `inbox-repo/` deste projeto (inclui a pasta oculta `.github/workflows/ocr.yml`; se arrastares pelo site, confirma que o ficheiro `.github/workflows/ocr.yml` ficou lá).
3. Nesse repositório: **Settings → Secrets and variables → Actions → Variables → New repository variable**: nome `SITE_REPO`, valor `o-teu-utilizador/pokemmo-randoms-calc` (o repositório público).
4. **Settings → Actions → General → Workflow permissions → Read and write permissions** → Save.

**D2 · Token do relay** (diferente do token do Admin)
Fine-grained token → *Only select repositories* → **só** `pokemmo-randoms-inbox` → **Contents: Read and write** → validade longa (ex.: 1 ano). Guarda-o; vais colá-lo no passo D3.

**D3 · Relay no Cloudflare**
1. Cria conta grátis em cloudflare.com.
2. Na pasta `relay/` edita `wrangler.toml`: `INBOX_REPO` (o teu repositório privado) e `ALLOWED_ORIGINS` (`https://O-TEU-UTILIZADOR.github.io`).
3. No terminal (precisa de Node.js):
```bash
cd relay
npx wrangler login
npx wrangler secret put GH_TOKEN      # cola o token do passo D2
npx wrangler deploy
```
4. O comando mostra o endereço (`https://pokemmo-inbox.….workers.dev`). Em `frontend/index.html` tira o `//` de `window.INBOX_RELAY_URL` e põe esse endereço. Faz commit e push.
5. (Recomendado) limite por IP: `npx wrangler kv namespace create RATE`, cola o `id` em `wrangler.toml` (bloco `kv_namespaces`) e volta a correr `npx wrangler deploy`. Por omissão cada IP pode enviar 10 prints por hora.

**D4 · Admin**
1. Edita o token do Admin (Parte B) e **acrescenta** o repositório `pokemmo-randoms-inbox` (Contents: Read and write).
2. Na app de administração preenche também **Inbox repository** (`o-teu-utilizador/pokemmo-randoms-inbox`).

**D5 · Testar**
Envia um print pelo site. Em ~1–2 min o separador **Actions** do repositório privado mostra uma execução verde. No Admin → **Suggestions / Prints** → **Refresh**: aparecem os 6 sets com o print ao lado.

**Usar a aba**
- Compara cada set com o print. Corrige o que o OCR leu mal (a confiança baixa e os avisos a amarelo indicam onde olhar).
- **Add**: o set passa para a lista de sets (marcado NEW); **Publish** envia-o para a calculadora e limpa-o da caixa de entrada.
- **Delete**: elimina esse set. Quando já não há sets de um print, o print é apagado e fica uma marca `.done` para que a mesma imagem não possa ser reenviada.
- **Delete picture**: apaga o print e todos os sets dele.
- Sets repetidos (já na calculadora, repetidos no mesmo print ou noutro print) aparecem a vermelho e o **Add** fica bloqueado.
- Um move que o jogo mostra mas que não está no learnset dos dados é aceite com uma nota (o print é a verdade).

Limites: o OCR é automático e pode errar; nada entra na calculadora sem passares por ti. Repositórios privados têm 2000 minutos/mês de Actions grátis; cada print gasta cerca de 1–2 minutos.

## Segurança (resumo)

- **Só quem tem o token escreve no repositório.** Os jogadores não têm forma de alterar os sets (o site só lê o ficheiro).
- A app de administração só consegue falar com `api.github.com` (bloqueado por política de segurança do browser). O token fica no teu browser (sessão, ou localStorage se marcares "Remember"). Não o partilhes e não uses a app num computador público.
- Os prints dos jogadores ficam num repositório **privado**; o token do relay só tem acesso a esse repositório e está guardado como segredo no Cloudflare (nunca no site). O relay só aceita PNG/JPG/WebP até 5 MB, só do teu site e com limite por IP.
- O ficheiro `sets.json` é público (é o que a calculadora mostra), como em qualquer site estático.
- Evita editar `sets.json` à mão. Se o fizeres, corre `python -m unittest discover tests -v` antes do push: valida todos os sets contra os dados do jogo.

## Atualizar os dados quando o PokéMMO acrescentar conteúdo

Os dados (`frontend/data/pokemon.json`, `moves.json`, `items.json`) incluem todas as gerações de propósito: o PokéMMO usa as mecânicas modernas e, assim, quando acrescentarem moves, habilidades, itens ou Pokémon, a atualização é um só comando:

```bash
pip install requests
python tools/update_data.py                 # ou só alguns: python tools/update_data.py moves items
python -m unittest discover tests -v        # confirma que todos os sets guardados continuam válidos
git add . && git commit -m "update data" && git push
```
O script só substitui os ficheiros se o download vier completo. A app de administração passa logo a aceitar o conteúdo novo (usa os mesmos ficheiros do repositório). Se algum set deixar de ser válido, o teste diz qual; corrige-o ou apaga-o na app.

## Testar o site localmente (opcional)

```bash
cd Random_Calculator/frontend
python -m http.server 8000
```
Abre http://localhost:8000. (Abrir `index.html` com duplo clique não funciona: o browser bloqueia a leitura dos ficheiros de dados.)
