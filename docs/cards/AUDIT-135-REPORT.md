# Auditoria Integral das 135 Cartas — Cânone Asterian & Renascimento Arcano

**Data:** 2026-12-14 · **Base avaliada:** `release/mvp-candidate@a3b5cfc` + `cinco-coroas-universe` (PRs #3 + #6 + Codex PR #5) · **Arquivo estruturado:** [inventory-135.json](./inventory-135.json)

> **Preservação inviolável:** todas as 135 cartas mantêm `mechanicsPreserved: true`, IDs originais (`h1..ds9`), custos em Elixir, atributos e efeitos balanceados no PR #13 (`de1ece0`). Nenhuma resposta foi inventada para os três temas em aberto (exploração do éter, reprodução dos Eterianos, funcionamento das barreiras).

## 1. Resumo Quantitativo por Povo

| Povo | Cartas | Narrativa (`comp` / `aj` / `inc`) | Conceitual (`comp` / `aj` / `inc`) | Visual (`aj` / `prov` / `inc`) | Decisão Conjunta |
|---|---:|---|---|---|---|
| Reino de Solária (Humanos · ID `human`) | 27 | 23 / 3 / 1 | 23 / 2 / 2 | 27 / 0 / 0 | 2 |
| Domínios de Verdemora (Elfos · ID `elf`) | 27 | 23 / 3 / 1 | 24 / 2 / 1 | 27 / 0 / 0 | 1 |
| Os Eterianos (ID `vampire`) | 27 | 21 / 5 / 1 | 23 / 4 / 0 | 0 / 4 / 23 | 1 |
| Os Orcs (ID `werewolf`) | 27 | 21 / 6 / 0 | 25 / 2 / 0 | 0 / 20 / 7 | 0 |
| Cidadelas de Ferrolume (Anões · ID `dwarf`) | 27 | 24 / 1 / 2 | 25 / 1 / 1 | 27 / 0 / 0 | 3 |

## 2. Inconsistências Críticas (Ação / Decisão Conjunta Imediata)

| ID | Povo | Nome atual | Diagnóstico | Proposta de correção |
|---|---|---|---|---|
| `h18` | Reino de Solária | **Anjo da Guarda** | Tropo angelical cristão-medieval ('Anjo da Guarda') sem lastro no cânone de Asterian, Culto aos Astros ou Culto Solar. Precisa decisão conjunta se permanece como alegoria litúrgica ou recebe novo título. | Vigia Consagrado de Solária (ou Protetor da Aurora) |
| `hs2` | Reino de Solária | **Bênção Restauradora** | Desalinhamento conceitual direto: o nome é 'Bênção Restauradora' (conotação de cura), mas o efeito mecânico causa 14+ de dano em um capanga inimigo. | Sentença Solar (ou Veredicto da Aurora) |
| `es9` | Domínios de Verdemora | **Bênção da Lua** | Conflito canônico e mecânico grave: chama-se 'Bênção da Lua', mas pertence a Verdemora (diurna) e concede bônus MAIOR de dia (+4/+4 das 06h–17:59) do que à noite (+3/+3). A iconografia da Lua no cânone está associada ao Culto Lunar (Eterianos) e à janela noturna dos Orcs. | Bênção do Zênite (ou Dádiva da Alvorada Verde) |
| `v16` | Sociedade Eteriana | **Arauto da Propagação** | Nome 'Arauto da Propagação' associa todo o povo Eteriano à pauta de disseminar a Calamidade sem distinguir a organização expansionista da população diversa (Decisão de 14/12: moralidade individual). Arte original ('Revisar original') incompatível. | Emissário da Brecha (ou Cronista Expansionista) |
| `d11` | Cidadelas de Ferrolume | **Clérigo da Pedra** | Não existe 'clero da Pedra' catalogado em Ferrolume; a cultura anã baseia-se em ofício rúnico e Cosmognosia matemática. Divergência numérica herdada no JSON cru: `text` diz '3 por ponto de durabilidade', mas `detail` exemplifica 'durabilidade 3 cura 6' (2× em vez de 3×) — preservado sem alterar código por restrição de escopo. | Conservador das Forjas (ou Erudito Rúnico) |
| `d13` | Cidadelas de Ferrolume | **Capitão da Guarda Real** | Ambiguidade canônica (D2): usa 'Guarda Real' em Ferrolume, título que pertence ao Reino Humano/Solária ou à antiga Coroa Imperial — a força de Ferrolume chama-se 'Guarda de Ferrolume'. | Capitão de Ferrolume (ou Capitão da Cidadela) |
| `d18` | Cidadelas de Ferrolume | **Rei da Montanha** | 'Rei da Montanha' é título genérico tolkieniano ainda não confirmado pela estrutura política das Cidadelas de Ferrolume. | Grão-Mestre de Ferrolume (ou Soberano das Nove Forjas) |

## 3. Reauditoria das 54 Cartas Já Migradas (Eterianos e Orcs)

- **Eterianos (`v1..vs9`):** 0 citações restantes a vampiros/morcegos nos nomes finais (`canon-v2`); porém **23 cartas** usam artes vampíricas originais (`Revisar original`) ou emprestadas de Elfos (`art-e3`, `art-es2`, `art-es4`, `art-es5`, `art-vs6`), e **4** usam artes temporárias de teste. No plano narrativo, `v16` (*Arauto da Propagação*) requer enquadramento explícito na ala expansionista (*Ordem da Brecha*) para preservar o princípio de **moralidade individual**, e `v4`/`v6`/`v7`/`v13`/`v17`/`vs2` pedem ajustes finos.
- **Orcs (`w1..ws9`):** **18 cartas** utilizam ilustrações temporárias de teste, **5** ainda carregam arte original de lobisomem (`ws2, ws3, ws4, ws6, ws9`) e **2** emprestam arte de Solária/Ferrolume (`ws5`, `ws8`). Narrativamente, `w16`, `ws4` e `ws9` precisam diferenciar o ciclo astronômico noturno dos Orcs da doutrina religiosa do Culto Lunar eteriano; `w6` e `ws8` pedem suavização de estereótipo bárbaro para preservar a nova origem élfica transformada.

## 4. Protótipos Selecionados (1 por Povo)

1. **Solária (`human`):** `h14` — *Cavaleiro do Julgamento* (`3/2/6`, Provocação + DEF por inimigo)
2. **Verdemora (`elf`):** `e7` — *Druida da Nascente* (`10/4/5`, cura 3× elixir restante)
3. **Ferrolume (`dwarf`):** `d6` — *Ferreiro de Runas* (`3/4/3`, +2 de dano na próxima ativação da estrutura)
4. **Eterianos (`vampire`):** `v8` — *Primaz Lunar* (`6/1/10`, elimina inimigos de custo 5 ou menos)
5. **Orcs (`werewolf`):** `w2` — *Vigia da Estacada* (`5/2/3`, vigia de fronteira na Meia-Noite)

## 5. Tabela Completa das 135 Cartas

| ID | Povo | Nome | Cost | Tipo | Status Visual | Compat. (N/V/C) | Revisão |
|---|---|---|---:|---|---|---|---|
| `h1` | human | Recruta da Milícia | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h2` | human | Soldado Veterano | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h3` | human | Arauto de Guerra | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h4` | human | Guardião Provocador | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h5` | human | Capitão da Guarda | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h6` | human | Campeão Justiceiro | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h7` | human | Lâmina Relâmpago | 5 | Capanga | Aprovada | ajuste-menor / ajuste-menor / ajuste-menor | `proposta-pendente` |
| `h8` | human | Colosso da Fronteira | 7 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h9` | human | Cronista da Batalha | 8 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h10` | human | Guardião da Muralha | 7 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h11` | human | Capitão de Assalto | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h12` | human | Escudeiro Jurado | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h13` | human | Batedor de Fronteira | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h14` | human | Cavaleiro do Julgamento | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `proposta-pendente` |
| `h15` | human | Clériga da Aurora | 2 | Capanga | Aprovada | ajuste-menor / ajuste-menor / compativel | `proposta-pendente` |
| `h16` | human | Arqueiro de Elite | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `h17` | human | Ferreiro de Guerra | 4 | Capanga | Aprovada | compativel / ajuste-menor / ajuste-menor | `proposta-pendente` |
| `h18` | human | Anjo da Guarda | 7 | Capanga | Aprovada | inconsistente / ajuste-menor / inconsistente | `requer-decisao-conjunta` |
| `hs1` | human | Suprimento Rápido | 0 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs2` | human | Bênção Restauradora | 3 | Feitiço | Aprovada | ajuste-menor / ajuste-menor / inconsistente | `requer-decisao-conjunta` |
| `hs3` | human | Chuva de Aço | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs4` | human | Mobilização Total | 4 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs5` | human | Incentivo de Guerra | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs6` | human | Julgamento da Arena | 3 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs7` | human | Marcha Forçada | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs8` | human | Tratado de Paz | 3 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `hs9` | human | Decreto Real | 4 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e1` | elf | Batedor da Floresta | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e2` | elf | Sentinela Élfica | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e3` | elf | Ladino do Crepúsculo | 2 | Capanga | Aprovada | ajuste-menor / ajuste-menor / ajuste-menor | `proposta-pendente` |
| `e4` | elf | Oráculo do Luto | 3 | Capanga | Aprovada | ajuste-menor / ajuste-menor / compativel | `proposta-pendente` |
| `e5` | elf | Mártir Arcano | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e6` | elf | Tecelão de Elixir | 6 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e7` | elf | Druida da Nascente | 6 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `proposta-pendente` |
| `e8` | elf | Avatar da Devastação | 10 | Capanga | Aprovada | ajuste-menor / ajuste-menor / ajuste-menor | `proposta-pendente` |
| `e9` | elf | Sentinela do Juízo | 6 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e10` | elf | Sentinela de Carvalho | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e11` | elf | Guardião Antimagia | 7 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e12` | elf | Titã da Floresta | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e13` | elf | Broto Espinhoso | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e14` | elf | Dançarina das Folhas | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e15` | elf | Espião da Floresta | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e16` | elf | Caçador do Alvorecer | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e17` | elf | Ancião da Nascente | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `e18` | elf | Senhor da Tempestade Verde | 7 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es1` | elf | Dádiva da Natureza | 0 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es2` | elf | Dreno Futuro | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es3` | elf | Ira da Floresta | 5 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es4` | elf | Silêncio Arcano | 4 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es5` | elf | Dádiva da Nascente | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es6` | elf | Cântico de Guerra | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es7` | elf | Semente da Vida | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es8` | elf | Teia de Espinhos | 3 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `es9` | elf | Bênção da Lua | 2 | Feitiço | Aprovada | inconsistente / ajuste-menor / inconsistente | `requer-decisao-conjunta` |
| `v1` | vampire | Neófito do Véu | 1 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v2` | vampire | Tecelão de Ecos | 3 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v3` | vampire | Canalizador Lunar | 2 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v4` | vampire | Absorvedor de Essência | 3 | Capanga | Arte emprestada | compativel / inconsistente / ajuste-menor | `proposta-pendente` |
| `v5` | vampire | Juiz do Eclipse | 5 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v6` | vampire | Lâmina do Crepúsculo | 4 | Capanga | Arte emprestada | ajuste-menor / inconsistente / compativel | `proposta-pendente` |
| `v7` | vampire | Moldador de Cinzas | 5 | Capanga | Arte emprestada | ajuste-menor / inconsistente / ajuste-menor | `proposta-pendente` |
| `v8` | vampire | Primaz Lunar | 8 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `v9` | vampire | Soberana da Ressonância | 8 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v10` | vampire | Guardião Eteriano | 5 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v11` | vampire | Convergente da Fenda | 4 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `v12` | vampire | Oráculo do Reflexo | 6 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v13` | vampire | Sonda da Fenda | 2 | Capanga | Arte emprestada | ajuste-menor / inconsistente / compativel | `proposta-pendente` |
| `v14` | vampire | Assimilador Eteriano | 4 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `v15` | vampire | Silenciador Lunar | 4 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `v16` | vampire | Arauto da Propagação | 4 | Capanga | Revisar original | inconsistente / inconsistente / ajuste-menor | `requer-decisao-conjunta` |
| `v17` | vampire | Anciã da Transcendência | 5 | Capanga | Revisar original | ajuste-menor / inconsistente / ajuste-menor | `proposta-pendente` |
| `v18` | vampire | Templário da Brecha | 6 | Capanga | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs1` | vampire | Pulso Ancestral | 0 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs2` | vampire | Ruptura de Contenção | 2 | Feitiço | Revisar original | ajuste-menor / inconsistente / compativel | `proposta-pendente` |
| `vs3` | vampire | Dissipação Astral | 1 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs4` | vampire | Oferenda da Convergência | 5 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs5` | vampire | Fervor da Ascensão | 2 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs6` | vampire | Dreno de Ressonância | 3 | Feitiço | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `vs7` | vampire | Toque da Fissura | 2 | Feitiço | Arte emprestada | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs8` | vampire | Tributo do Culto Lunar | 2 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `vs9` | vampire | Eclipse do Véu | 2 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `w1` | werewolf | Batedor Jovem do Clã | 1 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w2` | werewolf | Vigia da Estacada | 2 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w3` | werewolf | Aprendiz do Ocaso | 2 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w4` | werewolf | Assaltante do Luar | 3 | Capanga | Temporária (teste) | ajuste-menor / provisoria / compativel | `proposta-pendente` |
| `w5` | werewolf | Campeão do Rito | 3 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w6` | werewolf | Bruto do Clã | 5 | Capanga | Temporária (teste) | ajuste-menor / provisoria / compativel | `proposta-pendente` |
| `w7` | werewolf | Matriarca do Clã | 5 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w8` | werewolf | Chefe da Meia-Noite | 6 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w9` | werewolf | Falso Desertor | 3 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w10` | werewolf | Anciã do Clã | 8 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w11` | werewolf | Convocadora do Clã | 6 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w12` | werewolf | Arauto do Ocaso | 3 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w13` | werewolf | Escaramuçador Orc | 1 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w14` | werewolf | Rastreador das Trilhas | 2 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w15` | werewolf | Chamador de Guerra | 3 | Capanga | Temporária (teste) | compativel / provisoria / ajuste-menor | `proposta-pendente` |
| `w16` | werewolf | Arqueira Orc da Lua | 4 | Capanga | Temporária (teste) | ajuste-menor / provisoria / compativel | `proposta-pendente` |
| `w17` | werewolf | Protetor do Clã | 5 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `w18` | werewolf | Veterano Ancestral | 7 | Capanga | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `ws1` | werewolf | Impulso do Clã | 0 | Feitiço | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `ws2` | werewolf | Fúria da Noite Profunda | 3 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `ws3` | werewolf | Sinal dos Tambores | 3 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `ws4` | werewolf | Marcha sob a Lua | 1 | Feitiço | Revisar original | ajuste-menor / inconsistente / compativel | `proposta-pendente` |
| `ws5` | werewolf | Canto de Guerra | 1 | Feitiço | Arte emprestada | compativel / inconsistente / compativel | `proposta-pendente` |
| `ws6` | werewolf | Névoa da Fronteira | 2 | Feitiço | Revisar original | compativel / inconsistente / compativel | `proposta-pendente` |
| `ws7` | werewolf | Rastro da Noite | 2 | Feitiço | Temporária (teste) | compativel / provisoria / compativel | `proposta-pendente` |
| `ws8` | werewolf | Golpe Brutal | 2 | Feitiço | Arte emprestada | ajuste-menor / inconsistente / compativel | `proposta-pendente` |
| `ws9` | werewolf | Lua Rubra | 2 | Feitiço | Revisar original | ajuste-menor / inconsistente / ajuste-menor | `proposta-pendente` |
| `d1` | dwarf | Aprendiz de Forja | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d2` | dwarf | Sentinela da Mina | 1 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d3` | dwarf | Mineiro Veterano | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d4` | dwarf | Guerreiro do Clã | 2 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d5` | dwarf | Guarda do Portão | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d6` | dwarf | Ferreiro de Runas | 3 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `proposta-pendente` |
| `d7` | dwarf | Artilheiro Anão | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d8` | dwarf | Martelador | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d9` | dwarf | Demolidor | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d10` | dwarf | Engenheiro de Campo | 4 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d11` | dwarf | Clérigo da Pedra | 4 | Capanga | Aprovada | inconsistente / ajuste-menor / ajuste-menor | `requer-decisao-conjunta` |
| `d12` | dwarf | Mestre de Obras | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d13` | dwarf | Capitão da Guarda Real | 5 | Capanga | Aprovada | inconsistente / ajuste-menor / inconsistente | `requer-decisao-conjunta` |
| `d14` | dwarf | Construtor de Balistas | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d15` | dwarf | Guardião do Cofre | 5 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d16` | dwarf | Runeiro Ancião | 6 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d17` | dwarf | Colosso de Granito | 7 | Capanga | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `d18` | dwarf | Rei da Montanha | 8 | Capanga | Aprovada | ajuste-menor / ajuste-menor / compativel | `requer-decisao-conjunta` |
| `ds1` | dwarf | Reparo Rápido | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds2` | dwarf | Planta da Fortaleza | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds3` | dwarf | Sobrecarga Rúnica | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds4` | dwarf | Chuva de Pedras | 3 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds5` | dwarf | Muralha de Pedra | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds6` | dwarf | Fundação Sólida | 1 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds7` | dwarf | Demolição Controlada | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds8` | dwarf | Terremoto | 3 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
| `ds9` | dwarf | Obra-Prima | 2 | Feitiço | Aprovada | compativel / ajuste-menor / compativel | `aprovado` |
