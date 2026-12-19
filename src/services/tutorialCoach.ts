// Tutorial roteirizado (Ricardo, 2026-12-18): mensagens aprovadas por fase,
// carta certa marcada na mão (highlightCardId). Balanceamento novo incluído:
// grito humano +3 de dia/sem bônus à noite; eterianos -6 de dia/+2 à noite;
// buff de meia-noite dos orcs dura das 00h às 03h, um turno.
export interface TutorialCoachInput {
  phase?: 1 | 2 | 3 | 4;
  aiThinking: boolean;
  attackPhase: boolean;
  boardEmpty: boolean;
  hour: number;
  turnCount?: number;
  playerBoard?: number;
  enemyBoard?: number;
  handIds?: string[];
}
export interface TutorialCoachStep {
  message: string;
  highlightCardId?: string;
}

export function tutorialCoachStep(input: TutorialCoachInput): TutorialCoachStep {
  const turn = input.turnCount ?? 1;
  const mine = input.playerBoard ?? (input.boardEmpty ? 0 : 1);
  const foes = input.enemyBoard ?? 0;
  const hand = input.handIds ?? [];
  const has = (id: string) => hand.includes(id);
  if (input.aiThinking) return { message: "Turno do adversário: observe a jogada dele." };

  switch (input.phase) {
    case 2: // Humanos: grito de guerra
      if (input.attackPhase)
        return { message: "Agora ataque com seus capangas e termine o serviço. Vença zerando a Vida do herói inimigo." };
      if (turn <= 1 && mine === 0)
        return {
          message:
            "Agora você joga com os Humanos. A especialidade deles é o grito de guerra: um efeito que acontece na hora que o capanga entra em campo. Jogue a carta marcada.",
          highlightCardId: has("h5") ? "h5" : has("h3") ? "h3" : "h1",
        };
      if (turn <= 2)
        return {
          message:
            "Viu? O efeito aconteceu assim que ele entrou, sem precisar atacar. De dia, o grito dos Humanos ganha +3; à noite, nenhum bônus. Jogue mais ou encerre o turno.",
          highlightCardId: has("h6") ? "h6" : undefined,
        };
      if (foes >= 2 && has("h6"))
        return {
          message: "O adversário jogou capangas fracos. Use o grito de dano em área da carta marcada para enfraquecer todos de uma vez.",
          highlightCardId: "h6",
        };
      return { message: "Grito de guerra é a arma dos Humanos — use na hora certa. Termine a partida!" };
    case 3: // Eterianos: relógio
      if (input.attackPhase)
        return { message: "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (turn <= 1 && mine === 0)
        return {
          message:
            "Agora você joga com os Eterianos. Eles vivem pelo relógio: cada rodada o horário avança 3 horas, alternando dia e noite. Jogue a carta marcada e passe o turno.",
          highlightCardId: has("v1") ? "v1" : undefined,
        };
      if (input.hour >= 6 && input.hour < 18)
        return {
          message:
            "De dia, os Eterianos sofrem: o herói perde 6 de Vida por rodada. À noite, recupera 2 por rodada. Quando um capanga aliado morre, o herói também recupera Vida — sacrifício é estratégia!",
          highlightCardId: has("vs2") ? "vs2" : undefined,
        };
      return {
        message: "Está de noite... é agora que os Eterianos ficam perigosos e recuperam Vida. Use a carta marcada ou encerre para atacar.",
        highlightCardId: has("vs2") ? "vs2" : has("v3") ? "v3" : undefined,
      };
    case 4: // Orcs: meia-noite 00h-03h
      if (input.attackPhase)
        return {
          message:
            input.hour === 0
              ? "Meia-noite! Todos os Orcs ganham +3 de ATK, DEF e Vida — dura das 00h às 03h, um turno só. Ataque com tudo enquanto o buff dura!"
              : "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo.",
        };
      if (input.hour === 21 && mine === 0)
        return {
          message:
            "Por último, os Orcs. Eles são fracos de dia, mas à meia-noite viram monstros. Jogue seus capangas e segure o jogo até o relógio chegar às 0h.",
          highlightCardId: has("w1") ? "w1" : has("w2") ? "w2" : undefined,
        };
      if (input.hour === 0)
        return {
          message:
            "Meia-noite! Todos os Orcs ganham +3 de ATK, DEF e Vida — dura das 00h às 03h. Jogue a carta marcada e ataque com tudo!",
          highlightCardId: has("w3") ? "w3" : has("w6") ? "w6" : undefined,
        };
      if (has("ws4"))
        return {
          message: "Cuidado: às 3h o buff acaba e eles voltam ao normal. Use o feitiço marcado para adiantar o relógio e trazer a meia-noite mais cedo.",
          highlightCardId: "ws4",
        };
      return { message: "Parabéns! Você completou o tutorial. Agora é com você, comandante!" };
    default: // Fase 1 Elfos: básico
      if (input.attackPhase)
        return {
          message:
            turn <= 2
              ? "Fase de ataques: capanga jogado neste turno ainda não ataca, mas o do turno anterior já pode. Selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo."
              : "Selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo.",
        };
      if (turn <= 1 && mine === 0)
        return {
          message:
            "Olá! Nesse tutorial você aprende o básico: jogar cartas, como elas interagem e a contagem de elixir. Aqui fica seu elixir: você joga cartas até o valor que tem, e ele aumenta a cada turno. Jogue a carta marcada — ela custa 1.",
          highlightCardId: "e1",
        };
      if (turn <= 1)
        return { message: "Muito bem! Agora aperte Encerrar turno e deixe o adversário jogar." };
      if (turn === 2 && foes > 0 && has("es1"))
        return {
          message:
            "Oh não, ele jogou um capanga poderoso! Use o feitiço marcado para ganhar +1 de elixir e jogar um capanga ainda mais forte.",
          highlightCardId: "es1",
        };
      if (turn === 2)
        return {
          message: "Jogue seu capanga mais forte e aperte Encerrar turno para atacar.",
          highlightCardId: has("e2") ? "e2" : undefined,
        };
      if (turn === 3 && mine === 0)
        return {
          message:
            "Viu? Seu capanga fraco morreu: o ATK dele não zerou a DEF e a Vida do inimigo. A DEF é um escudo antes da Vida — como o inimigo sobreviveu, ele contra-atacou e zerou a Vida do seu. Passe o turno.",
        };
      if (foes >= 2 && has("es3"))
        return {
          message: "Uau, ele jogou vários capangas fracos! Use o feitiço de dano em área marcado para matar todos de uma vez.",
          highlightCardId: "es3",
        };
      return { message: "Parabéns! Você já sabe o básico — termine a partida sozinho!" };
  }
}

export function tutorialCoachMessage(input: TutorialCoachInput): string {
  return tutorialCoachStep(input).message;
}
