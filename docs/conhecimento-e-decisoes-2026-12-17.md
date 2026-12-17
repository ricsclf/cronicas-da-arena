# Jogo de cartas — conhecimento faltante no repositório

> Levantamento de 2026-12-17 contra a `main` em `a877b5d` (PR #34) de
> `ricsclf/cronicas-da-arena`. Este documento contém **só o que não está**
> em `docs/` nessa revisão — o que já existe lá (DEF-escudo, fase de ataques
> manual, fadiga, ordem do tutorial, meta de valor por custo, valores
> sincronizados da planilha em 2026-12-16, artes v3 etc.) não é repetido.
> Fontes: decisões registradas de Ricardo até 2026-12-17 e a planilha
> "card game" (oficial nos valores/efeitos das cartas).
>
> Legenda: **[Decisão Ricardo]** · **[Decisão conjunta]** · **[Proposta]** ·
> **[Ideia guardada]** · **[Pendente]** (aguardando decisão/confirmação).

## 1. Precificação de efeitos (2026-12-16) — regras da aba `atributos`

`docs/balanceamento-planilha-2026-12-16.md` registra só o resultado da
sincronização carta a carta; o sistema de precificação em si não está no repo.

- **[Decisão Ricardo]** Fórmula geral: custo/valor =
  coeficiente × efeito × (4 ÷ multiplicador da raça na categoria), com
  **teto** no arredondamento. Feitiço não tem métrica de valor, só custo.
  Grito/custo de capanga se ajustam pela fórmula (substitui a regra anterior
  de mexer só nos atributos).
- **[Decisão Ricardo]** Pesos de atributo: ATK 1, DEF 0,5, VIDA 1.
  Ricardo lê/fala os números na ordem **ATK/DEF/VIDA** — conferir a ordem
  na planilha/código antes de citar valores.
- **[Decisão Ricardo]** Modelo: raças desbalanceadas nas partes, balanceadas
  no final; atributo precificado pela escassez na raça
  (preço = peso-base × (10 − meta da raça), somando depois grito/passiva;
  nivelamento humano de referência 5/5/5). Perfis-alvo médios ATK/DEF/VIDA
  (todos somando 15): Humanos 6/5/4, Elfos 7/3/5, Orcs 7/4/4,
  Eterianos 4/4/7.
- **[Decisão Ricardo]** Dano — coeficientes: feitiço em área 1,5; feitiço
  single 0,75; grito em área 1,3; grito single 0,9. Multiplicadores
  área/single por raça: Humanos 5/5, Elfos 6/3 (elfo fraco contra corpo
  grande é desenho), Orcs 5/4, Eterianos 7/5, Anões 4/3.
- **[Decisão Ricardo]** Suporte entra no multiplicador de suporte da raça
  (Humanos 5, Elfos 6, Orcs 6, Eterianos 3, Anões 8), exceto buff em
  estrutura anã, que usa só o preço-base.
- **[Decisão Ricardo]** Preços-base: +1 ATK permanente em área 0,5 /
  temporário em área 0,35 / permanente single 0,2 / temporário single 0,14;
  +DEF custa metade do ATK equivalente; +Vida em aliados 0,35 em área /
  0,2 single; compra 2 por carta (ver §5: regra alterada em 2026-12-17);
  gerar/drenar elixir 1,5 por ponto; debuff = buff; tirar contra-ataque
  3 single / 7 área; Investida 2 / 6 área; ataque duplo 3 / 7 área;
  imunidade 3; relógio 0,66 por 3h; estrutura +1 de durabilidade 1,
  ativar de novo 1, dobrar o próximo efeito 1, restaurar toda a
  durabilidade 1; invocação pelo valor do invocado; sacrifício 0;
  roubar capanga 8; devolver para a mão 2; ignorar capangas inimigos 4.
- **[Decisão Ricardo]** Cura: teto(cura ÷ 3). Remoção em grito vale 12
  (corpos de remoção pequenos são consequência disso).
- **[Decisão Ricardo]** Passivas precificadas: Investida 0,66 × ATK (valor
  de passiva, não custo); ataque duplo 1 × ATK; Provocação
  0,5 × Vida + 0,25 × DEF; escudo-que-bloqueia-o-próximo-dano 3;
  transformação por sacrifício 4; Chefe da meia-noite +8; Ferreiro de
  Runas +4. Passivas de raça ficam como estão.
- **[Decisão Ricardo]** Gatilho de aliado morto é balanceado supondo
  **2 aliados mortos**; +ATK por aliado morto e Reflexo do Véu valem
  0,5 × Vida + 0,25 × DEF.
- **[Decisão Ricardo]** Invocador: soma atributos próprios + da invocada e
  ajusta o custo para valor total 18–20.
- **[Decisão Ricardo]** Condicionais (dia/meia-noite/estrutura) que estouram
  a meta ficam **sem cobrança** adicional.
- **[Decisão Ricardo]** Campo máximo de 4 capangas é intencional (não é
  limitação a corrigir) e a imunidade precificada é **só a feitiço**.
- **[Decisão Ricardo]** Exceções deliberadas, mantidas como estão sem
  precificar: Decreto Real, Julgamento da Arena, Silêncio Arcano,
  Eclipse do Véu, Oferenda da Convergência e Demolição Controlada.
  (Da Oferenda, além de destruir todos os capangas dos dois lados — já
  registrado no repo —, o custo total dos aliados destruídos vira dano ao
  herói inimigo.)
- **[Decisão Ricardo]** Falso Desertor 1/8/1, custo 3, grito mantido, total
  23 acima da meta 20 — exceção consciente dele, não erro de conta.
- **[Pendente]** Recorrência da Convocadora (ver §6), cantrips de custo 0
  como exceção e custo 1 sem ajuste fino seguem sem fechar.
- **[Pendente]** Pendência da equipe: sincronizar o `index.html` legado pelo
  navegador e reativar `sync:legacy` + paridade estrita, se quiserem manter
  essa arquitetura.

## 2. Economia, gacha, contas, passe e login (desenho aprovado)

O repo só menciona a economia de passagem (`docs/ARCHITECTURE.md` cita os
valores **implementados**, que divergem do desenho em pontos abaixo;
`docs/auditoria-geral-2026-12-16.md` cita giros grátis parciais e contas).
O desenho aprovado por Ricardo não está documentado.

### Gacha e coleção

- **[Decisão Ricardo]** Plano: monetizar via gacha e moedas próprias
  (missões, conquistas ou dinheiro real), começando pelas contas. O gacha
  atual é de **teste**.
- **[Decisão Ricardo]** Chances aprovadas comum/incomum/rara/épica/lendária:
  **50/30/12/5/3%** (ele achou 40/30/15/10/5% altas demais antes dos
  fragmentos). **[Pendente]** O online usa 50/35/10/4/1% — divergência
  aguardando confirmação se é intencional; não reverter sem resposta.
- **[Proposta]** (classificação de Muse, aplicada) Raridade = quão
  diferente o grito de guerra/passiva é do padrão da raça, **não** o custo.
  Distribuição 8/8/6/3/2 por raça; lendárias: Cronista, Colosso, Avatar,
  Titã, Espelho, Dominadora, Pele de Cordeiro e Convocadora.
- **[Decisão Ricardo]** Começa só com as 12 básicas élficas; cada fase do
  tutorial desbloqueia as básicas da próxima raça + 10 giros no banner dela.
  **[Proposta]** Fase 4 dar +100 de ouro foi suposição de Muse.
  Banner por raça com 27 cartas; pacote 10x garante épica ou melhor.
  Giro custa 10 de ouro, 10x custa 100. Repetida vira Fragmentos da raça
  (1/2/3/5/10 por raridade); resgate de épica 50 fragmentos, lendária 100.
- **[Decisão Ricardo]** Missões diárias 6 × 20 pts, baús 25/50/75/100 pts =
  15/25/25/35 de ouro (100/dia); semanais somam 500/semana. A coleção trava
  Montador/seleção; visitante salva local, conta sincroniza
  `users/<uid>/progresso`.
- **[Decisão Ricardo]** Segundo herói de cada raça (Helena, Kaelith,
  Drácula, Luna, Brunhilda) é item lendário do banner + resgate por 100
  fragmentos da raça, começando bloqueado inclusive para o pacote veterano;
  herói básico sempre desbloqueado. Classificação do segundo herói é
  "heroica", não lendária.
- **[Ideia guardada]** "Pacote veterano (teste)" na aba Conta: resgate único
  que desbloqueia as 4 raças + básicas e +10.000 de ouro sem tutorial —
  só para Ricardo e o amigo, únicos jogadores que já sabem jogar; jogador
  novo segue pelo tutorial.
- **[Pendente]** Monetização real (preços, Pix) **não decidida**. Saldo e
  sorteio só no navegador são editáveis; Pix automático exigiria Cloud
  Functions/plano Blaze.

### Contas

- **[Decisão Ricardo]** Barra de conta no menu ("Modo visitante" ou nome),
  aba "Conta" (criar com nome/e-mail/senha, entrar com e-mail/senha ou
  Google, sair), sessão persistente, perfil em `users/<uid>` com moedas 0 e
  coleção/missões/conquistas zerados; visitante joga tudo sem conta; senha
  nunca vai para o banco.
- **[Pendente]** Criar conta, persistir sessão e sair ainda sem prova em
  navegador real (teste inconclusivo: a captura bloqueava os scripts do
  Firebase). Login Google pode reclamar de domínio não autorizado no cartão
  do protótipo; no site online (web.app) funciona.

### Passe de Batalha e login diário

- **[Decisão Ricardo]** Aba única "Passe de Batalha" (Missões removida) com
  trilha, diárias, semanais e conquistas. XP **tudo-ou-nada**: 5 diárias,
  todas no dia = 200 XP (não cada uma); 5 semanais, todas = 500 XP/semana;
  conquistas da temporada (~10/passe) = 500 XP **cada**. Passe de 7 semanas
  (folga se perder conquista). **[Pendente]** O online credita XP por missão
  (diárias 4 × 50, semanais 5 × 100) — divergência aguardando confirmação.
- **[Decisão Ricardo]** Níveis 1–50: 100 XP/nível (1–10), 200 (11–20),
  300 (21–30), 400 (31–40), 500 (41–50) = 15.000 XP. Recompensas: comuns
  50 moedas; níveis terminados em 5 = 200; múltiplos de 10 = épica à
  escolha; lv 50 = lendária à escolha. Após o 50: nível extra = 1.000 XP,
  50 moedas. **[Pendente]** Confirmar se o lv 10 é 50 moedas ou a épica.
- **[Decisão Ricardo]** Temporada de 7 semanas conta do primeiro acesso de
  cada jogador, não de data global. Conta de referência: 1.900 XP/semana +
  5.000 de conquistas; máximo em 7 semanas 18.300 (precisa 15.000), folga
  de 3.300; metade das conquistas ainda completa, nenhuma = 13.300 e não
  fecha.
- **[Decisão Ricardo]** Login diário: 50 moedas/dia; dias 10/20 dão 10 giros
  em vez de moedas; dia 30, herói à escolha. **[Pendente]** Ciclo de 30 dias
  é presumido, confirmar. Login de novato (7 dias): 100/dia, 7º dia 200
  (total 800).

## 3. Anões e estruturas (desenho da raça)

O repo menciona estruturas só de passagem (motor/arquitetura); o desenho da
raça não está documentado.

- **[Decisão Ricardo]** Anões (2026-12-12): engenharia,
  construção/manutenção de estruturas; efeitos recorrentes, controle de
  campo, valor a longo prazo. Passiva Engenharia Ancestral: gerar estrutura
  exclusiva em campo — essa é a vantagem da raça; dano em área é da Torre
  Rúnica do Thorgar (primeiro herói), não da raça. Atributos-alvo da raça
  4/7/4; composição igual às outras (2 heróis, 18 capangas, 9 feitiços,
  deck 8+4). **[Pendente]** Segundo herói anão ainda não desenhado além da
  Brunhilda/Forja já no jogo.
- **[Decisão Ricardo]** Estruturas vêm do poder de herói; cada herói anão tem
  a sua e a escolha define a estrutura da partida. Regras: só 1 ativa; não
  ocupa espaço de capanga; sem ATK/DEF/VIDA, só durabilidade; não pode ser
  atacada nem protege o herói; ativa no início do turno do dono consumindo
  1 de durabilidade; some ao zerar; nova substitui a anterior; durabilidade
  restaurável por capangas/feitiços até o valor original. Efeito de qualquer
  estrutura (Torre/Forja/Balista) resolve **antes dos ataques** — quem
  morrer sai antes da fase de ataques.
- **[Decisão Ricardo]** Thorgar, Engenheiro Real — Torre Rúnica: 3 de elixir,
  durabilidade 3, 1 de dano a todos os capangas inimigos no início do turno
  (nerf de 2026-12-12: era custo 4, 2 de dano). No mesmo nerf, anões com 3+
  de DEF perderam 1 de DEF.

## 4. Divergências online × desenho aguardando confirmação

- **[Pendente]** Não reverter nenhuma sem resposta de Ricardo sobre se são
  intencionais: gacha 50/35/10/4/1% (§2); XP do passe por missão (§2);
  estruturas anãs disparam no início da fase de ataques **inclusive ao
  entrar** (desenho: início do turno do dono, antes dos ataques — §3);
  Forja da Brunhilda concede +2 de Escudo, não cura 2; 7 anões de custo 2+
  com DEF 2→3; poderes de Helena (2 de elixir), Kaelith (gasta todo o
  elixir, mínimo 3, dano = gasto) e Luna (Emboscada Lunar sem escudo).
- **[Pendente]** Só 4 gritos humanos escalam com a passiva humana: Capitão
  da Guarda, Campeão Justiceiro, Guardião da Muralha e Capitão de Assalto.
  Ferreiro de Guerra, Arqueiro de Elite, Clériga da Aurora e Cavaleiro do
  Julgamento não recebem o bônus — Ricardo ainda não decidiu se é
  intencional.
- **[Pendente]** Montador de Deck: pool de 18 capangas e 9 feitiços por raça
  (deck 8+4 e máximo 1 cópia/carta já constam da auditoria). Herói escolhido
  na aba IA não se propagava para a aba PvP — decidir se unifica o herói por
  raça entre IA e PvP (a auditoria de 2026-12-16 registra "hero choice
  IA×PvP unificado" como verificado sem bug; confirmar se encerra a questão).

## 5. Decisões de 2026-12-17 — branch sem PR, aguardando publicação

- **[Decisão Ricardo]** Branch `animacoes-compra-meianoite-2026-12-17`,
  commit `2981823` sobre a `main` `a877b5d` (PR #34), **sem PR aberto**
  (o cartão de aprovação expirou) e **não está no online** — registrar como
  decisão aguardando publicação, sem mergear por conta própria. Provado na
  branch: 155 testes (3 de regressão novos), build ok, planilha sincronizada
  sem `#ERROR!`.
- **[Decisão Ricardo]** O jogador tem que ver as animações do adversário
  (IA ou PvP): IA anima em sequência e o turno só volta após a fila; PvP
  anima invocação/dano do adversário pelo diff do campo.
- **[Decisão Ricardo]** Histórico de jogadas fixo à esquerda, entre os
  heróis (abaixo do inimigo, acima do jogador), sem aviso para fechar
  bloqueando a fase de ataque; toasts vão para o histórico.
- **[Decisão Ricardo]** Compra de carta precificada **ignorando a primeira**
  — na prática toda carta de compra compra +1 pelo mesmo custo (ex.: custo 4
  comprava 2, agora compra 3; Mobilização 5, Tratado de Paz passa a comprar
  3, Veterano 4/5, cantrips 2). Substitui o "compra 2/carta" de §1 para a
  primeira carta.
- **[Decisão Ricardo]** Buff de meia-noite de orc é precificado **pela
  metade** em atributo (ganhar +2/+2/+2 conta +1/+1/+1, forçando menos
  atributo base ou custo maior) e **não é permanente**: expira às 06h, salvo
  grito da própria carta dizendo explicitamente que é permanente
  (Filho da Meia-Noite/Herdeiro do Rito ficam; o extra do Protetor expira e
  a base fica). Filho da Meia-Noite vai de 5/2/3 para **3/2/2** (grito vale
  6, total 19,5/20). Regra registrada na aba `atributos` da planilha.

## 6. Regras e design que faltam (nuances não documentadas)

- **[Decisão Ricardo]** Reconstrução do jogo do zero **cancelada** em
  2026-12-16 após a refatoração do PV: não recriar; só adicionar o que falta
  e corrigir bugs sobre a versão atual, mantendo design, menu e cartas.
- **[Decisão Ricardo]** Guardião Antimagia tem imunidade **total só a
  feitiços** — inclusive os do próprio dono e os de aliados do Titã da
  Floresta; só grito/poder que causa dano ou elimina na hora o afeta.
  **[Pendente]** Prova com dois aparelhos: sincronização do PvP ao vivo e
  Guardião contra grito/poder.
- **[Decisão Ricardo]** Provocação é passiva, não grito de guerra.
  Convocadora da Alcateia/Clã é passiva. **[Proposta]** Limitar a
  recorrência da Convocadora (limite/cooldown/exceção) foi proposto em
  2026-12-17 e não foi respondido — **[Pendente]**, não reoferecer sem fato
  novo.
- **[Decisão Ricardo]** Sem carta Moeda: o segundo jogador começa com
  2 de elixir.
- **[Decisão Ricardo]** Elfos: benefícios só de dia, nenhuma vantagem à
  noite (por isso Caçador do Alvorecer, Bênção da Lua e Senhor da
  Tempestade Verde usam dia).
- **[Decisão Ricardo]** Janela da meia-noite dos orcs é **00h–06h para todos
  os efeitos noturnos da raça**, incluindo o buff +3/+3/+3: vale às 00h e às
  03h sem acumular. Matriarca (ataque duplo) e Alfa/Chefe (atributos
  dobrados) **já em campo** ativam ao abrir a janela, valem a janela toda
  sem dobrar às 03h e expiram às 06h (PR #32) — a auditoria de 2026-12-16
  ainda lista isso como "pendente de decisão", desatualizado. Cura eteriana
  à noite e abertura élfica com +1 de elixir ficam como estão, por decisão
  dele.
- **[Decisão Ricardo]** Descrições de carta: **uma frase direta e decente,
  com os números do efeito** (padrão: "Sacrifique um orc aliado para herdar
  seu ATK e DEF; à meia-noite, herde o dobro."). Aplicado no PR #34 junto
  com a correção da IA: carta/poder que falha é pulado, exceção não aborta
  o turno da IA, e campo vazio com capanga pagável sempre joga (vale para
  todos os modos de dificuldade).
- **[Decisão Ricardo]** Tema escuro "Crônicas da Arena" é requisito absoluto
  do visual (o repo registra as cores em `docs/DESIGN-SYSTEM.md`, mas não a
  regra): build que reverter o tema deve ser reparada antes da entrega, não
  reportada como pronta. Ricardo dispensou conferir o tema após cada edição
  em 2026-12-12 — só inspecionar se ele relatar problema de layout ou a
  build parecer suspeita.
- **[Decisão Ricardo]** Artes: capangas da mesma raça bem diferenciados
  entre si; eterianos com aura azul **moderada** e reconhecível (exagero e
  ausência já foram rejeitados), orcs sem aura azul. (O manifesto v3 no repo
  cobre os capangas eterianos/orcs; a calibração vale como regra geral.)
  Pedido visual é só visual e no escopo exato fechado, com prévia lado a
  lado antes de publicar arte em lote.
