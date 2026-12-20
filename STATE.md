# STATE.md — Estado Atual

- **Branch principal:** `main` (deploy automático em `https://jogo-de-cartas-pvp.web.app/`).
- **Entrada principal:** `v2.html` (React + TypeScript + Vite). `index.html` (13 MB) é legado mantido apenas para harness/scripts antigos.
- **Tela inicial:** facção padrão **Ferrolume (`dwarf`)**, com vídeo `public/assets/lobby/ferrolume.mp4` (`src/components/Ferrolume.tsx`, PR #53).
- **Arena:** animação 2.5D `animateImperial` integrada em `src/components/ArenaStage25D.tsx`.
- **Cartas e modais:** template `ArcaneCard` em pergaminho/tarô alinhado em grade; `CardInspectModal` horizontal no desktop e tela cheia sem scroll no mobile; jogada em **1 clique** na mão da batalha (`?`/nome/clique-direito para detalhes).
- **Testes:** `npm run typecheck`, `npm run build` e `npm test` (Vitest) passando verdes após ajuste dos 3 testes defasados pelo rebalanceamento/tutorial de 19/12.
- **Código morto removido:** `src/factions/visual-defs.json` (1.079 linhas sem imports).

## Dívida Técnica Mapeada (Próximas Sessões)
1. Consolidar os 5 arquivos CSS da batalha (`battle.css` + `imperial-*.css`) para eliminar conflitos de cascata.
2. Fatiar `src/engine/abilities.ts` (2.087 linhas) por facção/domínio.
3. Desacoplar `src/services/audio.ts` (1.731 linhas) e `src/services/battle.ts` (1.574 linhas) conforme necessidade.
4. Migrar `tests/engine/legacy-harness.ts` / `tests/e2e/p0-baseline.spec.ts` para arquivar o `index.html` de 13 MB.
5. Adicionar trilha MP3 exclusiva de Ferrolume (`dwarf`), se fornecida pelo Paulo.
