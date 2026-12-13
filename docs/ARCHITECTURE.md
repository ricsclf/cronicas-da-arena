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
- **`src/engine/clock.ts`:** ciclo 24h (`+3h`/rodada), dia/noite (`06h–17:59`), janela da meia-noite (`00h` e `03h`), bônus dos Lobisomens (`+3/+3/+3` e `Emboscada Lunar`) e reversão às `06h`.
- **`src/engine/damage.ts`:** implementação fiel do **DEF-escudo consumível** (`febf33d6`), passiva humana (`+2` dia / `+1` noite), passiva vampírica (queima solar `-5` e cura por aliado morto de dia), `Espelho de Dor`, imunidade a feitiços, mortes e fadiga.
- **`src/engine/structures.ts`:** Engenharia Ancestral dos Anões (`Torre Rúnica`, `Forja Ancestral`, `Balista`), reparo de durabilidade, substituição e disparo antes dos ataques ao passar o turno.
- **`src/engine/abilities.ts`:** resolução de todos os Gritos de Guerra, Feitiços e os 10 Poderes de Herói das 5 facções, além da resolução de alvos pendentes.
- **`src/engine/combat.ts`:** criação de partida, compra de cartas, elixir por turno, invocação, fluxo de turno e ataques com contra-ataque e `Provocação`.
- **`src/engine/ai.ts`:** decisão síncrona da IA (`facil`, `medio`, `dificil`) retornando sequência de ações + eventos para playback animado posterior na UI.

---

## 4. Contrato de Paridade (`tests/engine/parity.test.ts`)

Um harness isolado (`tests/engine/legacy-harness.ts`) executa o bloco de regras de `index.html` (`febf33d6`) dentro de `node:vm` usando exatamente o mesmo PRNG seedado do motor TypeScript e compara estados normalizados para garantir 0% de regressão silenciosa em mecânicas.
