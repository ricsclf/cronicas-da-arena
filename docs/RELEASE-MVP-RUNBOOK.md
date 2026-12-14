# Runbook de Publicação e Reversão — MVP Release Candidate (`release/mvp-candidate`)

## 1. Consolidação Incluída nesta Candidata

| PR / Etapa | Branch / Commit | Conteúdo Consolidado |
|---|---|---|
| **PR #11** (`P0–P2.2`) | `arch/vite-ts-migration` (`0e8ffa1`) | Migração Vite + React + TypeScript, extração de catálogo/ativos, motor puro, áudio 2.0 e UI sem iframe |
| **PR #12** (`P0.5`) | `integration/p0` (`65bd318`) | Governança (`AGENTS.md`), CI (`.github/workflows/architecture.yml`), referências de paridade e docs |
| **PR #13** (`P2.3`) | `gameplay-ricardo` (`de1ece0`) | Balanceamento oficial do Ricardo (DEF consumível, 90+ atributos, custos, 7 decisões oficiais) |
| **PR #14** (`P2.4–P2.6`) | `sync/gameplay-ricardo-p23` (`3a1b500`) | Estabilização RTDB, emulador oficial Auth+RTDB, servidor PvP autoritativo (`src/server/`), E2E 2 navegadores |
| **PR #15** (`P2.7`) | `feature/eterianos-orcs` (`0a2b10a`) | Camada editorial (`src/editorial/`), Vampiros → Eterianos e Lobisomens → Orcs (54 cartas, 4 heróis, Fases 3–4) |
| **RC Final** | `release/mvp-candidate` | React como entrada principal (`/`, `dist/index.html`), `firebase.json` apontando para `dist`, PvP restrito a testes |

### Controles Ativos na Candidata
- **Entrada principal:** `/` serve a aplicação React (`dist/index.html` idêntico a `dist/v2.html`); `index.html` na raiz do repositório permanece preservado para `npm run sync:legacy` e suíte de paridade.
- **PvP restrito a testes (`src/multiplayer/pvp.ts`):** `isPvpEnabledForEnvironment()` bloqueia criação/entrada de salas em produção enquanto `VITE_PVP_AUTHORITATIVE_URL` não estiver configurado, evitando exposição de sala cliente-side na RTDB legada.
- **Zero custo extra:** nenhuma infraestrutura paga (Cloud Run / Blaze) ativada nesta publicação.

---

## 2. Pré-Requisitos Antes de Publicar (NÃO PULAR)

1. Aprovação visual e funcional de **Paulo Vitor** na prévia navegável local.
2. Aprovação das alterações e paridade com o balanceamento de **Ricardo** (`de1ece0`).
3. Todos os gates aprovados na CI / local:
   - `npm run sync:legacy && git diff --exit-code --stat -- src/factions public/assets/extracted`
   - `npm run typecheck && npm run build`
   - `npm test`
   - `npm run test:e2e`
   - Suítes em emulador oficial (`test:e2e:emulator`, `test:authoritative:emulator`, `test:e2e:authoritative`).
4. Confirmar que **nenhuma regra em `database.rules.json` foi alterada em produção**.

---

## 3. Procedimento de Publicação (Somente Após Aprovação Explícita)

1. Revisar e fazer merge do Pull Request consolidado `release/mvp-candidate` → `main` no GitHub (preservar histórico ou merge commit para rollback simples):
   ```bash
   git checkout main
   git pull origin main
   ```
2. Gerar build limpa a partir de `main`:
   ```bash
   npm ci
   npm run typecheck
   npm run build
   ```
3. Verificar que `dist/index.html` e `dist/v2.html` existem e referenciam a aplicação React compilada (sem base64 legado).
4. Publicar **exclusivamente** o Firebase Hosting (sem publicar rules nem Cloud Functions pagas):
   ```bash
   firebase deploy --only hosting
   ```
5. Validação pós-deploy em produção:
   - Abrir a URL publicada no Hosting em desktop e mobile.
   - Verificar carregamento da Home sem erros no console, Login Diário, Coleção (`135` cartas), Tutorial/Batalha vs IA e badge **"Restrito a testes"** em PvP Online.

---

## 4. Procedimento de Reversão (Rollback)

### Opção A — Rollback Imediato no Firebase Hosting (< 1 minuto)
Caso ocorra qualquer incidente em produção após o deploy:
```bash
firebase hosting:rollback
```
Ou pela Firebase Console → **Hosting → Release history → Rollback** para a versão anterior imediata.

### Opção B — Reversão no Git (`main`)
Como todos os IDs internos (`vampire`, `werewolf`, `v1..ws9`, `noctis`, `dracula`, `fenris`, `luna`) e chaves de `localStorage` (`cronicas-da-arena-progresso-v1`, `cronicas-da-arena-decks-v1`) e RTDB (`users/$uid`) foram preservados:
1. Reverter o merge commit na `main`:
   ```bash
   git checkout main
   git pull origin main
   git revert -m 1 <HASH_DO_MERGE_COM_RELEASE>
   git push origin main
   ```
2. Reimplantar o `hosting` anterior a partir do estado revertido (ou manter o rollback feito na Opção A).
3. **Sem perda de dados:** contas de usuários, moedas, decks e progresso continuam compatíveis tanto na candidata quanto após reversão.
