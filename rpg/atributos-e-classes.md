# RPG — Atributos e Classes

Fonte: planilha "rpg turnos" (abas `atributos` e `classes`), estado em 2026-12-13.
Planilha: https://docs.google.com/spreadsheets/d/1WQBeVG12QGFV8ZV9ZnqHFl_4qoP-iV6LEbYPTj90F-8/edit

## Atributos básicos

| Atributo | O que faz | Valor por ponto | Atributo principal de |
|---|---|---|---|
| Vida (END) | Aumenta o HP máximo | +20 HP | Todas (+2 END extra para Guardião) |
| Força (FOR) | Aumenta o dano físico direto (corpo a corpo) | +2 ATK | Guardião |
| Inteligência (INT) | Aumenta o dano mágico direto | +2 ATK | Feiticeiro |
| DEX | Aumenta o dano perfurante (arco e adaga) e a precisão | +1,5 ATK perfurante / +0,25 p.p. de precisão | Ladino |
| WIS | Aumenta o MP máximo e o poder de cura | +5 MP / +0,4% de cura | Feiticeiro e Druida |
| CHA | Aumenta o dano e o HP das invocações | +0,5% de dano e HP das invocações | Druida |
| LUK | Aumenta a chance de crítico e a esquiva | +0,25 p.p. de crítico / +0,1 p.p. de esquiva | Ladino |

## Regras de nível

| Regra | Valor |
|---|---|
| Atributos principais por classe | 2, além do END universal |
| Pontos automáticos por nível | +4 END universal e +2 em cada atributo principal (8 pontos) |
| Pontos livres por nível | 3 |
| ATK total | ATK da arma + bônus do atributo da habilidade (FOR × 2, INT × 2 ou DEX × 1,5) |
| Dano da habilidade | ATK total × multiplicador da habilidade |
| Dano crítico | 175% do dano |
| Chance de crítico inicial | 5% |
| Precisão inicial | 100% |
| Esquiva inicial | 0% |
| Dano direto | Sem redução por armadura. Escudos absorvem dano antes do HP. |

## Classes e atributos principais

| Classe | Principal 1 | Principal 2 | Ganho automático por nível | Tipo de dano | Identidade |
|---|---|---|---|---|---|
| Guardião | END | FOR | +6 END / +2 FOR | Físico (corpo a corpo) | Vida alta, reflexão passiva e escudo ativo |
| Ladino | DEX | LUK | +4 END / +2 DEX / +2 LUK | Perfurante (arco e adaga) | Dano crescente contra um alvo, precisão e críticos |
| Feiticeiro | INT | WIS | +4 END / +2 INT / +2 WIS | Mágico | Dano mágico em área e escudo gerado ao atacar |
| Druida | CHA | WIS | +4 END / +2 CHA / +2 WIS | Mágico (INT) e invocações (CHA) | Cura e invocações fortalecidas por CHA |

### Habilidades passivas

- **Guardião:** ao receber um ataque, devolve ao atacante 2% do próprio HP máximo como dano.
- **Ladino:** cada ataque consecutivo contra o mesmo alvo aumenta o dano contra ele em 5%, até 20%.
- **Feiticeiro:** converte 5% do dano causado em escudo.
- **Druida:** ao curar, restaura o equivalente a 30% da cura em cada invocação.

## Progressão de HP (simulação nível 100, sem equipamento nem pontos livres em END)

| Classe | HP no nível 1 | END por nível | HP por END | HP no nível 100 |
|---|---|---|---|---|
| Guardião | 180 | 6 | 20 | 12.060 |
| Ladino | 150 | 4 | 20 | 8.070 |
| Feiticeiro | 120 | 4 | 20 | 8.040 |
| Druida | 140 | 4 | 20 | 8.060 |

- Reflexão passiva do Guardião no nível 100 (2%): 241,2
- Escudo do Guardião (10%): 1.206
