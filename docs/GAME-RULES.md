# Referência de paridade
A P2.2 usa febf33d. Para a P2.3, a referência é [de1ece0](https://github.com/ricsclf/cronicas-da-arena/blob/de1ece0/docs/regras-2026-12-13-valores-oficiais.md), ainda em revisão no PR #13.

 DEF absorve dano e se consome. Com 5 de vida e DEF 3, um golpe de 4 deixa vida 4 e DEF 0. Outro golpe de 2 deixa vida 2. Resolver imunidades e escudos especiais antes.
O relógio é compartilhado. Avançar 3 horas às 21h leva a 00h do dia seguinte. O bônus lunar vale às 00h e 03h. O período diurno vai de 06h até antes das 18h.
Para cada alteração, registrar carta, estado inicial, ação, estado final e exceções.

## Paridade da P2.3
- Mártir Arcano custa 5 e devolve 3 no próximo turno após morrer.
- Forja Ancestral concede 2 de escudo e reduz 1 de DEF dos inimigos por multiplicador.
- Ferreiro de Runas acrescenta 2 de dano à próxima ativação. Fundação Sólida concede duas ativações gratuitas.
- Marcha Forçada reduz o ataque em 2, com mínimo zero.
- Dominação custa 9. A IA da Sentinela avalia vida mais DEF até 6 e considera o escudo que bloqueia o próximo dano.
- Ao integrar, regenerar o catálogo e comparar os atributos dos 90 lacaios com a tabela do PR #13.

## Arena imperial A3
Exemplo visual sem alteração de regras. Às 09h o pátio recebe luz diurna. Às 21h a lua aparece e o ponteiro acompanha a hora do motor. Selecionar uma unidade mantém sua base no piso.

## Inspeção em combate
Toque no nome ou em ? para consultar uma carta mesmo sem elixir. A arte continua disponível para jogar ou escolher alvos válidos. O cenário mantém a proporção e recorta o excedente inferior em telas largas.

## Composição imperial
Na batalha, use o botão ? para inspecionar uma unidade. A mão exibe os nomes e permite rolagem lateral quando cheia. O astrolábio exibe a hora controlada pela partida.

## Fase de ataque manual (2026-12-15; rótulos e passe automático em 2026-12-16)
Na fase principal o jogador só joga cartas e usa o poder do herói; nenhum capanga ataca. "Encerrar turno" abre a fase de ataque: a estrutura anã e os demais efeitos de início da fase resolvem uma vez, cartas e poder travam, e o jogador escolhe atacante e alvo um por um (Provocação primeiro; herói só sem defensores ou com bypass; ataque duplo pode selecionar de novo). Sem nenhum capanga disponível para atacar, o turno passa automaticamente ao encerrar (sem segundo clique), depois de resolver a estrutura/efeitos da fase. Na fase de ataque o botão mostra "Passar turno": todas as cartas prontas não usadas atacam um alvo válido aleatório — inclusive ATK 0 — e só então o turno passa. Capanga morto não contra-ataca; o revide só acontece se o defensor sobreviver. Exemplo: capanga pronto sacrificado na fase principal não ataca; capanga usado manualmente não ataca de novo ao passar; campo vazio com Torre Rúnica causa 2 nos inimigos e já passa o turno. Vale para IA (ninguém segura ataque, nem no difícil), PvP por snapshot e servidor autoritativo (intenções `startAttackPhase`, `attack`, `concludeAttacks`; `passTurn` é o mesmo botão).

## Duração da partida e fadiga (2026-12-16)
A partida não tem tempo limite nem limite de turnos: só acaba quando um herói zera a vida (empate se os dois zerarem juntos; abandono conta como vida zerada). São 30 cartas para puxar no total (mão inicial inclusa), com o baralho de 12 reembaralhado quando acaba. Na 31ª compra, sem carta, o herói toma 1 de dano de fadiga; na 32ª toma 2; e assim por diante, crescente. Exemplo: após 30 compras a vida segue 30; três compras seguintes deixam a vida em 29, 27 e 24.
## Textos e valores (2026-12-16)
- Lâmina Relâmpago (h7): comportamento anterior 5 ATK / 4 DEF / 8 Vida; novo 12 ATK / 0 DEF / 1 Vida (planilha "card game", aba balanceamento), custo 5 e Investida inalterados. Exemplo esperado: entra e ataca no mesmo turno causando 12; qualquer dano de 1 ou mais a elimina (DEF 0, Vida 1).
- Descrições de cartas/heróis não explicam mais que a DEF absorve o dano antes da Vida; a explicação fica no tutorial (fase de ataques), nas Regras (Básico) e na palavra-chave "DEF (escudo)". Exemplo nas regras: DEF 2 / Vida 4 sofrendo 5 de dano fica DEF 0 / Vida 1.
- Dissipação Astral (vs3) mostra o número nos dois textos: "Adicione um escudo de 6 ao seu herói" / "Seu herói ganha 6 de escudo".

## Lista 2026-12-19 (Ricardo)
- Tutorial 2 (Humanos): sequência carta custo 1 (Recruta da Milícia) → Soldado Veterano (custo 2) → Capitão da Guarda (custo 3, grito +2 DEF aos outros aliados; de dia +5 com a passiva humana), no lugar do exemplo do Arauto. A carta marcada é sempre a que o texto pede. Exemplo: Recruta DEF 2 e Veterano DEF 4 em campo de dia; Capitão entra e eles vão a DEF 7 e DEF 9.
- Tutorial 1 circula o elixir só na primeira mensagem e depois apaga; tutorial dos Eterianos (fase 3) circula o relógio só na primeira mensagem e depois apaga.
- Animação de ataque levemente mais demorada (avanço 0,95s, contra-ataque 0,9s); o dano mostra "DEF −X · Vida −Y" e os selos DEF/Vida pulsam ao cair.
- Tela de vitória por raça vencedora: "Orcs venceram!", "Elfos venceram!", "Humanos venceram!", "Eterianos venceram!", "Anões venceram!" — inclusive quando quem vence é o adversário.
- Tutorial dos Anões (nova fase 5): custo 1 → custo 2 → poder do herói (3 de elixir) invoca a estrutura; ela fica no campo junto dos capangas, com cristais de durabilidade preenchidos (restantes) e vazios (gastos), ativa ao encerrar o turno antes dos ataques gastando 1 cristal. Exemplo: Forja/Torre com durabilidade 3/3 mostra ◆◆◆; após ativar, ◆◆◇ (2/3).
- Reparo Rápido (ds1): +1 de elixir e compra 1 carta (antes comprava 2; exceção à regra de compra +1 dos cantrips custo 0).
- Feitiços perfurantes novos por raça (pool 18 capangas + 12 feitiços, deck/gacha/coleção, raridade incomum): single 5 de dano a um capanga inimigo ignorando DEF e escudos, custo com +1 pelo perfurar — Lança da Coroa (Humanos, 4), Flecha Perfurante (Elfos, 5), Presa Perfurante (Orcs, 5), Lâmina Etérea (Eterianos, 4), Projétil Rúnico (Anões, 5); área 3 de dano a todos os capangas inimigos ignorando DEF e escudos, custo com +2 pelo perfurar em área (Ricardo, 2026-12-19) — Saraivada da Coroa (6), Chuva de Flechas Perfurantes (5), Garras do Clã (6), Estilhaços Etéreos (5), Saraivada Rúnica (7). Imunidade a feitiços continua valendo (Guardião Antimagia não é afetado). Exemplo: capanga DEF 7/Vida 10 com escudo sofre a Lança da Coroa e fica Vida 5, DEF 7 e escudo intacto.

- Tutorial (Ricardo, 2026-12-19): cada etapa de todos os tutoriais exige apertar Avançar; mensagens explicativas separadas da próxima instrução (ex.: morte do capanga fraco, depois o feitiço em área). A mensagem "Viu o grito do Capitão?" só aparece depois de jogar o Capitão da Guarda, nunca antes. Exemplo: nas fases de ataque dos turnos 1–2 dos Humanos, a mensagem é só a de atacar.

## Visual anões e borda dourada (Ricardo, 2026-12-19)
Sem mudança de regra, custo ou valor — só apresentação:
- Borda dourada bem visível (borda grossa pulsante + selo ⚔) no capanga aliado que pode atacar, somente na fase de ataques. Na fase principal e no capanga que já atacou, sem borda. Exemplo: capanga pronto na fase principal aparece normal; ao encerrar o turno e abrir a fase de ataques, ganha a borda dourada pulsante; depois de atacar, perde.
- Torres/estruturas anãs aparecem no campo como carta (moldura, arte grande, nome, texto do efeito e cristais de durabilidade ◆/◇ com n/m). Exemplo: Torre Rúnica 2/3 mostra ◆◆◇.
- Ativação da Torre Rúnica (estrutura de dano em área): laser fino varre a raia inimiga da esquerda para a direita sobre os capangas, junto dos 2 de dano em todos. Forja Ancestral sobe brasas na raia inimiga; Balista dispara um virote fino. Reparo, Fundação Sólida e Terremoto não disparam essas animações (só a ativação de verdade).
- Animação diferente por herói anão: Thorgar ergue a Torre Rúnica de baixo com brilho rúnico ciano (carta e retrato); Brunhilda bate a Forja Ancestral de cima, com golpe e brasas laranja (carta e retrato).

## Modelo novo de custo (Ricardo, 2026-12-19)
Custo do capanga = teto(custo dos atributos + custo extra do grito/passiva), mínimo 1. Custo dos atributos = (preço da raça × ATK/DEF/VIDA) ÷ 20, preço = peso × (10 − meta da raça), pesos ATK 1 / DEF 0,5 / VIDA 1 (Humanos 5/2,5/5; Elfos 4/3/5; Orcs 4/2,5/6; Eterianos 6/2,5/4; Anões 5/2/6). Custo extra = custo do feitiço equivalente − 1, por efeito (grito e passiva separados). O corpo de cada capanga vale custo − efeito. A planilha "card game" (aba balanceamento, colunas B/I/L com fórmulas vivas) é o oficial; os 90 capangas do jogo batem com ela carta por carta (teste `modelo-novo-2026-12-19`).
- Antes: meta de valor por custo (custo 1–3 valor 20 etc.) e compra precificada ignorando a primeira carta. Depois: sem meta de valor; capangas e cantrips custo 0 compram só 1 carta (feitiços de compra normais mantêm os números do texto).
- Extremos: Usurpadora de Vontades (roubar capanga = feitiço 8, extra 7) corpo 4/0/4 vale 2 → custo 9 (antes custo 8, corpo 8/0/4). Tecelão de Elixir (drena 8 de elixir, extra 7) corpo 6/2/2 vale 2 → custo 9 (antes custo 6, corpo 7/4/4). Exemplo: com 9 de elixir os dois são jogáveis; nenhum capanga custa mais que 9.
- Exemplos: Campeão Justiceiro custo 4 → 6 (corpo 4/4/6, grito 3 em área); Capitão da Guarda custo 4, 5/8/7; Arauto de Guerra custo 6, 4/4/2; Guardião Provocador custo 5, 3/10/6 (corpo refeito na Provocação por faixa, abaixo). Batedor de Fronteira, Veterano Ancestral, Caçador do Crepúsculo (à noite), Arquivista Lunar e Mineiro Veterano (com estrutura) compram 1 carta; Suprimento Rápido, Dádiva da Natureza, Impulso do Clã, Pulso Ancestral e Reparo Rápido dão +1 elixir e compram 1 carta.
- Tutoriais ajustados aos custos novos sem mudar as lições: fase 1 usa Oráculo do Luto (custo 4) no lugar da Sentinela de Carvalho (custo 5) e a IA joga o Capitão da Guarda com 4 de elixir; fase 2 joga o Capitão da Guarda (custo 4) no turno 4; fase 3 joga o Curandeiro do Luar (custo 3) no turno 3; fase 4 marca o Vigia da Estacada (custo 2) à meia-noite; fase 5 só marca o Ferreiro de Runas (custo 5) com 5 de elixir.

## Animações uma por uma, deck do oponente e Golpe Brutal (Ricardo, 2026-12-19)
- Golpe Brutal (ws8): antes custo 2, 2 de dano a um capanga inimigo (4 à meia-noite); depois custo 3, 3 de dano (5 à meia-noite 00h–06h), pela fórmula de feitiço single orc. Planilha sincronizada. Exemplo: capanga DEF 1/Vida 10 sofre o Golpe de dia e fica DEF 0/Vida 8; à meia-noite fica DEF 0/Vida 6.
- Apresentação: cada ação reproduz um evento por vez sobre o estado daquele passo — carta jogada pelo oponente aparece ~1s antes do efeito, cada ataque (manual, automático ao passar turno e do inimigo) anima sozinho e a vida/DEF caem no passo do dano, não tudo de uma vez no estado final. Exemplo: herói a 25 contra feitiço de 3 e ataques de 6 e 5 mostra 25 → 22 → 16 → 11, com a carta do feitiço revelada antes do primeiro dano.
- Deck e mão do oponente aparecem virados, só com a quantidade de cartas; o conteúdo continua oculto.
- Investigação 25→10 vs Eterianos sem campo inimigo no fim: o turno da IA resolvia instantâneo e só o estado final aparecia; feitiços/poderes eterianos destroem/sacrificam os próprios capangas virando dano ao herói (Oferenda da Convergência soma o custo dos aliados sacrificados; Drenadora Ancestral rouba 5 e o Sacrifício do Noctis soma o custo do sacrificado), então o campo final vazio escondia a origem do dano. Com a reprodução passo a passo, cada fonte aparece.

## Grito visível e meia-noite 00h–06h (Ricardo, 2026-12-19)
- Antes: texto do grito de guerra/passiva só aparecia ao clicar/ampliar a carta; no montador, clicar alternava a carta direto. Depois: o texto fica visível na carta (mão, montador, coleção) antes de clicar; no montador, clicar abre a carta ampliada pra ler e decidir, com botão Colocar/Tirar do deck. Exemplo: clicar numa carta fora do deck abre a ampliada e nada entra no deck até apertar "Colocar no deck".
- Meia-noite: antes janela 00h–03h, um turno (2026-12-18). Depois: volta a 00h–06h, dois turnos (00h e 03h), expira quando o dia começa às 06h — vale pro buff da raça, Matriarca/Alfa, Filho da Meia-Noite, extras de grito/feitiço/herói e textos. Sem acumular: entrar na janela não dobra de novo às 03h. Exemplo: orc buffado às 00h continua buffado às 03h e perde o bônus às 06h.

## Descrições diretas e sessão salva (Ricardo, 2026-12-19)
- Descrições: antes, o detalhe ao ampliar a carta explicava o que ela não fazia ou o óbvio (Mineiro Veterano: "Sem estrutura em campo, ele entra como um capanga comum e não compra nada"; Chuva de Pedras: "Capanga imune a feitiços não é afetado"). Depois: uma frase direta e concisa, só o que a carta faz, com os números — o detalhe exibido é a própria descrição. Exemplos: Mineiro Veterano "Grito de Guerra: com uma estrutura em campo, compre 1 carta."; Chuva de Pedras "Cause 2 de dano a todos os capangas inimigos." Carta sem habilidade mostra "Sem habilidade." Números conferidos no motor (Golpe Brutal 3 de dano, 5 à meia-noite, também no texto editorial).
- Sessão salva: antes, a sessão só restaurava nas telas Conta/PvP, então atualizar a página na home mostrava "Visitante" e pedia login de novo. Depois: a sessão restaura já na abertura, em qualquer tela, com persistência local explícita; enquanto restaura, a tela de conta mostra "Restaurando sessão..." em vez do formulário. Exemplo: logado, atualizar a página mantém a conta conectada; sair da conta continua deslogando.

## Provocação por faixa e Avatar da Devastação (Ricardo, 2026-12-19)
- Provocação custa 1,5 de elixir em capanga de custo 1–5, 2 em custo 6–7 e 2,5 em custo 8–9 (antes: 0,5×VIDA + 0,25×DEF). Corpos refeitos na planilha "card game" mantendo o custo de cada carta (corpo = custo − efeito): Guardião Provocador 5, 3/10/6; Cavaleiro do Julgamento 6, 4/6/9; Anjo da Guarda 7, 5/6/8; Colosso da Fronteira 7, 5/6/6; Sentinela de Carvalho 5, 7/9/3; Guardião Antimagia 7, 12/4/4; Sentinela da Mina 2, 0/2/1; Guarda do Portão 4, 4/6/3 (inalterado); Guardião do Cofre 7, 5/11/7; Colosso de Granito 7, 6/12/6. Exemplo: Sentinela da Mina custo 2 paga 1,5 pela Provocação e sobra corpo valendo 0,5 (0/2/1).
- Avatar da Devastação (e8): antes custo 8, grito matava só os capangas inimigos. Depois: custo 9, corpo mantido 6/2/2, grito mata todos os outros capangas, inclusive aliados — o Avatar fica em campo e estruturas não são afetadas. Descrição: "Grito de Guerra: mata todos os outros capangas." Exemplo: Avatar entra com 2 aliados e 3 inimigos em campo; os 5 morrem e só o Avatar resta.

## Pacote das 5h — escala do extra, DEF 0,75, Titã/Falso Desertor/Colosso (Ricardo, 2026-12-20)
Planilha "card game" (aba balanceamento) é o oficial; os 90 capangas do jogo batem com ela carta por carta (custo/ATK/DEF/VIDA, teste `modelo-novo-2026-12-19` atualizado + `pacote-2026-12-20`).
- Escala do extra do grito/passiva: antes feitiço equivalente − 1 pra tudo (feitiço 1 saía grátis). Depois: feitiço 1 → extra 0,5; feitiço 2 → extra 1,25; feitiço 3+ → feitiço − 1. 26 corpos reajustados mantendo o custo. Exemplo: Espião da Floresta custo 3, antes 8/1/5, depois 8/0/3 (extra 0,5 + DEF 0,75).
- DEF vale 0,75: antes peso do atributo DEF 0,5 no custo dos atributos; depois 0,75. DEF reduzida mantendo ATK/VIDA/custo (ex.: Guardião da Muralha custo 7, antes 6/12/16, depois 6/8/14). Preço-base de efeito +DEF continua metade do ATK equivalente — ajustar pra 0,75 ficou em aberto, sem decisão.
- 25 resíduos da calibração antiga consertados: corpo = custo − extra, custo mantido. Exemplos: Executor do Eclipse custo 8, antes 4/0/4, depois 11/0/11 (extra 2,5, elimina custo ≤ 3 — decisão do Ricardo; remoções limitadas parecidas na mesma lógica); Invocador de Ecos custo 6, antes 4/2/2, depois 10/4/5 (extra 1,25). Onde não havia preço-base, os valores são calibração ancorada no 2,5 do Executor e aguardam validação do Ricardo.
- Titã da Floresta (e12): antes custo 6, 9/8/8, passiva de imunidade a feitiços nos outros aliados. Depois: custo 6, 9/5/7, grito de guerra +3 ATK e +3 DEF nos outros capangas aliados (ele mesmo não recebe; imunidade em área removida). Exemplo: Batedor da Floresta 3/0/1 em campo vira 6/3/1 quando o Titã entra.
- Falso Desertor (w9): antes custo 8, 1/8/1, infiltrava-se no campo inimigo por 2 rodadas e matava todos daquele lado. Depois: custo 8, 10/2/5, entra no próprio campo; passiva: quando morre, causa 4 de dano a todos os capangas inimigos (DEF-escudo absorve; não é feitiço). Exemplo: Soldado Veterano 3/2/3 e Recruta 2/1/1 inimigos — o Desertor morre, o Soldado fica DEF 0/Vida 1 e o Recruta morre.
- Colosso de Granito (d17, editado pelo Ricardo na planilha): antes custo 7, 6/12/6. Depois: custo 6, 4/10/5, Provocação, grito escudo no herói igual à durabilidade da estrutura × 2 (exceção documentada com peso de DEF 0,5 na fórmula dele). Exemplo: estrutura com durabilidade 3 → herói ganha 6 de escudo.
- Convocadora do Clã: texto atualizado pros corpos novos que ela invoca — Vigia 4/1/3 e, à meia-noite, Bruto 10/4/7.

## Redução, eliminação limitada e Reflexo do Véu (Ricardo, 2026-12-20)
- Fórmula de redução: debuff custa o dobro do buff equivalente (−ATK permanente em área 1/ponto; −DEF metade). Marcha Forçada (hs7): antes custo 2, −3 ATK em área; depois −2 ATK. Muralha de Pedra (ds5): antes custo 2, −5 ATK permanente em área; depois −3 ATK permanente. Exemplo: Titã da Floresta 9 ATK sofre a Muralha e fica 6 ATK.
- Eliminação limitada: extra = limite máximo − 1, corpo = custo − extra, custo mantido em 8. Executor do Eclipse (v5, elimina custo ≤ 3): antes 11/0/11 (extra 2,5), depois 12/0/12 (extra 2). Caçador do Crepúsculo (v15, destrói ATK ≤ 3): antes 8/3/10, depois 10/4/11 (extra 2). Soberano do Véu (v8, elimina todos de custo ≤ 5): antes 4/2/4, depois 6/4/7 (extra 4).
- Reflexo do Véu (v12, atributos editados pelo Ricardo na planilha): antes custo 7, 9/2/9; depois custo 6, 5/0/12 ATK/DEF/VIDA. Passiva reflete qualquer dano que o herói eteriano sofrer, inclusive o dano do dia (−6/rodada). Exemplo: herói eteriano a 30 com o Reflexo em campo, de dia perde 6 pelo sol e o herói inimigo perde 6 também.
- Escudo do herói defende qualquer dano ao herói, de qualquer fonte — ataque, feitiço, poder, auto-infligido, dano do dia e fadiga por excesso de cartas puxadas (antes só ataque/feitiço; sol e fadiga furavam o escudo). O Reflexo espelha só o dano que passar do escudo. Exemplo: escudo 4 e sol de 6 → escudo zera, herói perde 2 e o Reflexo espelha 2; escudo 1 e fadiga de 3 → herói perde 2.

## Deck salvo não volta ao original (Ricardo, 2026-12-20)
- Antes: logado, o deck salvo ficava só no aparelho (o autosync subia o progresso, mas não os decks) e, ao reiniciar, a nuvem antiga sobrescrevia o deck local — voltava ao original. Depois: o autosync sobe os decks junto, cada edição de deck ganha carimbo de tempo e, ao abrir, o deck mais novo vence (local ou nuvem); nuvem antiga sem carimbo não apaga deck local. Exemplo: salvar o Deck 1, fechar e reabrir o jogo logado mantém o Deck 1 salvo e em uso.

## Pacote da tarde — Sentinela, Cântico, Bênção, Kaelith e nerf élfico (Ricardo, 2026-12-20)
Planilha "card game" é o oficial; publicado junto com as artes do PV já na main (PRs #56/#57, só imagem/caminho de arte).
- Sentinela da Mina (d2): antes custo 2, 0/1/1 ATK/DEF/VIDA, Provocação. Depois: custo 2, 3/3/1, sem Provocação; passiva: quando a estrutura aliada ativa, ganha +2 de DEF (cada ativação conta). Exemplo: Sentinela DEF 3 em campo, a Forja ativa na fase de ataque e ele vai a DEF 5; ativando de novo, DEF 7.
- Cântico de Guerra (es6): antes custo 2, capangas aliados +4 ATK. Depois: custo 2, +3 ATK. Exemplo: Batedor 3 ATK vira 6 ATK.
- Bênção da Lua (es9): antes custo 2, aliados +3 ATK/+3 Vida (de dia +4/+4). Depois: custo 3, +2/+2 (de dia +3/+3). Exemplo: à noite um capanga 3/0/1 vira 5/0/3; de dia vira 6/0/4.
- Kaelith, Rajada da Reserva: antes gastava todo o elixir (mínimo 3) e causava dano igual ao gasto. Depois: dano = elixir gasto − 2. Exemplo: gastar 3 causa 1 de dano em todos os capangas inimigos; gastar 7 causa 5.
- Nerf de elixir dos elfos (+1 de custo em geração/baixar elixir do adversário, teto 10, corpos mantidos): Ladino do Crepúsculo 5→6, Oráculo do Luto 4→5, Mártir Arcano 8→9, Ancião da Nascente 7→8, Tecelão de Elixir 9→10; Dádiva da Natureza 0→1, Dreno Futuro 5→6, Dádiva da Nascente 3→4. Silêncio Arcano custo 10 mantido (passaria de 10). Exemplo: Dádiva da Natureza agora custa 1 e devolve +1 de elixir e compra 1 (líquido 0). Tutorial fase 1 ajustado: a lição do turno 2 usa o Espião da Floresta (custo 3) no lugar do Oráculo (custo 5).

## Animações do inimigo visíveis (Ricardo, 2026-12-20)
- Antes: a carta jogada pelo oponente aparecia junto com o efeito (capanga já em campo na revelação), o avanço do atacante era curto e, em aparelho com movimento reduzido, a animação de ataque/grito era apagada (duração 0,01s) — Ricardo não conseguia ver as animações do inimigo jogando. Depois: a carta inimiga é revelada grande, com fundo e rótulo "Oponente jogou", por ~1,1s ANTES do efeito (capanga ainda fora do campo, dano do feitiço ainda não aplicado); só então o efeito entra, um passo por vez. Exemplo: IA joga Aprendiz de Forja — a carta aparece na tela com o campo inimigo ainda vazio; 1,1s depois o Aprendiz entra em campo animado.
- Ataque/contra-ataque avança mais (46px, escala 1,14, contorno dourado) e o passo do ataque dura 900ms; grito/habilidade pulsa maior com contorno. Movimento reduzido encurta a animação (0,45s), mas não apaga. Poder do herói inimigo também mostra o selo no herói dele, além do meio da arena.
- PvP: capanga novo do oponente entra animado, o atacante inimigo avança na tela e o dano nos meus capangas/herói aparece em selo (antes, no PvP, só aparecia o selo genérico "Ataque!"/"Feitiço!" e o campo mudava de uma vez).

## Raios e efeitos de ataque (#61, visual)
Sem mudar regra, custo ou atributo — só apresentação:
- Todo ataque de capanga tem um raio origem→alvo sobre a arena: de capanga a capanga ou de capanga ao herói adversário. O contra-ataque ganha o mesmo vínculo, em outra cor. O raio é uma camada independente e não substitui a animação de avanço (`is-attacking`), o aviso central ("X atacou Y!") nem os números de DEF/Vida que aparecem no passo do dano.
- Poder de herói com alvo usa o avatar do herói como origem: Rajada da Reserva, Dominação, Sacrifício Sanguinário, Emboscada Lunar e demais poderes que atingem/buffam capangas ou o herói adversário ganham raios até os alvos efetivamente atingidos. Poderes sem alvo mantêm o burst atual.
- Com movimento reduzido os raios continuam visíveis, apenas encurtados. A camada lê a posição dos elementos no DOM; não muda IDs, estado, balanceamento nem a fila de passos.
