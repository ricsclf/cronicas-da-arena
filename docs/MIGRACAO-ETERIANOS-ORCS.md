# Migração Narrativa e Editorial P2.7 — Eterianos & Orcs

> **Decisões Canônicas Aplicadas:** `DEC-001` (descontinuação de Vampiros e Lobisomens), `DEC-003` (Eterianos e Orcs no núcleo ativo), `DEC-007` (preservação integral de mecânicas e IDs) e `DEC-016` (proposta v0.7 aplicada via camada editorial).
> **Base técnica:** commit `3a1b500` (`sync/gameplay-ricardo-p23`).
> **Fonte narrativa:** `hellopaulovitor-arch/cinco-coroas-universe` (`lore/biblia-do-universo-v0.7`, commit `45206ea`) + artefatos Codex (`Plano-Eterianos-Orcs.md`, `Migracao-54.json`, `Galeria-54.html`).

---

## 1. Arquitetura da Camada Editorial (`src/editorial/`)

- **IDs preservados:** `vampire`, `werewolf`, `v1..v18`, `vs1..vs9`, `w1..w18`, `ws1..ws9`, `noctis`, `dracula`, `fenris`, `luna` permanecem intactos no motor, nas chaves de `localStorage` (`cronicas-da-arena-progresso-v1`, `cronicas-da-arena-decks-v1`), no servidor autoritativo e no Firebase RTDB.
- **Imunidade ao `npm run sync:legacy`:** `src/factions/*.json` não são editados manualmente. A camada `@editorial` (`src/editorial/catalog.ts`, `src/editorial/service.ts`, `src/editorial/migracao-54.json`) sobrepõe nomes, textos, detalhes, classificações, vínculos com a enciclopédia e caminhos de arte em tempo de execução.
- **Chave de versão reversível:** `editorialService` suporta `"canon-v2"` (padrão) e `"legacy-v1"` (`g5c_editorial_version` / `?editorial=legacy-v1`) para alternar ou reverter sem migração de dados nem risco ao servidor.
- **Tradução de apresentação de combate (`translateCombatText`):** `src/engine/` e `src/server/` permanecem 100% intocados; logs, toasts, alvos pendentes e fichas invocadas (`Morto-Vivo` → `Eco Astral`, `— Alma` → `— Eco`) são convertidos apenas na camada de apresentação (`src/services/battle.ts`, `src/screens/BattleScreen.tsx`).

---

## 2. Facções e Heróis Substituídos

### 2.1 Facções (IDs internos preservados)

| ID interno | Nome antigo | Novo nome | Domínio / Reino | Organização Militar | Organização Civil | Passiva (texto editorial) | `loreId` |
|---|---|---|---|---|---|---|---|
| `vampire` | Vampiros | **Eterianos** | Cidadelas do Culto Lunar | Ordem da Brecha | Culto Lunar | Ressonância Lunar & Desgaste Solar: aliado morto cura pelo custo; de dia (06h–17:59), perde 5 de vida pelo desgaste solar. | `civ-eterianos` |
| `werewolf` | Lobisomens | **Orcs** | Terras Livres e Fronteiras | Clãs da Noite Profunda | Conselho dos Clãs Orcs | Vigor da Noite Profunda: à meia-noite (00h–05:59), orcs aliados ganham +3/+3/+3 temporário até 06h. | `civ-orcs` |

### 2.2 Heróis e Poderes (custos e efeitos 100% preservados)

| ID interno | Facção | Nome antigo | Novo nome | Organização | Poder (custo preservado) | Status de Arte | `loreId` |
|---|---|---|---|---|---|---|---|
| `noctis` | Eterianos (`vampire`) | Conde Noctis | **Arconte Noctis** | Culto Lunar | **Ruptura de Essência** (`0` elx) | `Cenário provisório` (original tem morcego/gola vampírica) | `civ-eterianos` |
| `dracula` | Eterianos (`vampire`) | Drácula | **Vesperion, Portador da Brecha** | Ordem da Brecha · Culto Lunar | **Dominação** (**`9`** elx) | `Cenário provisório` | `civ-eterianos` |
| `fenris` | Orcs (`werewolf`) | Fenris, o Alfa | **Korgath, Arauto da Noite** | Clãs da Noite Profunda | **Apressar a Noite** (`1` elx) | `Cenário provisório` | `civ-orcs` |
| `luna` | Orcs (`werewolf`) | Luna, a Vigia | **Zara, Sentinela do Eclipse** | Sentinelas do Eclipse | **Emboscada da Noite** (`2` elx) | `Cenário provisório` | `civ-orcs` |

### 2.3 Tutorial Fases 3 e 4 e Palavras-Chave

- **Fase 3 (`vampire`):** *Eterianos — O relógio e a noite* (Culto Lunar · Ordem da Brecha). Desbloqueia Orcs + 10 invocações grátis orcs.
- **Fase 4 (`werewolf`):** *Orcs — A meia-noite* (Clãs da Noite Profunda · Terras Livres). Substitui integralmente as referências visíveis a *Maera*, *Iven* e *Vau da Lua* nas superfícies ativas. Desbloqueia Anões + 10 invocações grátis anãs + 100 ouro.
- **Palavras-Chave atualizadas:** `Escudo` (cita *Ruptura de Contenção*), `Meia-Noite` (cita *Orcs*) e `Sacrifício` (cita *Eterianos*).

---

## 3. Relação Completa das 54 Cartas Migradas

| ID | Nome Antigo | Nome Novo | Povo | Tipo · Custo (ATK/DEF/HP) | Papel | Afinidade | `loreId` | Status Arte |
|---|---|---|---|---|---|---|---|---|
| `v1` | Servo da Cripta | **Neófito do Véu** | Eterianos | Capanga · 1 (2/0/3) | Presença | Lunar | `civ-eterianos` | Revisar original |
| `v2` | Necromante Menor | **Tecelão de Ecos** | Eterianos | Capanga · 3 (2/1/2) | Invocação | Lunar | `civ-eterianos` | Revisar original |
| `v3` | Arauto Carmesim | **Canalizador Lunar** | Eterianos | Capanga · 2 (2/0/5) | Cura | Lunar | `civ-eterianos` | Revisar original |
| `v4` | Devorador de Almas | **Absorvedor de Essência** | Eterianos | Capanga · 3 (3/1/6) | Herança | Lunar | `civ-eterianos` | Arte emprestada |
| `v5` | Confessor Carmesim | **Juiz do Eclipse** | Eterianos | Capanga · 5 (3/0/3) | Execução | Lunar | `civ-eterianos` | Revisar original |
| `v6` | Assassino Carmesim | **Lâmina do Crepúsculo** | Eterianos | Capanga · 4 (6/1/1) | Investida | Lunar | `civ-eterianos` | Arte emprestada |
| `v7` | Senhor das Múmias | **Moldador de Cinzas** | Eterianos | Capanga · 5 (3/3/4) | Transformação | Lunar | `civ-eterianos` | Arte emprestada |
| `v8` | Patriarca da Noite | **Primaz Lunar** | Eterianos | Capanga · 8 (6/1/10) | Limpeza | Lunar | `civ-eterianos` | Cenário provisório |
| `v9` | Dominadora da Noite | **Soberana da Ressonância** | Eterianos | Capanga · 8 (4/0/4) | Conversão | Lunar | `civ-eterianos` | Revisar original |
| `v10` | Cavaleiro da Cripta | **Guardião Eteriano** | Eterianos | Capanga · 5 (6/6/9) | Presença | Lunar | `civ-eterianos` | Revisar original |
| `v11` | Glutão da Cripta | **Convergente da Fenda** | Eterianos | Capanga · 4 (4/1/4) | Herança | Lunar | `civ-eterianos` | Cenário provisório |
| `v12` | Senhor do Espelho | **Oráculo do Reflexo** | Eterianos | Capanga · 6 (4/4/6) | Reflexo | Lunar | `civ-eterianos` | Revisar original |
| `v13` | Morcego Sangrento | **Sonda da Fenda** | Eterianos | Capanga · 2 (3/0/3) | Dreno | Lunar | `civ-eterianos` | Arte emprestada |
| `v14` | Carniçal Faminto | **Assimilador Eteriano** | Eterianos | Capanga · 4 (2/6/8) | Crescimento | Lunar | `civ-eterianos` | Cenário provisório |
| `v15` | Ceifador da Noite | **Silenciador Lunar** | Eterianos | Capanga · 4 (2/2/4) | Execução | Lunar | `civ-eterianos` | Revisar original |
| `v16` | Barão da Peste | **Arauto da Propagação** | Eterianos | Capanga · 4 (2/3/4) | Compra | Lunar | `civ-eterianos` | Revisar original |
| `v17` | Vampira Anciã | **Anciã da Transcendência** | Eterianos | Capanga · 5 (3/4/5) | Dreno | Lunar | `civ-eterianos` | Revisar original |
| `v18` | Cavaleiro do Caos | **Templário da Brecha** | Eterianos | Capanga · 6 (5/5/7) | Sucessão | Lunar | `civ-eterianos` | Revisar original |
| `vs1` | Pacto Rápido | **Pulso Ancestral** | Eterianos | Feitiço · 0 | Economia | Lunar | `civ-eterianos` | Revisar original |
| `vs2` | Nova de Sangue | **Ruptura de Contenção** | Eterianos | Feitiço · 2 | Área | Lunar | `civ-eterianos` | Revisar original |
| `vs3` | Escudo Carmesim | **Dissipação Astral** | Eterianos | Feitiço · 1 | Redução de DEF | Lunar | `civ-eterianos` | Revisar original |
| `vs4` | Sacrifício Final | **Oferenda da Convergência** | Eterianos | Feitiço · 5 | Sacrifício | Lunar | `civ-eterianos` | Revisar original |
| `vs5` | Sede de Guerra | **Fervor da Ascensão** | Eterianos | Feitiço · 2 | Ataque | Lunar | `civ-eterianos` | Revisar original |
| `vs6` | Colheita de Sangue | **Dreno de Ressonância** | Eterianos | Feitiço · 3 | Dreno | Lunar | `civ-eterianos` | Cenário provisório |
| `vs7` | Mordida Vampírica | **Toque da Fissura** | Eterianos | Feitiço · 2 | Dreno | Lunar | `civ-eterianos` | Arte emprestada |
| `vs8` | Pacto de Sangue | **Tributo do Culto Lunar** | Eterianos | Feitiço · 2 | Compra | Lunar | `civ-eterianos` | Revisar original |
| `vs9` | Eclipse Total | **Eclipse do Véu** | Eterianos | Feitiço · 2 | Relógio | Lunar | `civ-eterianos` | Revisar original |
| `w1` | Filhote da Alcateia | **Batedor Jovem do Clã** | Orcs | Capanga · 1 (3/2/1) | Presença | Noite profunda | `civ-orcs` | Cenário provisório |
| `w2` | Vigia da Clareira | **Vigia da Estacada** | Orcs | Capanga · 2 (5/2/3) | Presença | Noite profunda | `civ-orcs` | Cenário provisório |
| `w3` | Filhote da Meia-Noite | **Aprendiz do Ocaso** | Orcs | Capanga · 2 (4/2/3) | Crescimento | Noite profunda | `civ-orcs` | Cenário provisório |
| `w4` | Predador do Luar | **Assaltante do Luar** | Orcs | Capanga · 3 (7/3/3) | Investida | Noite profunda | `civ-orcs` | Cenário provisório |
| `w5` | Guardião do Retorno | **Campeão do Rito** | Orcs | Capanga · 3 (6/3/3) | Herança | Noite profunda | `civ-orcs` | Cenário provisório |
| `w6` | Bruto da Alcateia | **Bruto do Clã** | Orcs | Capanga · 5 (6/3/3) | Área | Noite profunda | `civ-orcs` | Cenário provisório |
| `w7` | Matriarca do Uivo | **Matriarca do Clã** | Orcs | Capanga · 5 (8/6/5) | Ataque duplo | Noite profunda | `civ-orcs` | Cenário provisório |
| `w8` | Alfa da Meia-Noite | **Chefe da Meia-Noite** | Orcs | Capanga · 6 (8/7/5) | Amplificação | Noite profunda | `civ-orcs` | Cenário provisório |
| `w9` | Lobo em Pele de Cordeiro | **Falso Desertor** | Orcs | Capanga · 3 (2/2/1) | Infiltração | Noite profunda | `civ-orcs` | Cenário provisório |
| `w10` | Anciã do Luar | **Anciã do Clã** | Orcs | Capanga · 8 (5/4/5) | Execução | Noite profunda | `civ-orcs` | Cenário provisório |
| `w11` | Convocadora da Alcateia | **Convocadora do Clã** | Orcs | Capanga · 6 (4/5/4) | Invocação | Noite profunda | `civ-orcs` | Cenário provisório |
| `w12` | Arauto do Luar | **Arauto do Ocaso** | Orcs | Capanga · 3 (4/1/3) | Relógio | Noite profunda | `civ-orcs` | Cenário provisório |
| `w13` | Filhote Faminto | **Escaramuçador Orc** | Orcs | Capanga · 1 (3/0/1) | Formação | Noite profunda | `civ-orcs` | Cenário provisório |
| `w14` | Rastreador da Alcateia | **Rastreador das Trilhas** | Orcs | Capanga · 2 (5/2/2) | Redução de DEF | Noite profunda | `civ-orcs` | Cenário provisório |
| `w15` | Uivador da Caça | **Chamador de Guerra** | Orcs | Capanga · 3 (5/2/3) | Ataque | Noite profunda | `civ-orcs` | Cenário provisório |
| `w16` | Caçadora da Lua Cheia | **Arqueira Orc da Lua** | Orcs | Capanga · 4 (7/3/2) | Dano | Noite profunda | `civ-orcs` | Cenário provisório |
| `w17` | Lobo Alfa Jovem | **Protetor do Clã** | Orcs | Capanga · 5 (8/7/4) | Proteção | Noite profunda | `civ-orcs` | Cenário provisório |
| `w18` | Lobo Ancestral | **Veterano Ancestral** | Orcs | Capanga · 7 (5/4/4) | Compra | Noite profunda | `civ-orcs` | Cenário provisório |
| `ws1` | Instinto Selvagem | **Impulso do Clã** | Orcs | Feitiço · 0 | Economia | Noite profunda | `civ-orcs` | Cenário provisório |
| `ws2` | Fúria do Luar | **Fúria da Noite Profunda** | Orcs | Feitiço · 3 | Área | Noite profunda | `civ-orcs` | Revisar original |
| `ws3` | Uivo de Caçada | **Sinal dos Tambores** | Orcs | Feitiço · 3 | Compra | Noite profunda | `civ-orcs` | Revisar original |
| `ws4` | Corrida da Lua | **Marcha sob a Lua** | Orcs | Feitiço · 1 | Relógio | Noite profunda | `civ-orcs` | Revisar original |
| `ws5` | Uivo de Guerra | **Canto de Guerra** | Orcs | Feitiço · 1 | Ataque | Noite profunda | `civ-orcs` | Arte emprestada |
| `ws6` | Escudo do Luar | **Névoa da Fronteira** | Orcs | Feitiço · 2 | Controle | Noite profunda | `civ-orcs` | Revisar original |
| `ws7` | Faro de Sangue | **Rastro da Noite** | Orcs | Feitiço · 2 | Compra | Noite profunda | `civ-orcs` | Cenário provisório |
| `ws8` | Mordida Selvagem | **Golpe Brutal** | Orcs | Feitiço · 2 | Dano | Noite profunda | `civ-orcs` | Arte emprestada |
| `ws9` | Lua de Sangue | **Lua Rubra** | Orcs | Feitiço · 2 | Dano | Noite profunda | `civ-orcs` | Revisar original |

---

## 4. Inconsistências Narrativas e Mecânicas Detectadas

Nenhuma das inconsistências abaixo foi corrigida unilateralmente no motor ou no cânone — ficam registradas para deliberação de **Paulo Vitor** e **Ricardo**:

1. **`dracula` / `Vesperion, Portador da Brecha` — Custo do Poder:** o histórico antigo dos docs citava `6` de elixir, mas o motor vivo (`3a1b500` / `de1ece0`) exige **`9` de elixir**. A camada editorial preserva **`9`**.
2. **`vs4` (`Oferenda da Convergência`):** o catálogo legado (`vampires.json`) dizia *"Destrói todos os capangas inimigos..."*, omitindo que o motor também sacrifica todos os capangas aliados afetáveis. Em `Migracao-54.json` e na camada editorial `v2`, o texto descreve ambos os lados conforme o comportamento real do motor (`finalSacrifice`). Recomenda-se alinhar o `index.html` legado na próxima sincronização com o Ricardo.
3. **Discrepâncias antigas de `detail` vs motor vivo (corrigidas apenas na apresentação `v2`):**
   - `v17` (`Anciã da Transcendência`): `detail` legado mencionava `3`, mas `abilities.ts` (`elderVampiress`) causa/cura `5`.
   - `w3` (`Aprendiz do Ocaso`): `detail` legado mencionava `+1/+1/+1`, mas `abilities.ts` aplica `+2/+2/+2` permanente.
   - \`v18\` (\`Templário da Brecha\`): \`detail\` legado citava \`DEF 1\` (\`ATK 3 · DEF 1 · Vida 1\`), enquanto \`v1\` (\`Neófito do Véu\`) vivo em \`vampires.json\` e \`Migracao-54.json\` possui **\`ATK 2 · DEF 0 · Vida 3\`** (\`2/0/3\`). Nota harmonizada apenas na camada editorial \`v2\`.
   - `w15` (`Chamador de Guerra`): `detail` legado dizia "temporário", mas `abilities.ts` aplica `+2 ATK` permanente.
4. **Cânone ainda marcado como `provisorio` ou `em-aberto` em `cinco-coroas-universe`:**
   - `DEC-016`: nomes provisórios dos 4 heróis (`Arconte Noctis`, `Vesperion, Portador da Brecha`, `Korgath, Arauto da Noite`, `Zara, Sentinela do Eclipse`) e nomes específicos das 54 cartas aguardam ratificação final Paulo + Ricardo.
   - `DEC-020`: origem élfica dos Orcs permanece como hipótese.
   - `DEC-022`: nome definitivo da franquia (*Guerra das Cinco Coroas* vs *Crônicas da Arena*) segue em aberto.
   - `DEC-026`: dissidências internas dos Eterianos e terminologia *Os Esquecidos* × *Sem-Coroa* seguem em aberto.
5. **Ativos visuais legados fora da árvore de 54 cartas:**
   - `previa/art/favicon.png` (ícone com morcego e lobo nas bandeiras centrais) e `public/favicon.png`.
   - `previa/art/race-vampire.webp`, `coroa-vampire.webp`, `race-werewolf.webp`, `coroa-werewolf.webp`.
   - `previa/scenarios/scenario-vampire.webp` (mantém morcegos/catedral vampírica) e `previa/scenarios/scenario-werewolf.webp` (brasão visual compatível com fortaleza orc, porém nome de arquivo legado).
   - Cartas de **Humanos/Elfos/Anões** (81 cartas): auditadas em busca de referências a Vampiros, Lobisomens, Maera, Iven ou Vau da Lua — **0 ocorrências** encontradas.
