# Arquitetura Técnica — Guerra das Cinco Coroas

Este documento registra as decisões de arquitetura, dependências e fontes de verdade da migração progressiva na branch `arch/vite-ts-migration`.

---

## 1. Governança e Fontes de Verdade

| Papel | Responsabilidade |
|---|---|
| **Ricardo** | Decisões de gameplay, regras de combate, habilidades e balanceamento de cartas/heróis. |
| **Codex** | Integração, revisão técnica e conciliação de PRs com a `main`. |
| **Branch `arch/vite-ts-migration`** | Migração modular (Vite + React + TypeScript + Vitest + Playwright), sem alterar a produção nem publicar regras Firebase. |

### Alerta Crítico: Divergência entre `8c454e84` (Visual) e `febf33d6` (Balanceamento)

Ao sincronizar `origin/main` após `70d5ba3`, identificou-se uma divergência importante que **não deve ser apagada nem misturada às cegas**:

1. **`8c454e84` (PR #9 — `Merge pull request #9 from ricsclf/ground-cards-modal-20261213`)** trouxe melhorias visuais em [assets/patio-marco.css](file:///assets/patio-marco.css) (ancoragem/sombras das unidades na arena) e no `index.html` (`#leaveGameVeil` / `#leaveGameModal` ornamentado com sigilo, vínculo `?v=grounding1` e botão `← Menu`).
2. **`febf33d6` (`Rebalanceamento DEF-escudo: DEF consumível, sem ignorar DEF, cartas sincronizadas com a planilha`)** aplicou o novo sistema de **DEF-escudo consumível** (eliminando ataques/efeitos que ignoravam DEF) e atualizou heróis e 135 cartas, **porém foi commitado a partir de uma cópia anterior do `index.html`**, removendo acidentalmente alterações visuais e estruturais dos PRs #5, #6, #8 e #9 (`#leaveGameVeil`, `#leaveGameModal`, `?v=grounding1` → `?v=mobile3`, `← Menu` → `Menu`, `?v=4k-20261213`).
   *(O arquivo `assets/patio-marco.css` atualizado por `8c454e84` permaneceu intacto porque `febf33d6` só alterou `index.html`.)*

**Regra adotada nesta arquitetura:**
- **Regras e balanceamento:** a fonte de verdade é o commit `febf33d6` (e commits posteriores de gameplay do Ricardo), sincronizado em `src/factions/*.json` via `npm run sync:legacy`.
- **Referência visual da arena e modal de saída:** a fonte de verdade é o commit `8c454e84` (junto ao Design System em `src/styles/tokens.css` / `previa/code/tokens.css`). O `index.html` atual de `main` **não** é usado como referência visual de interface.

---

## 2. Stack e Dependências

| Tecnologia | Versão | Responsabilidade na Arquitetura |
|---|---|---|
| **Vite** | `^6.2.1` | Build e dev server rápido; entrypoint `v2.html` isolado do `index.html` legado durante a transição. |
| **React** | `^19.0.0` | Telas e HUD (`lobby`, `battle`, `deckbuilder`, `gacha-pass`, `settings`), com acessibilidade, tipografia nítida e reflow responsivo. |
| **TypeScript** | `^5.8.2` (`strict: true`) | Motor puro determinístico (`src/engine/`) e catálogo tipado (`src/factions/`). |
| **GSAP** | `^3.12.7` | Timelines de combate, transições cinematográficas de tela e micro-animações da UI. |
| **Vitest** | `^3.0.8` | Testes unitários do catálogo e testes de paridade entre o motor legado e `src/engine/` em ambiente `node` (zero DOM). |
| **Playwright** | `^1.51.1` | Validação E2E nas 4 resoluções (`1920×1080`, `1440×900`, `1366×768`, `390×844`). |

### Decisões Técnicas Relevantes

1. **Extração dos 159 ativos base64 + Catálogo JSON (`scripts/sync-from-legacy.mjs`):**
   - Remove ~12,53 MB de strings base64 inline de um único HTML, extraindo imagens para `public/assets/extracted/{cards,heroes,misc}` e gerando JSONs ordenados para as 5 facções (135 cartas), 10 heróis, 11 palavras-chave e 3 dificuldades.
   - Permite manter paridade rápida com edições do Ricardo na `main` rodando apenas `git merge origin/main && npm run sync:legacy`.
2. **Ciclo 24h por Keyframes WebP (`public/assets/arena/cycle-*.webp`) vs. Vídeo 4K (`arena-ciclo-24h.mp4`):**
   - Diagnóstico em `index.html` (`syncSceneCycleVideo`) mostrou que o MP4 4K de **9,06 MB** era baixado via `fetch().blob()` na RAM apenas para exibir **8 frames congelados** com `vid.currentTime`.
   - Os 8 keyframes WebP (`1920×1080`) extraídos em `public/assets/arena/` somam **2,41 MB** (-73,4%), eliminam flicker de seek e funcionam em mobile sem decodificador H.264 pesado, servindo de ponte até a **Arena 2.5D em camadas** (especificada em `docs/ASSETS-25D-SPEC.md`).
3. **Escopo do PixiJS (adiado para Fase P2.2):**
   - Cartas, textos, tooltips e HUD permanecem em **React + CSS + GSAP**.
   - **PixiJS** entrará apenas como camada opcional dedicada a iluminação dinâmica de cenário 2.5D, névoa, partículas e shaders de feitiço na Arena quando o pacote de arte em camadas (`docs/ASSETS-25D-SPEC.md`) estiver pronto.
   - Blender, Topaz Video AI e rigging Spine/Rive permanecem fora do escopo atual (P0–P2).
4. **Firebase RTDB & Validação Server-Side:**
   - `database.rules.json` versionado isolando `/users/$uid` por `auth.uid` e validando estruturalmente `/rooms/$code` (mantendo compatibilidade com visitantes no PvP até ativação de Anonymous Auth — detalhes em `docs/FIREBASE-SECURITY.md`).
   - Regras de combate isoladas em TypeScript puro (`src/engine/`, zero DOM) para que o mesmo código possa rodar em servidor autoritativo (Cloud Run / PartyKit) na Fase 4 sem reescrever mecânicas.

---

## 3. Estrutura do Motor Puro (`src/engine/`) — P1.1

O motor segue o padrão **estado serializável + funções puras + fila de eventos**:

```text
Estado (GameState) + Ação (playCard / useHeroPower / performAttack / startAttackPhase / endTurn / runAiTurn)
        │
        ▼ (lógica 100% determinística, RNG injetável, zero DOM / window / setTimeout)
Novo Estado (GameState) + Eventos (GameEvent[])
```

- **`src/engine/types.ts`:** contratos de `GameState`, `PlayerState`, `MinionInstance`, `StructureState`, `PendingTarget` serializável e união `GameEvent`.
- **`src/engine/deck.ts`:** montagem/reembaralhamento de deck, compra inicial totalmente aleatória, compra, fadiga após 30 cartas resgatadas e progressão de elixir.
- **`src/engine/opening.ts`:** abertura normal estilo Hearthstone (P1 3 cartas; P2 4 + Moeda extra), mulligan único sem recomprar a mesma cópia física, Moeda especial fora do deck/fadiga e heurística determinística da IA.
- **`src/engine/clock.ts`:** ciclo 24h (`+3h`/rodada), dia/noite (`06h–17:59`), janela da meia-noite (`00h` e `03h`), bônus dos Lobisomens (`+3/+3/+3` e `Emboscada Lunar`) e reversão às `06h`.
- **`src/engine/damage.ts`:** implementação fiel do **DEF-escudo consumível** (`febf33d6`), passiva humana (`+2` dia / `+1` noite), passiva vampírica (queima solar `-5` e cura por aliado morto), `Espelho de Dor`, imunidade a feitiços, mortes e verificação de fim de partida.
- **`src/engine/structures.ts`:** Engenharia Ancestral dos Anões (`Torre Rúnica`, `Forja Ancestral`, `Balista`), reparo de durabilidade, substituição e disparo antes dos ataques ao passar o turno.
- **`src/engine/abilities.ts`:** resolução de todos os 64 Gritos de Guerra, 39 Feitiços e 10 Poderes de Herói das 5 facções, além da resolução de alvos pendentes.
- **`src/engine/combat.ts`:** criação de partida, invocação, fluxo de turno (`startTurn`, `startAttackPhase`, `endTurn`) e ataques com contra-ataque e `Provocação`.
- **`src/engine/ai.ts`:** decisão síncrona da IA (`facil`, `medio`, `dificil`) retornando lista de ações + eventos para playback animado posterior na UI.
- **`src/engine/index.ts`:** barrel público do motor.

---

## 4. Contrato de Paridade e Divergências para Revisão do Ricardo

Um harness isolado (`tests/engine/legacy-harness.ts`) executa o bloco de regras de `index.html` (`febf33d6`) dentro de `node:vm` usando exatamente o mesmo PRNG seedado do motor TypeScript (`tests/engine/parity.test.ts` + `tests/engine/engine.test.ts`), cobrindo:
- 100% dos valores distintos de `bc` (64), `spell` (39) e `power` (10) das 135 cartas / 10 heróis.
- DEF-escudo consumível, ciclo 24h, estruturas anãs, poderes de herói, infiltrado e simulação multi-turno de combate + IA nas 3 dificuldades.

### Divergências Texto × Execução encontradas em `febf33d6` — **Resolvidas no PR #13 (`14288ef` + `de1ece0`)**
Todas as 7 divergências levantadas em `febf33d6` foram decididas oficialmente pelo Ricardo em `docs/regras-2026-12-13-valores-oficiais.md` (PR #13 · `gameplay-ricardo`) e já estão sincronizadas em `src/engine/`, no catálogo gerado por `npm run sync:legacy` e na suíte `tests/engine/parity.test.ts`:

1. **Mártir Arcano (`deathGain`):** oficializado `+3` de elixir (custo `5`).
2. **Forja Ancestral (`forge`):** oficializado `+2` de escudo aliado e `−1` de DEF nos capangas inimigos.
3. **Ferreiro de Runas (`structBonusDmg`):** oficializado `+2` de dano (ou aumento equivalente na Forja) por ativação na próxima ativação.
4. **Fundação Sólida (`solidFoundation`):** oficializado `+2` proteções (`freeActivations += 2`).
5. **Marcha Forçada (`forcedMarch`):** oficializado `−2` de ATK em execução e texto.
6. **Drácula (`draculaDrain`):** oficializado custo `9` de elixir para alinhamento com a IA e uso humano.
7. **Sentinela do Juízo na IA (`snipePickAI`):** oficializada heurística de abate em `hp + def <= 6` sem `shieldNext`.

---

## 5. Serviço Centralizado de Áudio (`src/services/audio.ts`) — P1.2

Unifica música, 13 cues de interface/combate e paisagem sonora procedural em TypeScript estrito, com store reativa (`subscribe`/`getSnapshot` compatível com `useSyncExternalStore`):

- **Mixagem padrão (`DEFAULT_AUDIO_PREFS`):** Geral `80%`, Música `25%`, Efeitos `60%`, Ambiente `35%`, Interface `40%`, `muted: false`, `trackId: "auto"`.
- **Persistência e migração:** salva em `localStorage["g5c_audio_prefs"]` e migra chaves legadas (`cronicas-da-arena-audio-v1`, `bgmVol`) quando presentes; `resetDefaults()` restaura a mixagem oficial com música em `25%`.
- **Crossfade 2-canais & garantia de faixa única:** pool de 2 elementos `<audio>` com `transitionEpoch` monotônico para impedir sobreposição durante trocas rápidas de contexto (`menu` ↔ `combat`) e `duckMusic(ratio, durationMs)` para momentos de destaque.
- **Compatibilidade Safari / iPhone (iOS WebKit):**
  - Suporte a `AudioContext || webkitAudioContext` com desbloqueio automático no primeiro gesto do usuário (`pointerdown`/`touchstart`/`touchend`/`click`/`keydown`) + buffer silencioso de 1 sample.
  - Como o iOS ignora alterações em `HTMLAudioElement.volume`, cada canal `<audio>` é conectado via `MediaElementAudioSourceNode -> GainNode -> musicBus -> masterGain -> limiter -> destination` (com fallback automático para `.volume` caso `createMediaElementSource` não esteja disponível).
  - Atributo `playsInline` / `playsinline`, tratamento silencioso de promessas rejeitadas (`NotAllowedError`) com retomada no `unlock()`, e suspensão/retomada limpa em `visibilitychange`.
- **Ponte de mídia no Vite (`vite.config.ts`):** `legacyMediaBridge()` serve `/assets/trilha-*.mp3` (incluindo `Range` HTTP 206 para Safari/iOS) e `/previa/{marca.png,scenarios/*,heroes-full/*,art/*}` em dev/preview e copia apenas os ativos necessários para `dist/` no build, evitando duplicar binários no Git e mantendo intactos `assets/` e `previa/`.

---

## 6. Interface React Nativa sem Iframe & Serviços (`P1.3`)

- **Eliminação completa de `<iframe>` em `v2.html`:** o lobby cinematográfico e todas as telas secundárias rodam nativamente em React 19 + Design System (`src/styles/tokens.css`, `src/styles/ui.css`, `src/styles/lobby.css`) sobre palco Canvas 2D + GSAP (`src/components/CinematicBackdrop.tsx`) respeitando qualidade visual (`Alto` / `Reduzido` / `Desativado`) e `prefers-reduced-motion`.
- **Navegação centralizada (`src/services/navigation.ts`):** histórico, sincronização `#/<tela>` + `popstate`, controle contextual de `Esc` (abre/fecha Menu de Pausa apenas em partida ativa) e bloqueio contra saída/recarregamento acidental (`beforeunload` + `ConfirmModal` ornamentado **Abandonar batalha?**).
- **Progressão e Economia (`src/services/progression.ts`):** compatível com `localStorage["cronicas-da-arena-progresso-v1"]` e `customDecks` (`cronicas-da-arena-decks-v1`), validando baralhos de 12 cartas (`8 capangas + 4 feitiços`), Invocações (`50/35/10/4/1%`, garantia no pacote 10x, loja de fragmentos), Passe de Batalha (`49 dias / 50 níveis + pós-50`), Login Diário (`30d + Novato 7d`) e Pacote Veterano.
- **Firebase & PvP sob demanda (`src/services/firebase.ts`, `src/multiplayer/pvp.ts`):** inicialização lazy via dynamic `import("firebase/*")` somente ao autenticar ou abrir/entrar em sala PvP de 4 caracteres, mantendo visitante local 100% funcional offline sem alterar dados ou regras de produção.
- **Compatibilidade CI (PR #12):** `playwright.config.ts` usa `channel: process.env.CI ? undefined : "chrome"` para rodar localmente no Google Chrome e no runner `ubuntu-latest` de `.github/workflows/architecture.yml`.

---

## 7. Tela de Batalha React (`BattleScreen` + `BattleController`) — P2.1

Conecta a UI em React diretamente ao motor puro `src/engine/` sem `<iframe>` e sem duplicar regras de combate:

- **`src/services/battle.ts` (`createBattleController` / `battleController`):** store reativa (`subscribe`/`getSnapshot` estável para `useSyncExternalStore`) que encapsula `GameState`, gerencia seleção de atacante e alvos (`PendingTarget` + poderes com alvo `sacrifice`, `draculaDrain`, `lunaAmbush`), dispara `startAttackPhase` antes de ataques aliados, drena eventos do motor (`drainEvents`) para badges flutuantes, log de combate, toasts e cues de áudio, e respeita o estado de **Pausa** (adiando a resposta da IA contra máquina enquanto pausado).
- **`src/screens/BattleScreen.tsx` + `src/styles/battle.css`:** layout jogável em 3 faixas (`100dvh` no desktop; scroll seguro em mobile) com placa do adversário clicável como alvo de ataque, indicador do relógio 24h (`Dia · Hora · Fase`), arena panorâmica WebP (`/assets/arena/cycle-*.webp`) reativa ao relógio, duas raias de até 4 capangas + estrutura anã, doca unificada com elixir (`assets/ui/ui-elixir-flask.png`), medalhão de poder de herói, mão centralizada com nomes sem truncamento, botão Passar Turno, drawer de Log e modal de fim de partida.
- **Integração com Progressão (`progressionService.recordMatchResult`):** contabiliza missões diárias, semanais, conquistas e recompensas das 4 fases do Tutorial (desbloqueio de povos + giros grátis + 100 ouro).

---

## 8. Arena 2.5D, PvP Realtime Sync & Code-Splitting — P2.2

- **Palco 2.5D plugável (`src/animations/arenaVfx.ts`, `src/components/ArenaStage25D.tsx`):**
  - Define o contrato `ArenaVfxAdapter` (`init`, `setMood`, `triggerBurst`, `destroy`) preparado para troca futura para PixiJS quando os ativos em camadas de `docs/ASSETS-25D-SPEC.md` chegarem.
  - A implementação atual em Canvas 2D otimizado renderiza feixes solares diurnos (`06h–15h`), névoa crepuscular/lunar (`18h–03h`), vagalumes e bursts reativos ao combate respeitando `visualPrefsService` (`Alto`, `Reduzido`, `Desativado`).
  - As trocas entre os 8 keyframes WebP 24h usam 2 camadas `<img>` sobrepostas com crossfade suave mantendo a arquitetura fixa sem cortes.
- **PvP Realtime Sync (`src/multiplayer/pvp.ts`, `src/services/battle.ts`):**
  - `buildPvpSnapshot` e `adoptPvpSnapshot` serializam `GameState` por papel (`host` / `guest`), espelham a visão local (`player` vs `ai.isRemote = true`), aplicam controle anti-eco por versão monotônica `v` e confirmam início de turno (`awaitingStart: null`) para impedir compra dupla em reconexões, mantendo compatibilidade estrita com `database.rules.json` (`/rooms/$code` com `createdAt`, `hostRace`, `status`, `presence/{host,guest}`).
- **Code-Splitting (`src/App.tsx`, `vite.config.ts`):**
  - Telas internas e `BattleScreen` são carregadas sob demanda via `React.lazy` + `Suspense`, com `manualChunks` separando `vendor-react` e `vendor-gsap` e carregamento lazy de Firebase apenas sob ação do usuário.

---

## 9. Estabilização P2.3 (`sync/gameplay-ricardo-p23`)

- **Sincronização do PR #13 (`origin/gameplay-ricardo`, commits `14288ef` + `de1ece0`):**
  - Merge isolado em `sync/gameplay-ricardo-p23` preservando `arch/vite-ts-migration` (`0e8ffa1`) e `main`.
  - Catálogo (`src/factions/*.json`) regenerado exclusivamente via `npm run sync:legacy` incorporando os atributos atualizados de capangas e as 7 decisões oficiais.
  - Motor puro atualizado em `src/engine/{damage,structures,abilities,ai}.ts`, com suíte de paridade estrita legado × TS ampliada em `tests/engine/parity.test.ts`.
- **Auditoria do PR #12 (`origin/integration/p0`, Codex):**
  - `.github/workflows/architecture.yml` executa `npm run test:e2e` em `ubuntu-latest` sem instalar o navegador antes (`npx playwright install --with-deps chromium`), o que deve ser corrigido ao integrar o PR #12.
  - `docs/GAME-RULES.md` ainda referencia a base `febf33d` e deverá ser atualizado para `de1ece0` após o merge do PR #13.
- **Emulador RTDB & Validação PvP com 2 Clientes Independentes:**
  - `src/services/firebase.ts` agora conecta ao Firebase Realtime Database Emulator oficial via `connectDatabaseEmulator` quando `VITE_FIREBASE_DATABASE_EMULATOR_HOST` ou `?rtdbEmulator=host:port` estiver configurado.
  - `src/multiplayer/pvp.ts` abstrai a comunicação em `PvpRoomTransport`, com suporte a `?pvpEmulator=http://127.0.0.1:<port>` (REST RTDB em localhost) e reconexão sem sobrescrever deck/raça quando `status === "playing"` (`joinRoom` + `reconnectRoom`).
  - Como o ambiente local não possui JRE (necessário ao `firebase emulators:start`), a validação E2E em `tests/e2e/pvp-two-clients.spec.ts` sobe um servidor Node HTTP local em `127.0.0.1` que aplica estritamente todas as regras de `database.rules.json` e testa dois `BrowserContext` independentes: rejeição de códigos/status inválidos (`403`), criação/entrada de sala, entrada na arena, passagem de turno com confirmação (`awaitingStart: null`), `reload()` + reconexão do convidado sem compra dupla e abandono pelo anfitrião com `presence/host: false`.

---

## 10. Estabilização e Segurança Multiplayer (P2.4)

- **Emuladores Oficiais Local-Only (`firebase.emulators.local.json`, `scripts/run-firebase-emulator-tests.mjs`):**
  - OpenJDK 21 (`21.0.13.1`) e Firebase CLI (`15.39.0`) configurados localmente sem alterar `firebase.json` ou `database.rules.json`.
  - O script `npm run test:e2e:emulator` sobe os emuladores oficiais de **Authentication (`127.0.0.1:9099`)** e **Realtime Database (`127.0.0.1:9000`)** aplicando `database.rules.json` e executa `tests/e2e/pvp-official-emulator.spec.ts`.
  - `src/services/localEmulator.ts` restringe estritamente `connectAuthEmulator`, `connectDatabaseEmulator` e `?pvpEmulator=` a `127.0.0.1` / `localhost`, bloqueando redirecionamento em domínios públicos de produção.
- **Bug real capturado pelo RTDB Emulator oficial (`normalizePlayerState`):**
  - O servidor HTTP simulado preservava arrays vazios (`[]`) e chaves `null`, mascarando o comportamento real do Firebase RTDB, que remove propriedades `[]`/`{}`/`null` ao armazenar e sincronizar via `onValue`. Isso deixava `board`, `graveyard`, `bcEvents` e `log` como `undefined` no cliente convidado ao entrar na arena. Corrigido em `adoptPvpSnapshot()` / `normalizePlayerState()` (`src/multiplayer/pvp.ts`) e coberto por teste unitário em `tests/engine/pvp-sync.test.ts`.
- **Estabilidade de Sessão PvP, Abandono, Revanche e Conta (`src/multiplayer/pvp.ts`, `src/services/battle.ts`, `src/services/progression.ts`, `src/services/firebase.ts`):**
  - `onDisconnect(rooms/$code/presence/$role).set(false)` registrado no RTDB oficial e persistência de papel/sala em `sessionStorage["g5c_pvp_session"]` para permitir **reconexão simultânea** de Anfitrião e Convidado sem perder papel nem duplicar compras.
  - Abandono chama `forfeitPvpMatch()` publicando `over: true` (`status: "finished"`) antes de `leaveRoom()`. Revanche sincronizada em `rematch/{host,guest}` incrementa `matchId` mantendo `v` monotônico e resetando o estado do resultado.
  - Deduplicação idempotente de recompensas PvP no cliente via `pvpMatchKey = "${roomCode}:${pvpMatchId}"` em `prog.lastPvpEnd` impede contagem repetida após `reload()` ou reconexão à sala encerrada, preservando contagem separada para a revanche.
  - Conta em nuvem sincroniza e restaura `progresso`, `config/decks` (validados via `applyCloudDecks`), `config/audio` (`applyRemotePrefs`) e `config/heroes`.

### Matriz de Evidências (Validado × Simulado × Pendente)
1. **Validado no Firebase Emulator Suite Oficial (`Auth + RTDB` — `npm run test:e2e:emulator`):**
   - Fluxo PvP com 2 clientes independentes (`Host` e `Guest`): criação/entrada de sala, entrada na arena, passagem de turno com confirmação `awaitingStart: null`, avanço de relógio (`06:00 → 09:00`), desconexões simultâneas com reconexão sem compra dupla, abandono pelo convidado, anti-duplicação de vitória/XP após recarregamento, revanche (`matchId: 1 → 2`) e limpeza de `presence`.
   - Persistência de conta, coleção, decks customizados, áudio (`40%`) e progresso em `users/$uid` com restauração em segundo navegador limpo (`localStorage` vazio) e bloqueio HTTP `401` cross-user (`users/$uidA` inacessível por usuário B).
   - Evidência empírica de leitura REST anônima de `rooms/$code` expondo `hostDeck`, `guestDeck` e `state.{host,guest}.hand` sob `database.rules.json` atual.
2. **Validado no Servidor HTTP Simulado + Vitest (`npm run test:e2e`, `npm test`):**
   - `tests/e2e/pvp-two-clients.spec.ts` (rejeição HTTP `403` de regras de sala no servidor local, turnos, reconexão e abandono — complementar para CI rápida sem JRE) e `tests/e2e/p0-baseline.spec.ts`.
   - 45 testes unitários/paridade (`npm test`), incluindo normalização RTDB, restrição de emulador a localhost, revanche e anti-duplicação.
3. **Pendente (Proposta para Aprovação Prévia — `docs/MULTIPLAYER-SECURITY.md`):**
   - Migração para servidor autoritativo (Cloud Functions v2 / Cloud Run reutilizando `src/engine/`), separação RTDB `matches_private` / `matches_public` / `matches_hands/{uid}`, autenticação obrigatória em salas e bloqueio de escrita direta em `users/$uid/economy`.

---

## 11. Motor PvP Autoritativo & Regras v2 em Emulador (P2.5)

- **Camada de Servidor Pura (`src/server/`):**
  - `src/server/types.ts`, `src/server/projection.ts`, `src/server/authoritativeEngine.ts` e `src/server/rtdbBridgeServer.ts` executam `src/engine/` integralmente no backend sem DOM, sem alterar nenhuma regra, carta ou equilíbrio em `src/engine/`.
  - `withActivePerspective` permite rodar `playCard`, `executePendingTarget`, `performAttack`, `useHeroPower`, `endTurn` e `startTurn` sob a perspectiva canônica de `host` e `guest` mantendo `endsRound` intacto (`06:00 → 09:00` ao fim da rodada).
  - Hidratação segura em `normalizePrivateMatch()` restaura `[]` e `null` suprimidos pelo Firebase RTDB real antes de cada intenção.
- **Isolamento de Build Cliente (`dist/`):** `src/server/*` não entra no bundle de produção do Vite; o cliente comunica via contratos tipados em `src/multiplayer/authoritativeClient.ts` (restrito a localhost no ambiente local via `localEmulator.ts`).
- **Regras Candidatas v2 (`database.rules.v2.candidate.json` + `firebase.emulators.v2.local.json`):**
  - Mantém `database.rules.json` intacto e valida em emulador oficial separado (`127.0.0.1:9099` Auth + `127.0.0.1:9001` RTDB via `npm run test:authoritative:emulator`) privacidade estrita por jogador (`matches_hands/$matchId/$uid`), bloqueio de `matches_private`, bloqueio de escrita em `users/$uid/economy` e liquidação idempotente no servidor (`processedMatches`).
- **O que permanece pendente antes de produção:** implantação em Cloud Functions v2 / Cloud Run (plano Blaze), ligação da UI `BattleScreen` ao fluxo autoritativo e promoção aprovada de `database.rules.v2.candidate.json`.

---

## 12. Integração UI Autoritativa, E2E 2 Navegadores e Runbook Cloud Run (P2.6)

- **Integração Opt-in Cliente × Servidor (`src/services/firebase.ts`, `src/multiplayer/authoritativeClient.ts`, `src/multiplayer/pvp.ts`, `src/services/battle.ts`, `src/App.tsx`, `src/screens/PvpScreen.tsx`):**
  - Modo selecionado automaticamente por `resolveAuthoritativeServerUrl()` via `VITE_PVP_AUTHORITATIVE_URL` (produção HTTPS) ou `?authServer=http://127.0.0.1:<port>` (somente localhost); sem a URL, todo o fluxo `legacy-rtdb` permanece intacto.
  - Em modo autoritativo: `PvpScreen` usa códigos de 6 caracteres; `pvp.ts` assina dois listeners `onValue` sincronizados por versão (`matches_public/$matchId` + `matches_hands/$matchId/$uid`); `battle.ts` monta `buildDisplayStateFromAuthoritative()` com placeholders opacos (`__hidden_*`) para cartas ocultas do adversário e despacha intenções (`MatchIntent`) via `POST /api/matches/:id/intent` sem calcular dano/RNG localmente.
  - Liquidação econômica e projeções ocorrem atomicamente em uma única gravação `adminPatch` no `rtdbBridgeServer.ts`, garantindo que `users/$uid/economy` já esteja atualizado no instante em que a vitória aparece na tela.
- **Validação End-to-End com 2 Navegadores no Emulador v2 (`npm run test:e2e:authoritative` / `tests/e2e/pvp-authoritative-ui.spec.ts`):**
  - `scripts/run-authoritative-ui-e2e.mjs` sobe `cloudEntry.ts` via `vite.ssrLoadModule` sobre Auth (`127.0.0.1:9099`) + RTDB v2 (`127.0.0.1:9001`, `database.rules.v2.candidate.json`) e testa dois `BrowserContext` Chromium reais sem erros de console/página: cadastro/economia no servidor, lobby de 6 caracteres, bloqueio `401` cross-hand no navegador, passagem de turno com compra isolada, `reload()` do convidado sem duplicação, avanço de relógio (`06:00 → 09:00`), abandono com `gold = 10050` e `pvpWins = 1`, e revanche pela UI (`Dia 1 · 06:00`, 5 cartas).
- **Empacotamento e Runbook (`src/server/cloudEntry.ts`, `Dockerfile.pvp-server`, `docs/DEPLOY-AUTHORITATIVE-PVP.md`):**
  - Entrypoint HTTP portável (`/healthz` + CORS configurável), `Dockerfile.pvp-server` (`node:22-alpine`) e guia completo de cutover e rollback versionados sem executar deploy em produção.

---

## 13. Migração Narrativa e Editorial: Eterianos & Orcs (P2.7)

- **Camada Editorial Centralizada (`src/editorial/`):**
  - `src/editorial/types.ts`, `src/editorial/migracao-54.json`, `src/editorial/catalog.ts` e `src/editorial/service.ts` implementam sobreposição de nomes, descrições, detalhes, classificação tática, vínculos com a enciclopédia (`loreId`, `canonId`, `people`, `affinity`, `institution`, `era`) e rotas de arte para as **54 cartas**, **4 heróis** (`noctis` → *Arconte Noctis*, `dracula` → *Vesperion, Portador da Brecha*, `fenris` → *Korgath, Arauto da Noite*, `luna` → *Zara, Sentinela do Eclipse*) e **2 facções** (`vampire` → *Eterianos*, `werewolf` → *Orcs*).
  - **Imunidade ao `npm run sync:legacy`:** `src/factions/*.json` e `scripts/sync-from-legacy.mjs` não foram alterados; a camada `@editorial` é aplicada em runtime mantendo 100% dos IDs internos, `src/engine/` e `src/server/` intocados.
  - **Reversibilidade e Compatibilidade:** chave de versão `"canon-v2"` (padrão) / `"legacy-v1"` (`g5c_editorial_version` / `?editorial=legacy-v1`); saves, decks, coleções e progressão existentes com chaves legadas seguem funcionando sem migração de dados.
  - **Tradução de Apresentação de Combate:** `translateCombatText`, `getUnitDisplayName` e `getUnitArtPath` convertem logs, toasts, alvos pendentes e fichas invocadas (`Morto-Vivo` → `Eco Astral`, `— Alma` → `— Eco`) na UI sem modificar o motor ou servidor autoritativo.
- **Manifestos e Auditoria:** documentados em `docs/MIGRACAO-ETERIANOS-ORCS.md` e `docs/ARTE-ETERIANOS-ORCS-MANIFESTO.md`.





