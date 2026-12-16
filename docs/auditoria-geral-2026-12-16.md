# Auditoria geral de bugs — 2026-12-16

Pedido de Ricardo: analisar o jogo todo e resolver os bugs, mantendo design, menu e cartas.

## Combate 5 de vida × 2 de vida (relatado)
Não era bug do motor: o defensor sobrevive quando a DEF-escudo absorve o golpe e
revida com o ATK inteiro dele. Exemplo: atacante ATK 2 · DEF 3 · Vida 5 contra
defensor ATK 9 · DEF 2 · Vida 2 — a DEF absorve os 2, a Vida do defensor nem é
tocada, o revide de 9 passa 6 pela DEF do atacante e ele morre. Correção de
clareza: badge de dano mostra o total e a parte absorvida pela DEF; morte e
efeitos de arena agora aparecem na tela; animações de invocação/dano em sequência.

## Corrigidos
- Convocadora: invocado no início do turno não ataca no mesmo turno (sem Investida grátis).
- Campo não passa de 4: infiltrado com grito vetado e Almas da Mumificação respeitam o limite.
- Glutão da Cripta herda ATK, DEF e Vida (decisão de Ricardo). Cavaleiro do Caos invoca Servo do Véu 3/1/1.
- Textos exibidos de 10 feitiços eterianos/orcs alinhados ao efeito real (planilha/motor);
  details stale (w3, v17, w15, d11, Forja Ancestral +2/−1) e passiva eteriana corrigidos.
- Tutorial: mensagens curtas guiadas na batalha, banner sem cobrir clicáveis,
  fases travadas em sequência (elfos → humanos → eterianos → orcs).
- Animações: badges animados em sequência (turno da IA visível passo a passo),
  morte visível, fx de arena renderizando, entrada de unidade animada.
- Gacha: giros grátis parciais abatem o pacote de 10 (5 grátis + 50 de ouro).
- Reset diário/semanal/temporada aplicado ao navegar (checkResets era código morto).
- Deck/Gacha abrem na raça selecionada; edição de deck não é descartada por emit de progressão.
- Contas: autosync após login, sair sincroniza e limpa o local, "sincronizado" não mente,
  inicialização do Firebase sem corrida.
- Herói bloqueado não entra em partida (fallback para o herói original da raça).
- PvP autoritativo: trava de intent em voo (clique duplo não joga duas cartas).
- Turno da IA com try/catch: exceção não trava a partida em "ai-thinking".

## Verificado sem bug
Fase de ataques manual, DEF-escudo, Provocação/defensores, elixir/horário,
passivas de raça, 65 gritos e 45 feitiços disparando, IA jogando/atacando
(300 partidas simuladas), clique na mão com confirmação, deck 8+4/1 cópia,
chances do gacha, hero choice IA×PvP unificado.

## Pendente de decisão (não alterado)
Cura eteriana à noite (motor cura sempre; texto antigo dizia que não — texto
ajustado ao motor), elfo com +1 elixir já na abertura, ataque automático de
capanga ATK 0, Matriarca/Alfa só ao entrar à meia-noite, PvP autoritativo não
deployado (economia do servidor desconectada) e PvP legado restrito a testes.
