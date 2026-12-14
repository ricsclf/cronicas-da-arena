# Capangas na nova meta de valor por custo (2026-12-14)

Meta de Ricardo: custo 1-3 valor 20; 4-5 valor 19; 6 valor 18; 7 valor 17; 8 valor 16; 9 valor 15; 10 valor 14.
Ajuste só de atributos (ATK/DEF/VIDA), priorizando o atributo de maior coeficiente da raça, sem inutilizar a carta.
Valor = fórmula da planilha balanceamento (atributos ponderados ÷ custo + grito + passiva).

| custo | n | média antes | média depois | meta |
|---|---|---|---|---|
| 1 | 9 | 19.94 | 20.33 | 20 |
| 2 | 13 | 19.96 | 19.91 | 20 |
| 3 | 14 | 17.80 | 19.91 | 20 |
| 4 | 17 | 17.06 | 19.02 | 19 |
| 5 | 16 | 15.85 | 19.01 | 19 |
| 6 | 8 | 15.01 | 18.09 | 18 |
| 7 | 7 | 14.13 | 17.00 | 17 |
| 8 | 5 | 13.59 | 16.05 | 16 |
| 10 | 1 | 11.90 | 14.00 | 14 |

## Exceções (erro > 0,35, granularidade dos atributos)

- Batedor de Fronteira (custo 1): 20.5 vs meta 20
- Filhote da Alcateia (custo 1): 21.0 vs meta 20
- Vigia da Clareira (custo 2): 19.5 vs meta 20
- Filhote da Meia-Noite (custo 2): 19.5 vs meta 20
- Rastreador da Alcateia (custo 2): 20.5 vs meta 20
- Servo da Cripta (custo 1): 21.0 vs meta 20
- Necromante Menor (custo 3): 19.5 vs meta 20
- Arauto Carmesim (custo 2): 19.27 vs meta 20
- Sentinela da Mina (custo 1): 20.5 vs meta 20

## Alterações por capanga (ATK/DEF/VIDA antes → depois, valor antes → depois)

- Guardião Provocador (c3): [2, 4, 5] → [2, 4, 6]; 18.33 → 20.0
- Capitão da Guarda (c3): [3, 1, 4] → [3, 1, 5]; 18.33 → 20.0
- Escudeiro Jurado (c4): [3, 2, 4] → [3, 2, 5]; 17.50 → 18.75
- Arqueiro de Elite (c3): [4, 3, 3] → [4, 3, 4]; 18.55 → 20.21
- Campeão Justiceiro (c4): [2, 2, 4] → [2, 3, 5]; 17.19 → 19.06
- Cavaleiro do Julgamento (c4): [3, 2, 6] → [3, 3, 7]; 17.19 → 19.07
- Ferreiro de Guerra (c4): [3, 2, 3] → [3, 3, 4]; 17.19 → 19.06
- Lâmina Relâmpago (c5): [5, 3, 5] → [5, 4, 8]; 15.50 → 19.0
- Capitão de Assalto (c5): [3, 2, 5] → [3, 2, 8]; 16.00 → 19.0
- Anjo da Guarda (c7): [5, 7, 7] → [5, 7, 11]; 14.07 → 16.93
- Colosso da Fronteira (c7): [5, 6, 7] → [5, 6, 11]; 14.28 → 17.14
- Guardião da Muralha (c7): [4, 9, 6] → [4, 9, 10]; 14.29 → 17.14
- Cronista da Batalha (c8): [5, 0, 4] → [5, 1, 7]; 13.69 → 15.87
- Batedor da Floresta (c1): [3, 0, 2] → [5, 0, 1]; 19.00 → 20.0
- Broto Espinhoso (c1): [2, 0, 2] → [4, 0, 1]; 19.00 → 20.0
- Ladino do Crepúsculo (c2): [6, 1, 2] → [5, 2, 2]; 19.75 → 20.0
- Dançarina das Folhas (c3): [5, 2, 2] → [6, 2, 3]; 17.34 → 20.0
- Espião da Floresta (c2): [5, 1, 2] → [6, 0, 2]; 20.25 → 20.0
- Oráculo do Luto (c3): [6, 3, 2] → [9, 2, 2]; 18.16 → 20.0
- Mártir Arcano (c5): [7, 2, 3] → [7, 3, 8]; 13.27 → 18.97
- Sentinela de Carvalho (c4): [6, 8, 3] → [9, 8, 3]; 16.75 → 19.0
- Caçador do Alvorecer (c4): [9, 4, 2] → [9, 6, 2]; 17.25 → 19.0
- Titã da Floresta (c5): [7, 4, 5] → [7, 6, 7]; 15.60 → 19.0
- Ancião da Nascente (c5): [8, 6, 4] → [8, 10, 4]; 16.20 → 19.0
- Sentinela do Juízo (c6): [10, 1, 4] → [10, 2, 7]; 14.92 → 18.0
- Tecelão de Elixir (c6): [7, 0, 4] → [7, 4, 5]; 14.83 → 18.0
- Druida da Nascente (c6): [10, 4, 5] → [10, 8, 6]; 14.80 → 17.97
- Guardião Antimagia (c7): [10, 4, 6] → [12, 4, 9]; 14.00 → 17.0
- Senhor da Tempestade Verde (c7): [11, 3, 5] → [11, 6, 7]; 14.08 → 17.0
- Avatar da Devastação (c10): [5, 0, 8] → [7, 0, 11]; 11.90 → 14.0
- Filhote da Meia-Noite (c2): [4, 2, 3] → [4, 1, 3]; 21.00 → 19.5
- Rastreador da Alcateia (c2): [5, 2, 2] → [5, 3, 2]; 19.00 → 20.5
- Predador do Luar (c3): [7, 3, 3] → [7, 4, 4]; 16.83 → 19.83
- Lobo em Pele de Cordeiro (c3): [2, 2, 1] → [2, 2, 2]; 18.00 → 20.0
- Arauto do Luar (c3): [4, 1, 3] → [4, 1, 4]; 17.67 → 19.67
- Uivador da Caça (c3): [5, 2, 3] → [5, 2, 4]; 18.33 → 20.33
- Guardião do Retorno (c3): [6, 3, 3] → [6, 3, 4]; 17.67 → 19.67
- Caçadora da Lua Cheia (c4): [7, 3, 2] → [7, 4, 3]; 16.69 → 18.94
- Bruto da Alcateia (c5): [6, 3, 3] → [6, 4, 5]; 15.75 → 18.75
- Matriarca do Uivo (c5): [8, 6, 5] → [8, 7, 7]; 16.00 → 19.0
- Anciã do Luar (c8): [5, 4, 5] → [5, 4, 9]; 13.12 → 16.12
- Lobo Alfa Jovem (c5): [8, 7, 4] → [8, 8, 6]; 15.80 → 18.8
- Convocadora da Alcateia (c6): [4, 5, 4] → [4, 5, 7]; 15.17 → 18.17
- Alfa da Meia-Noite (c6): [8, 7, 5] → [8, 7, 8]; 15.17 → 18.17
- Lobo Ancestral (c7): [5, 4, 4] → [5, 4, 7]; 14.23 → 16.8
- Necromante Menor (c3): [2, 1, 2] → [3, 1, 2]; 17.50 → 19.5
- Devorador de Almas (c3): [3, 1, 6] → [4, 1, 6]; 17.67 → 19.67
- Ceifador da Noite (c4): [2, 2, 4] → [3, 2, 5]; 16.56 → 18.81
- Assassino Carmesim (c4): [6, 1, 1] → [7, 1, 1]; 17.50 → 19.0
- Glutão da Cripta (c4): [4, 1, 4] → [5, 1, 5]; 16.75 → 19.0
- Carniçal Faminto (c4): [2, 6, 8] → [3, 6, 9]; 17.00 → 19.25
- Barão da Peste (c4): [2, 3, 4] → [3, 3, 5]; 17.00 → 19.25
- Confessor Carmesim (c5): [3, 0, 3] → [5, 0, 4]; 16.11 → 19.11
- Senhor das Múmias (c5): [3, 3, 4] → [5, 3, 5]; 16.20 → 19.2
- Cavaleiro da Cripta (c5): [6, 6, 9] → [8, 6, 10]; 16.20 → 19.2
- Senhor do Espelho (c6): [4, 4, 6] → [7, 4, 6]; 15.25 → 18.25
- Vampira Anciã (c5): [3, 4, 5] → [6, 4, 5]; 15.50 → 19.1
- Cavaleiro do Caos (c6): [5, 5, 7] → [8, 5, 7]; 15.20 → 18.2
- Patriarca da Noite (c8): [6, 1, 10] → [10, 1, 10]; 13.12 → 16.12
- Dominadora da Noite (c8): [4, 0, 4] → [5, 0, 5]; 15.00 → 16.12
- Sentinela da Mina (c1): [1, 2, 1] → [1, 3, 1]; 19.00 → 20.5
- Mineiro Veterano (c2): [2, 2, 2] → [2, 1, 2]; 20.50 → 19.75
- Ferreiro de Runas (c3): [3, 4, 3] → [3, 6, 4]; 17.00 → 20.0
- Guarda do Portão (c3): [2, 5, 5] → [2, 5, 6]; 17.83 → 19.83
- Demolidor (c4): [2, 3, 3] → [2, 3, 4]; 17.62 → 19.12
- Engenheiro de Campo (c4): [4, 4, 5] → [4, 4, 6]; 17.40 → 18.9
- Artilheiro Anão (c4): [3, 3, 2] → [3, 6, 3]; 16.50 → 19.13
- Martelador (c4): [5, 5, 5] → [5, 7, 6]; 16.88 → 19.12
- Clérigo da Pedra (c4): [3, 5, 6] → [3, 6, 7]; 17.02 → 18.9
- Mestre de Obras (c5): [3, 6, 7] → [3, 7, 9]; 16.20 → 18.9
- Capitão da Guarda Real (c5): [4, 6, 7] → [4, 7, 9]; 16.40 → 19.1
- Construtor de Balistas (c5): [4, 6, 7] → [4, 7, 9]; 16.40 → 19.1
- Guardião do Cofre (c5): [3, 7, 7] → [3, 7, 9]; 16.50 → 18.9
- Runeiro Ancião (c6): [4, 7, 7] → [4, 8, 10]; 14.75 → 18.0
- Colosso de Granito (c7): [5, 8, 8] → [5, 10, 11]; 14.00 → 17.0
- Rei da Montanha (c8): [5, 8, 8] → [5, 8, 12]; 13.00 → 16.0
