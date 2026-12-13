# Valores oficiais de balanceamento — 2026-12-13

Branch: `gameplay-ricardo` (a partir de `main`, commit `febf33d`).
Os valores abaixo valem para o código executado em `index.html` e para os textos de carta/herói, ajuda, detalhes, logs e prévias correspondentes.

## 1. Mártir Arcano

- Comportamento anterior: custo 3 de elixir; ao morrer, o código somava +5 ao bônus pendente de elixir do próximo turno (`pendingBonusElixir`). O texto da carta e o log do Grito de Guerra também diziam +5/devolverá 5. Divergência pré-existente encontrada: o log de morte e a marca visual já diziam 3.
- Comportamento novo: custo 5 de elixir; ao morrer, soma +3 ao bônus pendente de elixir do próximo turno. Texto da carta, log do Grito de Guerra, log de morte e marca visual dizem 3.
- Exemplo esperado (paridade): com 4 de elixir, o Mártir Arcano não pode ser jogado; com 5, pode. Se ele morrer, o bônus pendente aumenta exatamente 3 (se o ganho normal do próximo turno fosse X, o ganho total é X + 3, respeitados os limites normais do jogo).

## 2. Forja Ancestral (Brunhilda)

- Comportamento anterior: na ativação normal, o código concedia +4 de escudo à heroína (`forgeShield = 4 * mult`) e os capangas inimigos perdiam `(2 + bonus) * mult` de DEF. A ajuda dizia +4/−2 e o detalhe do efeito dobrado dizia +8/−4. Divergência pré-existente encontrada: o `powerText` da Brunhilda já dizia +2 de escudo/−1 de DEF.
- Comportamento novo: +2 de escudo à heroína e −1 de DEF (mínimo 0) aos capangas inimigos na ativação normal (`forgeShield = 2 * mult`; `defLoss = (1 + bonus) * mult`, preservando as interações existentes de multiplicador e bônus). Ajuda, `powerText` e detalhe do efeito dobrado concordam: dobrado é +4 de escudo/−2 de DEF.
- Exemplo esperado (paridade): heroína com 0 de escudo vai a 2 de escudo; um capanga inimigo com 3 de DEF vai a 2 de DEF; um com 0 de DEF permanece em 0. Com o efeito dobrado, a heroína ganha 4 de escudo e o capanga de 3 de DEF vai a 1 de DEF.

## 3. Ferreiro de Runas

- Comportamento anterior: o código somava +3 ao `bonusDmg` da estrutura para a próxima ativação; texto e detalhe diziam +3 (Torre Rúnica de 2 para 5). Divergência pré-existente encontrada: o log dizia "+1 de dano", embora o código aplicasse +3 e o próprio log mencionasse o bônus de +3 na Forja.
- Comportamento novo: soma +2 ao `bonusDmg` da estrutura para a próxima ativação. Texto, detalhe e log dizem +2; na Torre Rúnica, o dano da próxima ativação vai de 2 para 4; na Forja Ancestral, o +2 aumenta a perda de DEF dos capangas inimigos na próxima ativação.
- Exemplo esperado (paridade): Torre Rúnica com dano base 2 causa 4 na próxima ativação após o Ferreiro de Runas, e o bônus é consumido conforme a regra existente da estrutura.

## 4. Fundação Sólida

- Comportamento anterior: o código somava 4 a `freeActivations`; texto e detalhe diziam 4 ativações/4 proteções. Divergência pré-existente encontrada: o log já dizia "próximas 2 ativações".
- Comportamento novo: soma 2 a `freeActivations`; a estrutura não perde durabilidade nas próximas 2 ativações. Texto, detalhe e log dizem 2.
- Exemplo esperado (paridade): após Fundação Sólida, a 1ª e a 2ª ativações da estrutura não consomem durabilidade; a 3ª ativação volta a consumir durabilidade normalmente.

## 5. Marcha Forçada

- Comportamento anterior: o código executado já aplicava −2 de ATK permanente (mínimo 0), e o toast/fx também mostravam −2. Divergência pré-existente encontrada: texto da carta, log e prévia diziam que os capangas inimigos perdiam 3 de ATK permanentemente.
- Comportamento novo: −2 de ATK permanente (mínimo 0) em código, texto da carta, log, prévia e toast/fx. Nenhuma mudança no valor executado; apenas os textos foram corrigidos de 3 para 2.
- Exemplo esperado (paridade): um capanga inimigo com 5 de ATK vai a 3 de ATK permanentemente; um com 1 de ATK vai a 0 de ATK.

## 6. Drácula — Dominação

- Comportamento anterior: custo executado de 6 de elixir (`powerCost: 6`, verificação `p.elixir < 6` e desconto `p.elixir -= 6`); `powerName`, ajuda, banner e log diziam 6. Divergências pré-existentes encontradas: um comentário do código já dizia "9 de elixir" e a decisão da IA já só considerava usar Dominação com `p.elixir >= 9`, embora o uso automático ainda aceitasse a partir de 6.
- Comportamento novo: custo 9 de elixir em `powerCost`, `powerName`, ajuda, banner, log, verificação de execução e desconto. A IA usa Dominação somente a partir de 9 de elixir (decisão `>= 9` e portão automático `p.elixir < 9` retorna sem usar).
- Exemplo esperado (paridade): com 8 de elixir, Dominação não pode ser ativada nem pela IA; com 9 de elixir, pode ser ativada e o elixir é reduzido em 9.

## 7. Disparo da IA — Sentinela do Juízo (6 de dano)

- Comportamento anterior: a escolha automática de alvo (`snipePickAI`) e a pontuação da IA consideravam abate apenas quando `hp <= 4`, sem somar a DEF (escudo consumível) e sem considerar o escudo que bloqueia a próxima instância de dano (`shieldNext`). Divergência pré-existente encontrada: dois textos de ajuda/tutorial ainda diziam que o alvo sofreria 4 de dano, embora o disparo executado já fosse de 6.
- Comportamento novo: o tiro continua causando 6 de dano. Só conta como abate se `Vida + DEF <= 6` e o alvo não tiver o escudo que bloqueia integralmente a próxima instância de dano (`shieldNext`). Isso vale para `snipePickAI` e para a pontuação da IA ao jogar a Sentinela do Juízo. Os textos de ajuda/tutorial dizem 6 de dano.
- Exemplos esperados (paridade): alvo com Vida 4 e DEF 2, sem `shieldNext`, conta como abate (4 + 2 = 6). Alvo com Vida 4 e DEF 3 não conta como abate (4 + 3 = 7; após o tiro, resta Vida 1 e DEF 0). Alvo com Vida 2, DEF 0 e `shieldNext` ativo não conta como abate, pois o escudo bloqueia toda a instância de dano. Alvo com Vida 6 e DEF 0, sem `shieldNext`, conta como abate.

## 8. Atributos dos lacaios pela nova escala de valor por custo (planilha)

- Nova escala de valor: custo 1–2 = 20 pontos de valor; custo 3 = 18; custo 4 = 17; custo 5 = 16; e assim por diante, diminuindo 1 ponto por custo adicional (custo 6 = 15, custo 7 = 14, custo 8 = 13, custo 9 = 12, custo 10 = 11).
- Comportamento anterior: praticamente todos os lacaios estavam em torno de 20 pontos de valor, independentemente do custo, de modo que cartas caras concentravam valor demais em relação às baratas.
- Comportamento novo: os atributos oficiais da planilha foram aplicados às definições das 90 cartas de lacaio em `index.html`, alterando somente os campos `cost` (custo), `atk` (ATK), `def` (DEF) e `hp` (VIDA). Efeitos, textos, arte, interface e arquitetura não foram alterados; tokens/invocações fora da lista permanecem como estavam. Verificação por reparseamento das definições: 90/90 cartas encontradas exatamente uma vez e conferindo com a lista (70 tiveram atributos alterados e 20 já estavam nos valores oficiais); nenhuma carta não encontrada ou ambígua.
- Exemplos esperados (paridade): Cronista da Batalha tem custo 8, ATK 5, DEF 0 e VIDA 4 (`cost:8, atk:5, hp:4, def:0`). Rei da Montanha tem custo 8, ATK 5, DEF 8 e VIDA 8 (`cost:8, atk:5, hp:8, def:8`). Sentinela do Juízo tem custo 6, ATK 10, DEF 1 e VIDA 4 (`cost:6, atk:10, hp:4, def:1`), mantendo o disparo de 6 de dano e o critério de abate da IA descrito no item 7.
