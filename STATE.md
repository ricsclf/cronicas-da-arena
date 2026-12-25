# STATE.md — Estado Atual

- **Combate** — cartas e poder na fase principal, depois ataques e passagem explícita mesmo sem capangas. Ataques restantes são resolvidos ao confirmar.
- **Difícil** — 30 de vida e busca de sequências sem acesso à mão adversária ou à ordem das compras. O tutorial mantém seu roteiro.
- **Balanceamento** — custos e efeitos atualizados pela planilha. Elfos economizam 1 por carta élfica às 06h e 09h. Sol causa 5 aos Eterianos.

- **Branch principal:** `main` (deploy automático em `https://jogo-de-cartas-pvp.web.app/`).
- **Entrada principal:** `v2.html` (React + TypeScript + Vite). `index.html` (13 MB) é legado mantido apenas para harness/scripts antigos.
- **Tela inicial:** facção padrão **Ferrolume (`dwarf`)**, com vídeo `public/assets/lobby/ferrolume.mp4` (`src/components/Ferrolume.tsx`, PR #53).
- **Arena:** animação 2.5D `animateImperial` integrada em `src/components/ArenaStage25D.tsx`.
- **Cartas e modais:** template `ArcaneCard` em pergaminho/tarô alinhado em grade; `CardInspectModal` horizontal no desktop e tela cheia sem scroll no mobile; jogada em **1 clique** na mão da batalha (`?`/nome/clique-direito para detalhes).
- **Testes:** `npm run typecheck`, `npm run build` e `npm test` (Vitest) passando verdes após ajuste dos 3 testes defasados pelo rebalanceamento/tutorial de 19/12.
- **Missões e mapa (#66, #67, #74):** rota `#/missions` (`src/screens/MissionMapScreen.tsx`) com os 5 lugares, pinos e detalhe; diárias, semanais e as 5 fases do tutorial (História) aparecem com progresso, recompensa e o que falta. A TopBar tem botão `Missões`; a Home tem atalho no menu e resumo (`src/services/missionBoard.ts`). O Login Diário fica dourado com selo "Resgatar" na TopBar enquanto houver recompensa (`data-claimable`).
- **Testes novos:** `tests/engine/missions-map.test.ts` (quadro puro) e `tests/e2e/missoes-mapa.spec.ts` (destaque do login, Home → mapa, progresso salvo).
- **Raios de ataque (#61):** `attackFx` no snapshot + `src/components/AttackVfxLayer.tsx`; ataque de capanga sai da arte da carta e usa variante por povo (sagrado, natureza, sangue, impacto, runas); poderes de herói saem do retrato e têm estilo por poder (rajada/feixe verde, relâmpago violeta, lunar azul, sangue, ondas sonoras). O evento `ability` leva `targets` e entra antes do dano; `is-attacking`/fila de passos preservadas. Testes: `tests/engine/efeitos-ataque.test.ts` e `tests/engine/efeitos-ataque-dom.test.ts`.
- **Código morto removido:** `src/factions/visual-defs.json` (1.079 linhas sem imports).

## Dívida Técnica Mapeada (Próximas Sessões)
1. Consolidar os 5 arquivos CSS da batalha (`battle.css` + `imperial-*.css`) para eliminar conflitos de cascata.
2. Fatiar `src/engine/abilities.ts` (2.087 linhas) por facção/domínio.
3. Desacoplar `src/services/audio.ts` (1.731 linhas) e `src/services/battle.ts` (1.574 linhas) conforme necessidade.
4. Migrar `tests/engine/legacy-harness.ts` / `tests/e2e/p0-baseline.spec.ts` para arquivar o `index.html` de 13 MB.
5. Adicionar trilha MP3 exclusiva de Ferrolume (`dwarf`), se fornecida pelo Paulo.

- Atlas de missões em design-paulo/atlas. Mapa responsivo ligado ao quadro de missões existente, sem mudanças de progressão.

- Eclipse Celestial na inicialização de v2.html. Progresso por etapas até a primeira tela, vídeo opcional e imagem estática de reserva.
- Pacote 2026-12-22 (gameplay-ricardo): cartas baratas da planilha (Sinal 5, Sentinela da Mina 3; corpos refeitos mantendo os custos originais — correção 2026-12-22 noite: Recruta 1, Batedor de Fronteira 2, Batedor da Floresta 1, Broto 2, Sentinela Élfica 2), PvP reproduz cada movimento do oponente passo a passo (actionSteps no snapshot RTDB + fila), tutoriais com círculos (passar turno/horário/habilidade), humano 3 de elixir → grito na 2ª rodada, orc 18h → poder traz a meia-noite. Testes: `tests/engine/pacote-2026-12-22.test.ts`.
- Abertura estilo Hearthstone (Ricardo, 2026-12-23): partida normal P1 3 cartas, P2 4 + Moeda extra, mulligan único sem recomprar a mesma cópia, compra no início de todo turno (P1 joga com 4; P2 com 5 + Moeda), elixir base igual 1→9 sem bônus automático do segundo jogador, passiva élfica de dia mantida; tutoriais roteirizados isentos. Correção dos cinco custos baratos do PR #82 incluída no mesmo pacote. Testes: `tests/engine/abertura-hearthstone-2026-12-23.test.ts`.
