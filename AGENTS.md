# AGENTS.md — The Fall of Asterian (`cronicas-da-arena`)

Instruções curtas e compartilhadas para **Codex, Claude Code, OpenCode e Antigravity**.

## Stack e Comandos
- **Stack:** React + TypeScript + Vite + Vitest + Playwright + Firebase Hosting.
- **Typecheck:** `npm run typecheck`
- **Build:** `npm run build`
- **Teste direcionado (preferir):** `npx vitest run <arquivo>`
- **Suíte completa:** `npm test`
- **Deploy:** push em `main` aciona deploy automático no Firebase Hosting (`https://jogo-de-cartas-pvp.web.app/`).

## Mapa do Repositório
- `src/engine/` — motor puro de combate (`abilities.ts`, `combat.ts`, `damage.ts`, `clock.ts`, `structures.ts`, `deck.ts`, `ai.ts`, `types.ts`).
- `src/factions/` — dados mecânicos das cartas (`humans.json`, `elves.json`, `vampires.json`, `werewolves.json`, `dwarves.json`, `heroes.json`, `keywords.json`, `art-manifest.json`).
- `src/editorial/` — camada editorial/narrativa (`catalog.ts`, `service.ts`, `migracao-54.json`, `inventory-135.json`, `codex.ts`).
- `src/components/` — componentes reutilizáveis (`ArcaneCard.tsx`, `CardInspectModal.tsx`, `CardTile.tsx`, `ArenaStage25D.tsx`, `CinematicBackdrop.tsx`, `Ferrolume.tsx`, `Modal.tsx`, `TopBar.tsx`, `Astrolabe.tsx`).
- `src/screens/` — telas (`HomeScreen.tsx`, `ModesScreen.tsx`, `HeroSelectScreen.tsx`, `BattleScreen.tsx`, `CollectionScreen.tsx`, `DecksScreen.tsx`, `GachaScreen.tsx`, `RulesScreen.tsx`, `SettingsScreen.tsx`, `AccountScreen.tsx`, `PvpScreen.tsx`).
- `src/services/` — estado e serviços (`battle.ts`, `navigation.ts`, `audio.ts`, `progression.ts`, `tutorialCoach.ts`, `firebase.ts`, `visualPrefs.ts`, `toast.ts`).
- `src/multiplayer/` — cliente e sincronização PvP.
- `src/styles/` — CSS em ordem de importação (`src/main.tsx`):
  1. `tokens.css` → `ui.css` → `arcane-card.css` → `lobby.css`
  2. **Batalha (atenção à cascata!):** `battle.css` → `imperial-units.css` → `imperial-hand.css` → `imperial-hud.css` → `imperial-arena.css` (último vence).
- `public/assets/` — artes finais (`editorial/`, `imperial/`, `lobby/`).
- `docs/` — documentação detalhada (ler somente o arquivo necessário para a tarefa).

## Regras de Economia de Tokens
1. **Nunca** ler, carregar inteiro ou buscar em `index.html` (legado 13 MB), `dist/`, `previa/`, `test-results/` ou `src/editorial/inventory-135.json` completo.
2. Buscar primeiro com `grep`, depois ler **somente o trecho relevante** (`StartLine`/`EndLine`).
3. Não reler arquivos já lidos no mesmo turno/sessão; não editar além do escopo pedido.
4. Validar primeiro com `npx vitest run <arquivo>` antes de rodar `npm test` inteiro.
5. Respostas curtas e objetivas, sem teatro nem relatórios extensos.
6. Atualizar `STATE.md` apenas de forma incremental quando o estado real mudar.
7. Abrir **sessão/chat novo por tarefa** para evitar carregar histórico acumulado.

## Escolha de Modelo por Complexidade
- **Econômico:** ajustes de CSS, textos, docs e renomeações simples.
- **Intermediário:** componentes React, serviços isolados e correções de bug localizadas.
- **Avançado:** arquitetura, refatorações grandes no motor, multiplayer e bugs complexos.

## Fluxo de Issues (Lotes Semanais)
- **Fila única:** GitHub Issues com as labels `gameplay`, `visual` e `urgente`.
- **Listar a fila:** `gh issue list --state open --label <gameplay|visual|urgente>`
- **Cadência:** 2x por semana (1 lote por tema, chat novo por rodada) — `gameplay` (regras/motor/tutorial/IA) e `visual` (UI/CSS/cartas/assets).
- **Via `urgente`:** somente para bug crítico que trava partida ou quebra produção (fura a fila semanal).
- **Entrega:** 1 PR por lote, referenciando `Fixes #<id>` para cada Issue resolvida, e atualizar `STATE.md` ao encerrar.

## Invariantes (Não Quebrar)
- **Balanceamento:** não alterar custos, atributos, efeitos ou regras do Ricardo sem aprovação explícita.
- **IDs internos estáveis:** preservar `human`, `elf`, `vampire`, `werewolf`, `dwarf` e IDs de cartas (`h*`, `e*`, `v*`, `w*`, `d*`, `vs*`, `ws*`, etc.) para não quebrar contas, decks e multiplayer.
- **Cânone:** não inventar respostas para as 3 questões em aberto (exploração do éter, reprodução dos Eterianos, funcionamento completo das barreiras) e não expor conteúdo privado do RPG.
- **Legacy harness:** não remover `index.html` nem `src/factions/art-manifest.json` sem migrar `tests/engine/legacy-harness.ts` e `tests/engine/catalog.test.ts`.
