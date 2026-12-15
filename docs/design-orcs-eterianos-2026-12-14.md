# Design visual — Orcs e Eterianos (ilustrações das cartas)

> Proposta de direção de arte para aprovação de Ricardo (2026-12-14). Escopo: **só ilustração/figurinha**.
> Nenhuma carta nova, nenhum custo/atributo/efeito alterado — são as cartas que já existem no jogo.
> Fontes: catálogo editorial do jogo (`src/editorial/catalog.ts`, `migracao-54.json`), universo Cinco Coroas
> (DEC-001; Eterianos = humanos transformados pelo éter, Culto Lunar; Orcs = elfos transformados, clãs tribais).

## Padrão herdado de Humanos, Elfos e Anões

As três raças aprovadas seguem a mesma gramática, e Orcs/Eterianos devem segui-la:

- **Uma figura dominante por carta**, em pose de ação ou ritual legível em tamanho pequeno (mão do jogador),
  ocupando ~85% da janela de arte do template ArcaneCard; fundo de cenário simplificado, sem poluição.
- **Família de materiais da raça** em todas as cartas (é o que identifica a raça de relance):
  Humanos = linho marfim, aço escovado, bronze de latão, arcos de Asterian (dourado #D4B25A);
  Elfos = vidro soprado, fibras vegetais, pedra purificada, água luminosa (verde #3D8A58);
  Anões = bronze polido, pedra rúnica, astrolábios (cobre #B66B2E).
- **Luz da afinidade**: Humanos diurna/dourada, Elfos diurna filtrada pela floresta, Anões quente de forja.
- **Moldura e raridade**: mesma moldura escura para todas as raças; a raridade aparece na cor da gema/borda
  (comum → lendária/heroica), nunca mudando a ilustração. A cor de sotaque da raça entra nos detalhes da arte,
  não na moldura, para não competir com a leitura de raridade.
- **Feitiços** mostram o efeito acontecendo (não um retrato): cena do fenômeno, com o conjurador pequeno ou ausente.
- **Heróis** em corpo inteiro, pose icônica, cenário da raça atrás; retrato e miniatura derivados da mesma arte.

## Eterianos — direção visual

- **Quem são**: humanos transformados pela exposição ao éter; Culto Lunar, transformação/transcendência
  (sombra: destruição). Moralidade individual — nada de vilão caricato.
- **Família visual** (já definida no catálogo): lápis-lazúli, observatórios astrais, prata fosca e marcas do éter.
  Sotaque atual #8A2E3F (carmesim) — **ponto de decisão**: manter o carmesim como herança ou migrar o sotaque
  para violeta/azul-lunar, que combina com lápis-lazúli e afasta de vez a leitura "vampiro/sangue".
  Esta proposta assume **violeta de éter + prata + azul-noite**, carmesim só em detalhes mínimos.
- **Corpo**: humanos de pele pálida com veias/marcas de éter violeta brilhantes, olhos luminosos, mantos de
  culto com bordados de constelações, véus, tiaras de lua crescente. Sem presas, sem morcegos, sem caixões,
  sem sangue como elemento central — o elemento é **luz de éter e luar**.
- **Cenário**: santuários e observatórios lunares, escadarias, círculos astrais, eclipse e lua cheia.
- **Estado atual**: as 27 cartas e os 2 heróis já têm **arte aprovada** do PV. A tabela abaixo serve como
  conferência de consistência: se a arte atual já mostra isso, mantém; divergência vira ajuste pontual.
  Pendências conhecidas do catálogo: cenário lunar provisório e brasão/relicário antigos com iconografia de
  morcego aguardando substituição.

### Heróis eterianos

| Herói | Status da arte | Ilustração |
|---|---|---|
| Arconte Noctis (básico) | Aprovada | Arconte de manto azul-noite e gola alta de prata fosca, mão erguida sobre um altar onde um aliado se desfaz em luz de éter; observatório e lua crescente atrás. |
| Vesperion, Portador da Brecha (heroico) | Aprovada | Figura imponente com uma brecha de luz violeta aberta no peito, manto de constelações flutuando sem gravidade, um capanga inimigo sendo puxado para dentro da brecha. |

### Capangas eterianos (18)

| ID | Carta | Arte | Ilustração |
|---|---|---|---|
| v1 | Neófito do Véu | Aprovada | Jovem neófito humano de manto azul-noite e véu translúcido sobre os olhos, ajoelhado diante de um círculo astral; marcas finas de éter violeta subindo pelos braços. Postura humilde, luz de lua vindo de cima. |
| v2 | Tecelão de Ecos | Aprovada | Tecelão de manto lápis-lazúli costurando fios de luz prateada entre dois ecos translúcidos de aliados caídos; agulha longa como varinha, observatório ao fundo. |
| v3 | Canalizador Lunar | Aprovada | Canalizador de túnica branca-azulada erguendo um cálice de prata que recebe um feixe de luar; o feixe se curva e toca o peito de um aliado ferido fora de quadro. |
| v4 | Absorvedor de Essência | Aprovada | Figura alta de máscara lisa absorvendo, pelas palmas abertas, um redemoinho de essência violeta que sai de um aliado caído; veias de éter acesas no pescoço. |
| v5 | Juiz do Eclipse | Aprovada | Juiz de manto escuro e gola alta, metade do rosto em sombra de eclipse, apontando um dedo luminoso para um inimigo pequeno que se desfaz em cinzas prateadas. |
| v6 | Lâmina do Crepúsculo | Aprovada | Assassina esguia de capuz e lâmina curva de prata fosca em salto sobre telhados de santuário, rastro de éter violeta atrás da lâmina; crepúsculo roxo ao fundo. |
| v7 | Moldador de Cinzas | Aprovada | Moldador de avental ritualístico moldando com as mãos uma figura humana de cinzas e luz, como escultor; outras silhuetas de cinza se erguendo ao redor. |
| v8 | Primaz Lunar | Aprovada | Primaz idoso de coroa de prata e manto bordado de constelações, de pé em escadaria de observatório, braços abertos dissipando silhuetas inimigas em poeira lunar. |
| v9 | Soberana da Ressonância | Aprovada | Soberana de vestido azul-profundo e tiara de lua crescente estendendo a mão; um capanga inimigo ajoelha-se diante dela com os olhos tomados por luz violeta. |
| v10 | Guardião Eteriano | Aprovada | Guardião de armadura de prata fosca e escudo com olho astral gravado, lança vertical, postura de sentinela diante de portal de santuário lunar. |
| v11 | Convergente da Fenda | Aprovada | Figura deformada pela convergência: manto rasgado, várias marcas de éter convergindo para um núcleo brilhante no peito, silhuetas de aliados sendo puxadas para dentro dele. |
| v12 | Oráculo do Reflexo | Aprovada | Oráculo sentado diante de um espelho oval flutuante; no reflexo, o herói inimigo recebendo o mesmo ferimento que ele. Olhos vendados com faixa de prata. |
| v13 | Sonda da Fenda | Aprovada | Sonda mecânico-arcana pequena, esfera de lápis-lazúli com asas de prata e um olho de éter, voando sobre ruínas com um fio de luz drenando para trás. Sem morcego. |
| v14 | Assimilador Eteriano | Aprovada | Assimilador magro de pele marcada por veias violeta, agachado sobre um aliado caído absorvendo essência pela boca entreaberta; expressão de fome contida, não monstruosa. |
| v15 | Silenciador Lunar | Aprovada | Silenciador de manto negro-azulado e foice curta de prata, dedo sobre os lábios em gesto de silêncio, inimigo caindo atrás dele sob lua cheia. |
| v16 | Arauto da Propagação | Aprovada | Arauto de estandarte do Culto Lunar pregando de uma sacada para uma multidão de neófitos; pergaminhos e mapas astrais voando ao redor (compra de cartas). |
| v17 | Anciã da Transcendência | Aprovada | Anciã serena de cabelos brancos e pele translúcida com constelações sob a pele, flutuando levemente, um fio de vida dourado saindo do herói inimigo para a mão dela. |
| v18 | Templário da Brecha | Aprovada | Templário de armadura azul-noite com brecha de luz violeta no peito, espada cravada no chão; atrás dele, a silhueta de um neófito nascendo da luz. |

### Feitiços eterianos (9)

| ID | Carta | Arte | Ilustração |
|---|---|---|---|
| vs1 | Pulso Ancestral | Aprovada | Pulso de luz violeta expandindo de um cristal de éter sobre um altar, ondas concêntricas desenhando um círculo astral no ar. |
| vs2 | Ruptura de Contenção | Aprovada | Barreira de contenção se rompendo: vidro arcano rachando e liberando uma onda de éter que varre silhuetas inimigas; no centro, o conjurador ferido pela própria onda. |
| vs3 | Dissipação Astral | Aprovada | Feixe de luz astral dissolvendo escudos e armaduras inimigas em partículas prateadas, como sal se desfazendo na água. |
| vs4 | Oferenda da Convergência | Aprovada | Círculo ritual completo visto de cima: aliados se desfazendo em luz ao redor de uma fenda luminosa que dispara um raio contra a fortaleza inimiga. |
| vs5 | Fervor da Ascensão | Aprovada | Fileira de capangas eterianos com os olhos acesos em violeta e armas erguidas, aura de fervor subindo como chama fria azul. |
| vs6 | Dreno de Ressonância | Aprovada | Onda circular de dreno: fios de essência saindo de todos os inimigos e convergindo para o herói eteriano, que se regenera. |
| vs7 | Toque da Fissura | Aprovada | Mão marcada de éter tocando o peito de um capanga inimigo; uma fissura de luz se abre nele e um fio de vida volta para o conjurador. |
| vs8 | Tributo do Culto Lunar | Aprovada | Altar do Culto Lunar com um aliado ajoelhado se desfazendo em páginas e luz; três pergaminhos luminosos surgindo acima do altar. |
| vs9 | Eclipse do Véu | Aprovada | Eclipse total sobre o santuário: disco negro com coroa violeta, véu de sombra caindo sobre a paisagem e acendendo as marcas de éter dos eterianos. |

## Orcs — direção visual

- **Quem são**: descendentes de elfos transformados pelo éter; clãs tribais das Terras Livres e fronteiras,
  força/competição (sombra: crueldade **ou coragem**), afinidade com a noite profunda/meia-noite.
  Predisposição não é moralidade: orcs com cultura própria, famílias, ritos — não monstros genéricos.
- **Família visual** (catálogo): cantaria reaproveitada, estacadas de fronteira, couro tratado e bronze tribal.
  Sotaque #4A7AA6 (azul-noite). Proposta: pele verde-acinzentada variando por clã, pinturas de guerra em
  azul-noite e branco de cal, bronze tribal fosco, couro, madeira de estacada, fogueira como luz quente
  contrastando com o luar frio — o contraste fogueira × lua é a assinatura orc.
- **Corpo**: constituição forte, presas inferiores curtas, orelhas levemente pontudas (herança élfica sutil),
  tranças com contas de bronze, cicatrizes e pinturas de clã. Sem lobos, sem lua como "transformação",
  sem pelo de fera — a meia-noite é **vigor e rito**, não licantropia.
- **Cenário**: estacadas, acampamentos de clã, trilhas de fronteira, pedras de rito, lua cheia e noite profunda.
- **Estado atual**: arte **temporária (teste)** nos 18 capangas e 2 heróis; feitiços mistos
  (temporária, "revisar original" e 2 com arte emprestada de outras raças). É aqui que a produção nova entra:
  a tabela abaixo é o brief de cada ilustração definitiva.

### Heróis orcs

| Herói | Status da arte | Ilustração |
|---|---|---|
| Korgath, Arauto da Noite (básico) | Temporária (teste) | Chefe orc de manto de couro e trompa de chifre erguida no alto da estacada, soprando para acelerar a noite; céu girando do crepúsculo ao azul profundo atrás dele, clã respondendo embaixo. |
| Zara, Sentinela do Eclipse (heroica) | Temporária (teste) | Sentinela orc de arco longo e capa de couro escuro sobre uma rocha, silhueta recortada contra um eclipse; um aliado ao lado dela em posição de investida, rastro de luar no chão. |

### Capangas orcs (18)

| ID | Carta | Arte | Ilustração |
| w1 | Batedor Jovem do Clã | Temporária (teste) | Jovem batedor orc de pele verde-acinzentada e presas curtas, couro leve e lança curta, agachado numa trilha de fronteira ao entardecer, olhando para a câmera. |
| w2 | Vigia da Estacada | Temporária (teste) | Vigia orc de lança longa e escudo de madeira sobre uma estacada, tocha apagada ao lado, céu de noite profunda com lua crescente. |
| w3 | Aprendiz do Ocaso | Temporária (teste) | Aprendiz orc adolescente com pinturas de clã ainda frescas, segurando um machado maior que ele; metade da cena em sombra, metade em luar. |
| w4 | Assaltante do Luar | Temporária (teste) | Assaltante orc em corrida baixa entre pedras, duas adagas de bronze tribal, capa de couro voando, rastro de poeira sob luar. |
| w5 | Campeão do Rito | Temporária (teste) | Campeão orc imponente recebendo, ajoelhado, o machado de um companheiro caído em rito de herança; fogueira do clã e estandartes ao redor. |
| w6 | Bruto do Clã | Temporária (teste) | Bruto orc enorme de clava de pedra girando e levantando uma onda de poeira e destroços que atinge vários inimigos pequenos. |
| w7 | Matriarca do Clã | Temporária (teste) | Matriarca orc idosa de tranças com contas de bronze, erguendo um cajado-estandarte; atrás dela, guerreiros do clã em posição de ataque dobrado (duas sombras por guerreiro). |
| w8 | Chefe da Meia-Noite | Temporária (teste) | Chefe orc colossal sob lua cheia, músculos e pinturas de guerra brilhando, clã inteiro atrás dele parecendo maior sob a luz da meia-noite. |
| w9 | Falso Desertor | Temporária (teste) | Orc disfarçado com manto e insígnias de desertor sentado à fogueira inimiga, sorrindo; na sombra dele, a silhueta verdadeira com machado escondido. |
| w10 | Anciã do Clã | Temporária (teste) | Anciã orc de olhos leitosos e cajado de osso apontando para um inimigo que cai sem ferimento visível; corujas e luar ao fundo. |
| w11 | Convocadora do Clã | Temporária (teste) | Convocadora orc tocando um tambor de guerra de couro sobre a estacada; guerreiros do clã surgindo da névoa atrás dela em fila. |
| w12 | Arauto do Ocaso | Temporária (teste) | Arauto orc soprando uma trompa de chifre no alto de uma pedra, o céu atrás dele girando do entardecer para a noite em faixas de cor. |
| w13 | Escaramuçador Orc | Temporária (teste) | Escaramuçador orc magro de lança e escudo pequeno lutando ombro a ombro com um companheiro maior, formação de clã. |
| w14 | Rastreador das Trilhas | Temporária (teste) | Rastreador orc agachado lendo pegadas luminosas numa trilha, arco curto nas costas, quebrando com a mão o escudo caído de um inimigo. |
| w15 | Chamador de Guerra | Temporária (teste) | Chamador de guerra orc de peito aberto gritando para o céu noturno, veias e pinturas acesas, clã inteiro erguendo armas atrás dele. |
| w16 | Arqueira Orc da Lua | Temporária (teste) | Arqueira orc sobre uma rocha sob lua cheia, arco longo de chifre totalmente tensionado, flecha com ponta de bronze tribal brilhando. |
| w17 | Protetor do Clã | Temporária (teste) | Protetor orc jovem de escudo largo de madeira e bronze plantado diante de companheiros menores, postura de muralha viva. |
| w18 | Veterano Ancestral | Temporária (teste) | Veterano orc ancião de cicatrizes e barba trançada contando histórias ao redor da fogueira, jovens do clã ouvindo; mapas e pergaminhos de saque ao lado. |

### Feitiços orcs (9)

| ID | Carta | Arte | Ilustração |
| ws1 | Impulso do Clã | Temporária (teste) | Tambor de guerra sendo golpeado e um pulso de poeira e luz de fogueira expandindo pelo acampamento do clã ao amanhecer. |
| ws2 | Fúria da Noite Profunda | Revisar original | Onda de fúria noturna: silhuetas de guerreiros orcs avançando como uma maré sob lua cheia, poeira e faíscas de bronze. |
| ws3 | Sinal dos Tambores | Revisar original | Tambores de sinal no alto da estacada e guerreiros orcs passando entre os defensores inimigos em direção ao estandarte do herói. |
| ws4 | Marcha sob a Lua | Revisar original | Coluna de guerreiros orcs marchando sob a lua, o céu mudando de cor em faixas acima deles como um relógio girando. |
| ws5 | Canto de Guerra | Arte emprestada | Círculo de guerreiros orcs cantando ao redor da fogueira com armas erguidas, aura quente de bronze e fumaça subindo em espiral. |
| ws6 | Névoa da Fronteira | Revisar original | Névoa densa de fronteira engolindo uma fileira de defensores inimigos com armas abaixadas, estacada orc ao fundo. |
| ws7 | Rastro da Noite | Temporária (teste) | Trilha de pegadas e cheiro desenhado como fio de fumaça dourada guiando um rastreador orc pela floresta noturna. |
| ws8 | Golpe Brutal | Arte emprestada | Golpe brutal em close: machado orc de bronze partindo um escudo inimigo ao meio, lascas voando, lua ao fundo. |
| ws9 | Lua Rubra | Revisar original | Lua rubra enorme sobre o campo de batalha, um único guerreiro inimigo atingido por um feixe de luz vermelha vindo dela. |

## Consistência e produção

1. **Eterianos**: conferir as 29 artes aprovadas contra esta direção (principalmente: nada de morcego/presa/sangue
   como tema; marcas de éter e luar presentes). Substituir brasão/relicário antigos e o cenário provisório.
2. **Orcs**: produzir as 29 artes definitivas a partir dos briefs acima, na mesma técnica/paleta das artes
   aprovadas de Humanos/Elfos/Anões; prioridade para os 2 feitiços com arte emprestada (Canto de Guerra,
   Golpe Brutal) e os 4 "revisar original".
3. **Teste de leitura**: cada arte precisa ser reconhecível em tamanho de mão e a raça identificável só pela
   paleta/material, sem ler o nome — mesmo critério das três raças aprovadas.
4. **Decisões para Ricardo**: (a) sotaque eteriano carmesim × violeta lunar; (b) intensidade das pinturas de
   clã orc; (c) orelhas pontudas sutis nos orcs (herança élfica) sim/não.
