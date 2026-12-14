# Auditoria de Segurança Multiplayer & Arquitetura Autoritativa (P2.4)

Este documento registra a auditoria de segurança do multiplayer e da persistência em nuvem sobre o contrato atual (`database.rules.json`, `src/multiplayer/pvp.ts`, `src/services/battle.ts`, `src/services/firebase.ts`, `src/services/progression.ts`), sem alterar regras de produção ou a mecânica das partidas nesta etapa.

---

## 1. Resumo Executivo

O multiplayer atual em `database.rules.json` funciona em modelo **cliente-confiável (peer state relay)** via Realtime Database (`rooms/$code` e `users/$uid`). Esse modelo viabiliza partidas rápidas entre amigos sem backend dedicado, porém **não oferece garantias contra manipulação maliciosa de cliente, leitura de informações ocultas ou adulteração de progresso**.

---

## 2. Auditoria por Eixo

### 2.1. Privacidade das mãos e decks adversários — **CRÍTICA**
- **Evidência:**
  - `database.rules.json` (L22–24): `rooms/$code` possui `.read: "$code.matches(/^[A-Z0-9]{4}$/)"`.
  - `src/multiplayer/pvp.ts` (`createRoom`, `joinRoom`, `publishState`): grava `hostDeck`, `guestDeck` e `state` contendo `host.hand`, `host.deck`, `guest.hand` e `guest.deck` no mesmo nó `rooms/$code`.
- **Risco:** qualquer cliente (autenticado ou anônimo) com o código de 4 caracteres — ou consultando a sala durante a partida — lê integralmente as cartas na mão e a ordem exata do baralho do oponente em texto claro. Confirmado empiricamente no Firebase RTDB Emulator oficial via leitura REST sem autenticação.

### 2.2. Autorização de acesso às salas — **ALTA**
- **Evidência:**
  - `database.rules.json` (L22–31): nenhuma regra exige `auth != null` nem restringe quais campos `host` ou `guest` podem alterar.
  - Códigos têm 4 caracteres de alfabeto de 30 símbolos (`30^4 = 810.000` combinações possíveis em `generateRoomCode`), sem rate-limit por sala ou TTL obrigatório.
- **Risco:** terceiros não participantes podem enumerar ou interceptar salas ativas, injetar `status: "finished"`, apagar a sala (`!newData.exists()`) ou sobrescrever `presence/{host,guest}` e `rematch`.

### 2.3. Validação de identidade e participação — **ALTA**
- **Evidência:**
  - `src/multiplayer/pvp.ts`: o papel (`"host"` / `"guest"`) e o dono do turno são declarados pelo cliente sem `hostUid` / `guestUid` vinculados ao token Firebase Auth.
- **Risco:** em ambientes sem autenticação obrigatória na sala, um terceiro cliente pode publicar estado passando-se pelo `host` ou pelo `guest`, ou entrar em uma sala já ocupada por dois jogadores.

### 2.4. Integridade das ações, turnos e resultados — **CRÍTICA**
- **Evidência:**
  - `src/multiplayer/pvp.ts` (`publishState`) envia o objeto `PvpWireState` completo (HP, elixir, tabuleiro, mão, relógio, `over`, `activeRole`, `matchId`).
  - `src/services/battle.ts`: `playHandCard`, `performAttack`, `useHeroPower`, `startTurn`, `forfeitPvpMatch` e o PRNG (`Math.random` no cliente) executam no navegador de cada jogador.
- **Risco:** um cliente modificado pode alterar HP do oponente para `0`, fabricar cartas lendárias na mão, manipular compras/RNG ou publicar `over: true` com vitória forjada. Além disso, em desconexão silenciosa ou perda simultânea de rede antes do `publishState`, a detecção de vitória depende do retorno de um dos clientes ou do `onDisconnect` de presença.

### 2.5. Proteção de moedas, recompensas e progressão — **ALTA**
- **Evidência:**
  - `database.rules.json` (L8–17): `users/$uid` permite `.write: "auth != null && auth.uid === $uid"`, apenas limitando `moedas` ao intervalo `0..9999999` e exigindo `config.hasChildren()`.
  - `src/services/progression.ts` (`recordMatchResult`, `pullGacha`, `exchangeFragments`, `redeemVeteranPack`) e `src/services/firebase.ts` (`syncProfileToCloud`): todo cálculo de economia, sorteio de gacha, XP do Passe de Batalha, conquistas e gravação de `moedas`, `owned`, `heroes`, `freePulls` e `lastPvpEnd` ocorre no cliente.
- **Mitigação atual (integridade funcional / anti-bug):**
  - `users/$uid` possui isolamento estrito entre contas (`auth.uid === $uid`), impedindo um usuário B de ler ou gravar no perfil do usuário A (validado no RTDB Emulator).
  - `progressionService.recordMatchResult` usa chave idempotente `pvpMatchKey = "${roomCode}:${pvpMatchId}"` gravada em `prog.lastPvpEnd`, impedindo recompensa duplicada em `reload()`, reconexão à sala encerrada ou reentrega de snapshot.
- **Risco residual:** essa proteção impede bugs e duplicações acidentais em clientes legítimos, mas **não impede fraude intencional** via DevTools/REST usando o próprio token de `auth.uid`, já que o usuário autenticado tem permissão de escrita direta sobre o próprio nó `users/$uid`.

### 2.6. Higiene de Ambiente Local (Resolvido na P2.4)
- Em P2.3, `pvpEmulator`, `rtdbEmulator` e `VITE_FIREBASE_DATABASE_EMULATOR_HOST` podiam ser aceitos fora de verificação explícita de hostname local.
- Em P2.4, `src/services/localEmulator.ts` restringe estritamente `connectAuthEmulator`, `connectDatabaseEmulator` e `?pvpEmulator=` a `127.0.0.1` / `localhost`, rejeitando origens não locais em runtime de produção.

---

## 3. Matriz de Riscos

| Área | Severidade | Mitigado na P2.4? | Status / Observação |
| :--- | :--- | :--- | :--- |
| Emuladores expostos fora de localhost | Baixa → **Resolvida** | Sim | `localEmulator.ts` bloqueia hosts não locais |
| Isolamento entre contas (`users/$uidA` × `$uidB`) | Baixa | Sim | Rejeitado por `database.rules.json` (validado no emulador) |
| Recompensa duplicada por reload/reconexão | Média → **Mitigada (UX)** | Sim | Chave `roomCode:matchId` em `lastPvpEnd` |
| Exposição de mão/deck adversário em `rooms/$code` | **Crítica** | Não | Requer servidor autoritativo + projeção por jogador |
| Acesso não autenticado / enumeração em `rooms/$code` | **Alta** | Não | Requer `auth != null`, `hostUid`/`guestUid` e código >= 6 chars |
| Estado/RNG/vitória confiados ao cliente | **Crítica** | Não | Requer execução de `src/engine/` no servidor |
| Economia (`moedas`, `owned`, `pass.xp`) gravável pelo usuário | **Alta** | Não | Requer `users/$uid/economy` `.write: false` + Admin SDK |

---

## 4. Proposta de Arquitetura Autoritativa (Para Aprovação Prévia — P2.5+)

> **Importante:** esta proposta envolve alteração estrutural de backend, regras do Firebase (`database.rules.json`) e custo operacional de Cloud Functions/Cloud Run. **Não foi implementada na P2.4** e aguarda aprovação explícita antes da execução.

### 4.1. Reuso Integral do Motor Puro (`src/engine/`)
Como `src/engine/` já é 100% puro (sem `window`, `DOM`, `localStorage` ou `setTimeout` — verificado continuamente por `tests/engine/engine.test.ts`) e possui paridade estrita com o catálogo por IDs (`CARDS_BY_ID`, `HEROES_BY_ID`, `FactionId`), o **mesmo código** (`createGame`, `playCard`, `performAttack`, `useHeroPower`, `startTurn`, `startAttackPhase`, `endTurn`, `executePendingTarget`) pode rodar diretamente em **Node.js / TypeScript** no backend (Cloud Functions v2 ou serviço Cloud Run), sem depender de nomes narrativos.

### 4.2. Modelo de Dados Segmentado no RTDB

```text
matches_private/{matchId}            # .read: false, .write: false (Admin SDK only)
  ├── seed, rngState
  ├── hostUid, guestUid
  ├── gameState                      # GameState completo com decks e mãos reais
  └── matchNonce

matches_public/{matchId}             # .read: auth != null && isParticipant(auth.uid)
  ├── v, matchId, status, activeRole, day, hour, turnCount, over, winnerUid
  ├── host:  { hp, maxHp, shield, elixir, board, structure, handCount, deckCount, graveCount }
  └── guest: { hp, maxHp, shield, elixir, board, structure, handCount, deckCount, graveCount }

matches_hands/{matchId}/{uid}        # .read: auth != null && auth.uid === $uid; .write: false
  ├── hand: CardDef[]
  └── pendingTarget

match_intents/{matchId}/{uid}/{intentId} # .write: auth != null && auth.uid === $uid && !data.exists()
  └── { type: "playCard" | "attack" | "power" | "target" | "passTurn" | "abandon", payload, clientSeq }

users/{uid}/
  ├── profile / config               # .read/.write: auth.uid === $uid (preferências de áudio, heróis UI)
  ├── decks                          # .write com validação ou via callable (checa posse contra economy/owned)
  └── economy                        # .read: auth.uid === $uid; .write: false (Admin SDK only)
        ├── gold, frag, freePulls, owned, heroes, tut, veteran, pass, stats, processedMatches/{matchKey}
```

### 4.3. Fluxo de Partida Autoritativa
1. **Pareamento / Entrada na Sala:** cliente chama callable `createMatchRoom` / `joinMatchRoom` (exige `auth != null`, gera token de sala de 6–8 caracteres ou fila pareada, vincula `hostUid` e `guestUid` de forma imutável, valida os decks enviados contra `users/{uid}/economy/owned`).
2. **Inicialização no Servidor:** servidor sorteia seed segura (`crypto.randomInt`), roda `createGame` de `src/engine/`, grava `matches_private/{matchId}`, publica projeção sanitizada em `matches_public/{matchId}` e entrega apenas a própria mão em `matches_hands/{matchId}/{uid}`.
3. **Execução de Turno/Ação:** cliente envia apenas a intenção (`playCard(handIndex)`, `attack(uid, target)`, `passTurn()`, etc.). Função autoritativa verifica `auth.uid === activeUid`, valida regra no motor TS, atualiza `matches_private`, atualiza `matches_public` + `matches_hands/{hostUid}` + `matches_hands/{guestUid}`.
4. **Encerramento e Economia Segura:** quando `state.over === true` (ou timeout de reconexão / abandono), o próprio servidor calcula e credita XP, ouro, conquistas e `processedMatches/{matchId}` dentro de `users/{uid}/economy` via transação do Admin SDK — eliminando qualquer escrita econômica pelo cliente.

### 4.4. Plano de Migração Incremental (Caso Aprovado)
1. **Fase A (Contas & Regras de Sala):** exigir `auth != null` para `rooms/$code`, gravar `hostUid`/`guestUid` e mover `economy` para caminho protegido contra escrita direta, mantendo funções `claimLogin`, `pullGacha`, `redeemVeteranPack`.
2. **Fase B (Motor PvP no Servidor):** extrair workspace/pacote compartilhado `@cronicas/engine` importado por Vite (offline/IA) e Cloud Functions/Cloud Run (PvP), com fila `match_intents` ou HTTPS callables com App Check.
3. **Fase C (Projeção Privada de Mão/Deck):** remover `hostDeck`, `guestDeck` e mão adversária de `matches_public`, alimentando `BattleScreen` por `matches_public` + `matches_hands/{uid}`.

---

## 5. Implementação P2.5 do Servidor Autoritativo & Provas no Emulador Oficial v2

Após a aprovação do desenho autoritativo, a base executável da **P2.5** foi implementada e validada localmente sem alterar produção (`firebase.json` e `database.rules.json` permanecem intactos):

### 5.1. Núcleo Puro e Projeção (`src/server/`)
- **`src/server/types.ts`:** contratos de `MatchIntent`, `ServerEconomyRecord`, `AuthoritativePrivateMatch`, `AuthoritativePublicView` (`handCount`/`deckCount` sem listas ocultas) e `AuthoritativePrivateHandView`.
- **`src/server/projection.ts`:** `projectPublicView` (remove integralmente `hand` e `deck` de `host` e `guest`) e `projectPlayerHand` (retorna `null` para qualquer `uid` fora da partida e filtra `pendingTarget` exclusivamente para o dono).
- **`src/server/authoritativeEngine.ts`:**
  - PRNG no servidor semeado por `crypto.randomInt`, códigos de partida de 6 caracteres (`generateMatchId`), validação de posse de cartas/heróis/facções em `validatePlayerLoadout`, bloqueio de 3º jogador (`409`) e de turno fora de hora (`403`).
  - Wrapper `withActivePerspective(state, role, fn)` para executar ações e `startTurn`/`endTurn` de `src/engine/` com a perspectiva do convidado quando necessário sem modificar o motor puro nem o balanceamento.
  - Passagem de turno já executa `startTurn` do próximo jogador no servidor, eliminando compra dupla em reconexões.
  - `settleMatchEconomy` liquida recompensas e conquistas somente no servidor usando chave idempotente `matchId:matchNumber` em `processedMatches`.
- **`src/server/rtdbBridgeServer.ts` & `src/multiplayer/authoritativeClient.ts`:** bridge HTTP autenticada via token Firebase Auth Emulator (`Authorization: Bearer <idToken>`) gravando via privilégio Admin no RTDB Emulator v2 e adapter tipado restrito a `127.0.0.1` / `localhost` no modo local.

### 5.2. Regras Candidatas v2 (`database.rules.v2.candidate.json`) & Provas Empíricas
Testado integralmente em `tests/server/authoritative-emulator.test.ts` via `npm run test:authoritative:emulator` contra **Firebase Auth Emulator (`127.0.0.1:9099`)** e **Firebase RTDB Emulator v2 (`127.0.0.1:9001`)**:
- Escrita direta de cliente em `users/$uid/economy/gold` retornou **HTTP `401`**, enquanto `users/$uid/config` permaneceu gravável (**HTTP `200`**).
- Leituras anônimas e de terceiro autenticado (`attacker`) em `matches_public/$id`, `matches_private/$id` e `matches_hands/$id/$uid` retornaram **HTTP `401`**.
- `host` leu `matches_public/$id` (sem cartas ocultas) e `matches_hands/$id/$hostUid` (**HTTP `200`**), mas foi bloqueado (**HTTP `401`**) ao tentar ler `matches_hands/$id/$guestUid`, `matches_private/$id` ou forjar `matches_public/$id/over = true`.
- Turnos `Host -> Guest -> Host` sincronizaram mãos isoladas (Guest recebeu 6ª carta sem exposição ao Host), avanço de relógio (`06h → 09h`), abandono com liquidação idempotente (`processedMatches["$id:1"] = true`, `+50` ouro e `pvpWins = 1`), revanche (`matchNumber: 2`, `processedMatches["$id:2"] = true`) e `409` na tentativa de duplo resgate do Pacote Veterano.
- **Pendente para produção (requer plano Blaze + deploy explícito):** empacotar `rtdbBridgeServer` com `firebase-admin` usando [`Dockerfile.pvp-server`](../Dockerfile.pvp-server) em Cloud Functions v2 / Cloud Run (ver [`docs/DEPLOY-AUTHORITATIVE-PVP.md`](DEPLOY-AUTHORITATIVE-PVP.md)), configurar `VITE_PVP_AUTHORITATIVE_URL` no frontend e somente então promover `database.rules.v2.candidate.json` sobre `database.rules.json`.

### 5.3. Integração da UI & Prova E2E em 2 Navegadores (P2.6)
- `src/multiplayer/pvp.ts` + `src/services/battle.ts` integram a interface ao fluxo autoritativo de forma opt-in (`?authServer=` local ou `VITE_PVP_AUTHORITATIVE_URL` HTTPS), preenchendo cartas adversárias apenas com contadores/placeholders opacos e enviando `MatchIntent` via HTTP autenticado.
- Validado com dois navegadores Chromium reais (`npm run test:e2e:authoritative` / `tests/e2e/pvp-authoritative-ui.spec.ts`) contra **Firebase Auth (`9099`)** + **RTDB v2 (`9001`)**: bloqueio HTTP `401` entre mãos no contexto real do navegador, turnos sincronizados via `onValue`, reload sem duplicação, liquidação atômica em `users/$uid/economy` (`gold = 10050`, `pvpWins = 1`) e revanche pela UI.


