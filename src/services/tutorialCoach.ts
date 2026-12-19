// Tutorial roteirizado (Ricardo, 2026-12-18): mensagens aprovadas por fase,
// carta certa marcada na mão (highlightCardId). Balanceamento novo incluído:
// grito humano +3 de dia/sem bônus à noite; eterianos -6 de dia/+2 à noite;
// buff de meia-noite dos orcs dura das 00h às 06h, dois turnos.
export interface TutorialCoachInput {
  phase?: 1 | 2 | 3 | 4 | 5;
  aiThinking: boolean;
  attackPhase: boolean;
  boardEmpty: boolean;
  hour: number;
  turnCount?: number;
  playerTurns?: number;
  playerBoard?: number;
  enemyBoard?: number;
  handIds?: string[];
  playerBoardIds?: string[];
  elixir?: number;
  heroPowerUsed?: boolean;
  hasStructure?: boolean;
  structureName?: string;
  structureDurability?: number;
  structureMaxDurability?: number;
}
export interface TutorialCoachStep {
  message: string;
  highlightCardId?: string;
  /** Circula um elemento da tela só nesta mensagem; na próxima, apaga. */
  highlightTarget?: "elixir" | "clock";
  /** Segunda mensagem da mesma etapa: só aparece ao apertar Avançar. */
  followUp?: TutorialCoachStep;
}

export function tutorialCoachStep(input: TutorialCoachInput): TutorialCoachStep {
  const turn = input.turnCount ?? 1;
  const mine = input.playerBoard ?? (input.boardEmpty ? 0 : 1);
  const foes = input.enemyBoard ?? 0;
  const hand = input.handIds ?? [];
  const has = (id: string) => hand.includes(id);
  if (input.aiThinking) return { message: "Turno do adversário: observe a jogada dele." };

  switch (input.phase) {
    case 2: { // Humanos: custo 1 → Soldado Veterano → Capitão da Guarda (grito)
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: "Agora ataque com seus capangas: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Agora você joga com os Humanos. A especialidade deles é o grito de guerra: um efeito que acontece na hora que o capanga entra em campo. Primeiro jogue a carta marcada, ela custa 1 de elixir.", highlightCardId: "h1" };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Encerrar turno para o adversário jogar." };
      if (pt === 2 && has("h2"))
        return { message: "Agora jogue o Soldado Veterano marcado, ele custa 2 de elixir. Deixe ele em campo: no próximo turno o grito do Capitão vai fortalecer quem já estiver aqui.", highlightCardId: "h2" };
      if (pt === 2)
        return { message: "Aperte Encerrar turno. O Capitão da Guarda custa 4 de elixir: no turno 4 você joga ele." };
      if (pt === 3 && has("h5"))
        return { message: "Aperte Encerrar turno. No próximo turno você terá 4 de elixir para o Capitão da Guarda." };
      if (pt === 4 && has("h5"))
        return { message: "Agora jogue o Capitão da Guarda marcado: o grito dele acontece na hora que ele entra e dá +2 de DEF aos outros aliados — de dia, a passiva humana soma +3, então são +5 de DEF no total.", highlightCardId: "h5" };
      if (pt === 4 && (input.playerBoardIds ?? []).includes("h5"))
        return {
          message: "Viu o grito do Capitão? Seus outros capangas ganharam DEF na hora.",
          followUp: { message: "Aperte Encerrar turno para entrar na fase de ataques com a DEF extra do grito." },
        };
      if (pt === 4)
        return { message: "Aperte Encerrar turno para entrar na fase de ataques." };
      if (!input.heroPowerUsed && (input.elixir ?? 0) >= 3)
        return { message: "Habilidade do herói: Aldric tem Eco de Guerra, custa 3 de elixir e reativa os gritos de guerra dos aliados em campo. Clique no seu herói e ative o poder!" };
      if (foes >= 2 && has("h6") && (input.elixir ?? 99) >= 6)
        return { message: "O adversário jogou capangas fracos. Use o grito de dano em área da carta marcada para enfraquecer todos de uma vez.", highlightCardId: "h6" };
      return { message: "Parabéns! Grito de guerra é a arma dos Humanos — use na hora certa. Termine a partida!" };
    }
    case 3: { // Eterianos: relógio primeiro
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Olhe o relógio da partida, circulado agora: cada turno representa 3 horas do dia — o horário avança 3 horas por turno, alternando dia e noite. Agora você joga com os Eterianos, que vivem pelo relógio. Jogue a carta marcada e passe o turno.", highlightCardId: "v1", highlightTarget: "clock" };
      if (pt <= 1)
        return { message: "Aperte Encerrar turno e veja o relógio avançar 3 horas." };
      if (pt === 2 && has("v3"))
        return { message: "De dia, os Eterianos sofrem: o herói perde 6 de Vida por rodada. À noite, recupera 2 por rodada. Aperte Encerrar turno: no próximo você terá 3 de elixir para a carta de cura." };
      if (pt === 3 && has("v3"))
        return { message: "Agora jogue a carta marcada para se curar.", highlightCardId: "v3" };
      if (pt === 2)
        return { message: "Quando um capanga aliado morre, o herói Eteriano recupera Vida pelo custo dele — sacrifício também é estratégia! Aperte Encerrar turno." };
      if (!input.heroPowerUsed && mine >= 2)
        return { message: "Habilidade do herói: Noctis tem Ruptura de Essência, custa 0: sacrifique um aliado e cause o custo dele em dano ao herói inimigo. Clique no seu herói e ative o poder!" };
      if (input.hour >= 6 && input.hour < 18)
        return { message: "Está de dia: seu herói perde 6 de Vida por rodada. Segure até a noite, quando os Eterianos recuperam 2 por rodada e ficam perigosos.", highlightCardId: has("vs2") ? "vs2" : undefined };
      return { message: "Está de noite... é agora que os Eterianos ficam perigosos e recuperam Vida. Use a carta marcada ou encerre para atacar.", highlightCardId: has("vs2") ? "vs2" : undefined };
    }
    case 4: // Orcs: meia-noite 00h-06h
      if (input.attackPhase)
        return {
          message:
            input.hour === 0
              ? "Meia-noite! Todos os Orcs ganham +3 de ATK, DEF e Vida — dura das 00h às 06h, dois turnos. Ataque com tudo enquanto o buff dura!"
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
            "Meia-noite! Todos os Orcs ganham +3 de ATK, DEF e Vida — dura das 00h às 06h. Jogue a carta marcada e ataque com tudo!",
          highlightCardId: has("w2") ? "w2" : has("w3") ? "w3" : undefined,
        };
      if (!input.heroPowerUsed && input.hour === 21 && mine >= 1 && (input.elixir ?? 0) >= 1)
        return { message: "Habilidade do herói: Korgath tem Apressar a Noite, custa 1 de elixir e avança o relógio em +3h. Clique no seu herói e ative para trazer a meia-noite!" };
      if (has("ws4"))
        return {
          message: "Cuidado: às 3h o buff acaba e eles voltam ao normal. Use o feitiço marcado para adiantar o relógio e trazer a meia-noite mais cedo.",
          highlightCardId: "ws4",
        };
      return { message: "Parabéns! Você completou o tutorial. Agora é com você, comandante!" };
    case 5: { // Anões: estrutura em campo + habilidade do herói
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: input.hasStructure ? `Viu? A ${input.structureName ?? "estrutura"} ativou antes dos ataques e gastou 1 cristal de durabilidade (${input.structureDurability ?? "?"}/${input.structureMaxDurability ?? "?"}). Agora ataque: selecione quem ataca e depois o alvo.` : "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Por último, os Anões. A especialidade deles é a estrutura: uma construção que fica no campo junto dos capangas e ativa ao encerrar o turno, antes dos ataques. Primeiro jogue a carta marcada, ela custa 1 de elixir.", highlightCardId: "d1" };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Encerrar turno para o adversário jogar." };
      if (pt === 2 && has("d4"))
        return { message: "Agora jogue o Guerreiro do Clã marcado, ele custa 2 de elixir. No próximo turno você terá 3 de elixir para o poder do herói invocar a estrutura.", highlightCardId: "d4" };
      if (pt === 2)
        return { message: "Aperte Encerrar turno. No próximo turno, o poder do herói anão vai erguer a estrutura." };
      if (!input.hasStructure && !input.heroPowerUsed && (input.elixir ?? 0) >= 3)
        return { message: "Habilidade do herói: o poder do herói anão custa 3 de elixir e invoca a estrutura dele, com 3 de durabilidade. Clique no seu herói e ative o poder!" };
      if (input.hasStructure && pt <= 3)
        return { message: `A ${input.structureName ?? "estrutura"} entrou no campo junto dos capangas: os cristais cheios são a durabilidade restante e os vazios, a já gasta. Aperte Encerrar turno — ela ativa antes dos ataques e gasta 1 cristal.` };
      if (has("ds1"))
        return { message: "Use o Reparo Rápido marcado: ele dá +1 de elixir e compra 1 carta.", highlightCardId: "ds1" };
      if (has("d6") && (input.elixir ?? 0) >= 5)
        return { message: "Jogue o Ferreiro de Runas marcado: o grito dele aumenta em +2 o efeito da próxima ativação da sua estrutura.", highlightCardId: "d6" };
      return { message: "Parabéns! Estrutura em campo, cristais de durabilidade e poder do herói — você dominou os Anões. Termine a partida!" };
    }
    default: { // Fase 1 Elfos: roteiro do Ricardo (2026-12-19), carta marcada em cada passo
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return {
          message:
            pt <= 2
              ? "Fase de ataques: capanga jogado nesta rodada ainda não pode atacar, mas o do turno anterior já pode — ele está com a borda dourada. Selecione o Batedor e depois o capanga poderoso inimigo."
              : "Fase de ataques: capanga com borda dourada pode atacar. Selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo.",
        };
      if (pt <= 1 && mine === 0)
        return {
          message:
            "Olá! Nesse tutorial vou te ensinar o básico do jogo: jogar as cartas, como elas interagem e a contagem de elixir. Aqui é onde fica seu elixir, circulado agora: você pode jogar as cartas de acordo com o elixir que tem, e ele aumenta a cada turno. Jogue a carta marcada, pois ela custa 1 de elixir.",
          highlightCardId: "e1",
          highlightTarget: "elixir",
        };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Encerrar turno para o adversário jogar." };
      if (pt === 2 && has("es1") && has("e4"))
        return {
          message:
            "Oh não! O adversário jogou um capanga poderoso! Use o feitiço marcado para ganhar +1 de elixir e conseguir jogar um capanga ainda mais poderoso.",
          highlightCardId: "es1",
        };
      if (pt === 2 && has("e4"))
        return {
          message: "Muito bem! Agora jogue o capanga marcado e aperte Encerrar turno.",
          highlightCardId: "e4",
        };
      if (pt === 2)
        return { message: "Aperte Encerrar turno para entrar na fase de ataques." };
      if (pt === 3 && foes >= 3 && has("es3"))
        return {
          message:
            "Viu? Seu capanga fraco morreu, pois o ATK dele não conseguiu reduzir a DEF inimiga e a Vida a zero: a DEF serve como um escudo extra antes de tirar a Vida, então o capanga forte inimigo contra-atacou e reduziu a Vida dele a 0.",
          followUp: {
            message: "Uau, o adversário jogou vários capangas fracos! Use o feitiço marcado para matar todos eles de uma vez.",
            highlightCardId: "es3",
          },
        };
      if (!input.heroPowerUsed && (input.elixir ?? 0) >= 3)
        return { message: "Habilidade do herói: Sylvaris tem Visão da Floresta, custa 3 de elixir e você compra 2 cartas. Clique na sua heroína e ative o poder!" };
      return {
        message:
          "Parabéns! Agora você já está pronto para terminar essa partida sozinho. Vença zerando a Vida do herói inimigo!",
      };
    }
  }
}

export function tutorialCoachMessage(input: TutorialCoachInput): string {
  return tutorialCoachStep(input).message;
}
