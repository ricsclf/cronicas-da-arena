# Manifesto de Artes Faltantes e Provisórias — Eterianos & Orcs (P2.7)

> **Diretriz:** Nenhuma imagem foi gerada automaticamente nesta etapa. Todas as ilustrações existentes foram reaproveitadas via mapeamento editorial em `src/editorial/`, sem sobrescrever arquivos binários em `previa/` ou `public/assets/extracted/`.

---

## Resumo Quantitativo

| Categoria | Quantidade | Ação Necessária |
|---|---:|---|
| **Retratos / Corpo Inteiro de Heróis (`noctis`, `dracula`, `fenris`, `luna`)** | **4** | Produzir artes dedicadas (atualmente usam cenários provisórios) |
| **Emblemas / Relicários / Marca (`race-*`, `coroa-*`, `favicon`)** | **5** | Substituir ícones com morcego e lobo por signos Eterianos e Orcs |
| **Cartas com Cenário Provisório (`Cenário provisório`)** | **24** | Produzir ilustrações inéditas para todas (incluindo `18/18` capangas Orcs) |
| **Cartas com Arte Emprestada (`Arte emprestada`)** | **7** | Produzir artes próprias ou aprovar definitiva substituição |
| **Cartas para Triagem Visual (`Revisar original`)** | **23** | Inspecionar esteticamente e substituir onde houver presas/morcegos/lobos |
| **Total de ativos mapeados para acompanhamento** | **63** | — |

---

## 1. Prioridade Crítica — 4 Heróis Migrados

| Hero ID | Novo Nome | Povo | Arte Atual em UI (Provisória) | Original Isolado (Inadequado) | Especificação Recomendada |
|---|---|---|---|---|---|
| `noctis` | **Arconte Noctis** | Eterianos | `/previa/scenarios/scenario-vampire.webp` | `noctis.webp` (exibe morcego dourado no peito e gola carmesim) | Corpo inteiro PNG/WebP transparente (`900×1200`) + busto (`512×512`) + mini (`128×128`); manto astérico lunar, marcas de energia ancestral, sem morcegos/presas |
| `dracula` | **Vesperion, Portador da Brecha** | Eterianos | `/previa/scenarios/scenario-vampire.webp` | `dracula.webp` / `hero-dracula.webp` | Corpo inteiro (`900×1200`) + busto (`512×512`); líder da Ordem da Brecha canalizando fissura cósmica |
| `fenris` | **Korgath, Arauto da Noite** | Orcs | `/previa/scenarios/scenario-werewolf.webp` | `fenris.webp` / `race-werewolf.webp` | Corpo inteiro (`900×1200`) + busto (`512×512`); chefe de clã orc em vigília noturna, armadura de fronteira |
| `luna` | **Zara, Sentinela do Eclipse** | Orcs | `/previa/scenarios/scenario-werewolf.webp` | `luna.webp` / `hero-luna.webp` | Corpo inteiro (`900×1200`) + busto (`512×128`); batedora orc sob eclipse |

---

## 2. Prioridade Alta — Identidade de Facção e Marca (5 ativos)

1. `favicon.png` (`512×512`, `32×32`, `64×64`): bandeira central vermelha (morcego) e azul (lobo) precisam refletir símbolos Eterianos e Orcs.
2. `badge Eterianos` (`512×512` WebP): substituir `previa/art/race-vampire.webp`.
3. `relicário Eterianos` (`16:9` WebP): substituir `previa/art/coroa-vampire.webp`.
4. `badge Orcs` (`512×512` WebP): substituir `previa/art/race-werewolf.webp`.
5. `relicário Orcs` (`16:9` WebP): substituir `previa/art/coroa-werewolf.webp`.

---

## 3. Prioridade Alta — 24 Cartas com Cenário Provisório

Todas utilizam atualmente `/previa/scenarios/scenario-vampire.webp` (Eterianos) ou `/previa/scenarios/scenario-werewolf.webp` (Orcs).

| ID | Novo Nome | Nome Antigo | Povo | Caminho Provisório |
|---|---|---|---|---|
| `v8` | **Primaz Lunar** | Patriarca da Noite | Eterianos | `/previa/scenarios/scenario-vampire.webp` |
| `v11` | **Convergente da Fenda** | Glutão da Cripta | Eterianos | `/previa/scenarios/scenario-vampire.webp` |
| `v14` | **Assimilador Eteriano** | Carniçal Faminto | Eterianos | `/previa/scenarios/scenario-vampire.webp` |
| `vs6` | **Dreno de Ressonância** | Colheita de Sangue | Eterianos | `/previa/scenarios/scenario-vampire.webp` |
| `w1` | **Batedor Jovem do Clã** | Filhote da Alcateia | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w2` | **Vigia da Estacada** | Vigia da Clareira | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w3` | **Aprendiz do Ocaso** | Filhote da Meia-Noite | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w4` | **Assaltante do Luar** | Predador do Luar | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w5` | **Campeão do Rito** | Guardião do Retorno | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w6` | **Bruto do Clã** | Bruto da Alcateia | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w7` | **Matriarca do Clã** | Matriarca do Uivo | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w8` | **Chefe da Meia-Noite** | Alfa da Meia-Noite | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w9` | **Falso Desertor** | Lobo em Pele de Cordeiro | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w10` | **Anciã do Clã** | Anciã do Luar | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w11` | **Convocadora do Clã** | Convocadora da Alcateia | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w12` | **Arauto do Ocaso** | Arauto do Luar | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w13` | **Escaramuçador Orc** | Filhote Faminto | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w14` | **Rastreador das Trilhas** | Rastreador da Alcateia | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w15` | **Chamador de Guerra** | Uivador da Caça | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w16` | **Arqueira Orc da Lua** | Caçadora da Lua Cheia | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w17` | **Protetor do Clã** | Lobo Alfa Jovem | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `w18` | **Veterano Ancestral** | Lobo Ancestral | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `ws1` | **Impulso do Clã** | Instinto Selvagem | Orcs | `/previa/scenarios/scenario-werewolf.webp` |
| `ws7` | **Rastro da Noite** | Faro de Sangue | Orcs | `/previa/scenarios/scenario-werewolf.webp` |

---

## 4. Prioridade Média — 7 Cartas com Arte Emprestada

| ID | Novo Nome | Nome Antigo | Povo | Código Emprestado | Caminho Atual |
|---|---|---|---|---|---|
| `v4` | **Absorvedor de Essência** | Devorador de Almas | Eterianos | `es2` | `/assets/extracted/cards/art-es2.webp` |
| `v6` | **Lâmina do Crepúsculo** | Assassino Carmesim | Eterianos | `e3` | `/assets/extracted/cards/art-e3.webp` |
| `v7` | **Moldador de Cinzas** | Senhor das Múmias | Eterianos | `es4` | `/assets/extracted/cards/art-es4.webp` |
| `v13` | **Sonda da Fenda** | Morcego Sangrento | Eterianos | `vs6` | `/assets/extracted/cards/art-vs6.webp` |
| `vs7` | **Toque da Fissura** | Mordida Vampírica | Eterianos | `es5` | `/assets/extracted/cards/art-es5.webp` |
| `ws5` | **Canto de Guerra** | Uivo de Guerra | Orcs | `hs5` | `/assets/extracted/cards/art-hs5.webp` |
| `ws8` | **Golpe Brutal** | Mordida Selvagem | Orcs | `ds8` | `/assets/extracted/cards/art-ds8.webp` |

---

## 5. Triagem Artística — 23 Cartas com Original em Revisão (`Revisar original`)

| ID | Novo Nome | Nome Antigo | Povo | Caminho Atual |
|---|---|---|---|---|
| `v1` | **Neófito do Véu** | Servo da Cripta | Eterianos | `/assets/extracted/cards/art-v1.webp` |
| `v2` | **Tecelão de Ecos** | Necromante Menor | Eterianos | `/assets/extracted/cards/art-v2.webp` |
| `v3` | **Canalizador Lunar** | Arauto Carmesim | Eterianos | `/assets/extracted/cards/art-v3.webp` |
| `v5` | **Juiz do Eclipse** | Confessor Carmesim | Eterianos | `/assets/extracted/cards/art-v5.webp` |
| `v9` | **Soberana da Ressonância** | Dominadora da Noite | Eterianos | `/assets/extracted/cards/art-v9.webp` |
| `v10` | **Guardião Eteriano** | Cavaleiro da Cripta | Eterianos | `/assets/extracted/cards/art-v10.webp` |
| `v12` | **Oráculo do Reflexo** | Senhor do Espelho | Eterianos | `/assets/extracted/cards/art-v12.webp` |
| `v15` | **Silenciador Lunar** | Ceifador da Noite | Eterianos | `/assets/extracted/cards/art-v15.webp` |
| `v16` | **Arauto da Propagação** | Barão da Peste | Eterianos | `/assets/extracted/cards/art-v16.webp` |
| `v17` | **Anciã da Transcendência** | Vampira Anciã | Eterianos | `/assets/extracted/cards/art-v17.webp` |
| `v18` | **Templário da Brecha** | Cavaleiro do Caos | Eterianos | `/assets/extracted/cards/art-v18.webp` |
| `vs1` | **Pulso Ancestral** | Pacto Rápido | Eterianos | `/assets/extracted/cards/art-vs1.webp` |
| `vs2` | **Ruptura de Contenção** | Nova de Sangue | Eterianos | `/assets/extracted/cards/art-vs2.webp` |
| `vs3` | **Dissipação Astral** | Escudo Carmesim | Eterianos | `/assets/extracted/cards/art-vs3.webp` |
| `vs4` | **Oferenda da Convergência** | Sacrifício Final | Eterianos | `/assets/extracted/cards/art-vs4.webp` |
| `vs5` | **Fervor da Ascensão** | Sede de Guerra | Eterianos | `/assets/extracted/cards/art-vs5.webp` |
| `vs8` | **Tributo do Culto Lunar** | Pacto de Sangue | Eterianos | `/assets/extracted/cards/art-vs8.webp` |
| `vs9` | **Eclipse do Véu** | Eclipse Total | Eterianos | `/assets/extracted/cards/art-vs9.webp` |
| `ws2` | **Fúria da Noite Profunda** | Fúria do Luar | Orcs | `/assets/extracted/cards/art-ws2.webp` |
| `ws3` | **Sinal dos Tambores** | Uivo de Caçada | Orcs | `/assets/extracted/cards/art-ws3.webp` |
| `ws4` | **Marcha sob a Lua** | Corrida da Lua | Orcs | `/assets/extracted/cards/art-ws4.webp` |
| `ws6` | **Névoa da Fronteira** | Escudo do Luar | Orcs | `/assets/extracted/cards/art-ws6.webp` |
| `ws9` | **Lua Rubra** | Lua de Sangue | Orcs | `/assets/extracted/cards/art-ws9.webp` |
