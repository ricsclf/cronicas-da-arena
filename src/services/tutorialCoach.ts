// Tutorial roteirizado (Ricardo, 2026-12-18; revisto 2026-12-22):
// mensagens por fase, carta certa marcada na mão (highlightCardId) e
// elemento circulado só na mensagem que fala dele (highlightTarget):
// passar turno no elfo, horário no eteriano e habilidade do herói em
// todos os tutoriais. Humanos começam com 3 de elixir e jogam o capanga
// com grito de guerra na 2ª rodada; orcs trazem a meia-noite com o poder
// do herói e atacam com o buff, sem feitiço pulando a janela.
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
  highlightTarget?: "elixir" | "clock" | "endTurn" | "heroPower";
  /** Segunda mensagem da mesma etapa: só aparece ao apertar Avançar. */
  followUp?: TutorialCoachStep;
}

export function tutorialCoachStep(input: TutorialCoachInput): TutorialCoachStep {
  if (input.attackPhase && !input.aiThinking && input.boardEmpty)
    return { message: "Sem capangas em campo. Aperte Passar turno. Você vence zerando a Vida do herói inimigo.", highlightTarget: "endTurn" };
  const turn = input.turnCount ?? 1;
  const mine = input.playerBoard ?? (input.boardEmpty ? 0 : 1);
  const foes = input.enemyBoard ?? 0;
  const hand = input.handIds ?? [];
  const has = (id: string) => hand.includes(id);
  const boardIds = input.playerBoardIds ?? [];
  if (input.aiThinking) return { message: "Turno do adversário: observe a jogada dele." };

  switch (input.phase) {
    case 2: { // Humanos: 3 de elixir → capanga; 2ª rodada → grito de guerra
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: "Agora ataque com seus capangas: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Agora você joga com os Humanos. A especialidade deles é o grito de guerra: um efeito que acontece na hora que o capanga entra em campo. Você começa com 3 de elixir: jogue a carta marcada, ela custa 1.", highlightCardId: "h1" };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Fase de ataques, circulado, para o adversário jogar.", highlightTarget: "endTurn" };
      if (pt === 2 && has("h5") && !boardIds.includes("h5"))
        return { message: "Segunda rodada: agora jogue o Capitão da Guarda marcado, ele custa 4 de elixir. O grito de guerra dele acontece na hora que ele entra e dá +2 de DEF aos outros aliados — de dia, a passiva humana soma +3, então são +5 de DEF no total.", highlightCardId: "h5" };
      if (pt === 2 && boardIds.includes("h5"))
        return {
          message: "Viu o grito do Capitão? Seus outros capangas ganharam DEF na hora.",
          followUp: { message: "Aperte Fase de ataques, circulado, para entrar na fase de ataques com a DEF extra do grito.", highlightTarget: "endTurn" },
        };
      if (pt === 2)
        return { message: "Aperte Fase de ataques, circulado, para entrar na fase de ataques.", highlightTarget: "endTurn" };
      if (!input.heroPowerUsed && (input.elixir ?? 0) >= 3 && mine >= 1 && !has("h5"))
        return { message: "Habilidade do herói, circulada: Aldric tem Eco de Guerra, custa 3 de elixir e reativa os gritos de guerra dos aliados em campo. Aperte o botão circulado e ative o poder!", highlightTarget: "heroPower" };
      if (foes >= 2 && has("h6") && (input.elixir ?? 99) >= 6)
        return { message: "O adversário jogou capangas fracos. Use o grito de dano em área da carta marcada para enfraquecer todos de uma vez.", highlightCardId: "h6" };
      return { message: "Parabéns! Grito de guerra é a arma dos Humanos — use na hora certa. Termine a partida!" };
    }
    case 3: { // Eterianos: relógio primeiro, circulado ao falar dele
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Olhe o relógio da partida, circulado agora: cada turno representa 3 horas do dia — o horário avança 3 horas por turno, alternando dia e noite. Agora você joga com os Eterianos, que vivem pelo relógio. Jogue a carta marcada, ela custa 1 de elixir.", highlightCardId: "v1", highlightTarget: "clock" };
      if (pt <= 1)
        return { message: "Aperte Fase de ataques e veja o relógio circulado avançar 3 horas.", highlightTarget: "clock" };
      if (pt === 2 && has("v3"))
        return { message: "De dia, os Eterianos sofrem: o herói perde 5 de Vida por rodada. À noite, recupera 2 por rodada. Olhe o horário no relógio circulado e aperte Fase de ataques: no próximo você terá 3 de elixir para a carta de cura.", highlightTarget: "clock" };
      if (pt === 3 && has("v3") && !boardIds.includes("v3"))
        return { message: "Agora jogue a carta marcada para se curar.", highlightCardId: "v3" };
      if (!input.heroPowerUsed && mine >= 2)
        return { message: "Habilidade do herói, circulada: Noctis tem Sacrifício Sanguinário, custa 0 de elixir: sacrifique um aliado e cause o custo dele em dano ao herói inimigo — e o aliado morto ainda cura seu herói pelo custo dele. Aperte o botão circulado e escolha o aliado!", highlightTarget: "heroPower" };
      if (pt === 2)
        return { message: "Quando um capanga aliado morre, o herói Eteriano recupera Vida pelo custo dele — sacrifício também é estratégia! Aperte Fase de ataques." };
      if (input.hour >= 6 && input.hour < 18)
        return { message: "Está de dia, olhe o horário no relógio circulado: seu herói perde 5 de Vida por rodada. Segure até a noite, quando os Eterianos recuperam 2 por rodada e ficam perigosos.", highlightCardId: has("vs2") ? "vs2" : undefined, highlightTarget: "clock" };
      return { message: "Está de noite, olhe o horário no relógio circulado: é agora que os Eterianos ficam perigosos e recuperam Vida. Use a carta marcada ou encerre para atacar.", highlightCardId: has("vs2") ? "vs2" : undefined, highlightTarget: "clock" };
    }
    case 4: { // Orcs: 18h capanga barato → 21h poder traz a meia-noite → buff
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return {
          message:
            input.hour >= 0 && input.hour < 6
              ? "Meia-noite! Todos os Orcs ganham +3 de ATK, DEF e Vida — dura das 00h às 06h, dois turnos. Ataque com tudo enquanto o buff dura!"
              : "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo.",
          highlightTarget: input.hour >= 0 && input.hour < 6 ? "clock" : undefined,
        };
      if (pt <= 1 && mine === 0)
        return {
          message:
            "Por último, os Orcs. Eles são fracos de dia, mas à meia-noite viram monstros. São 18h: jogue a carta marcada, ela custa 1 de elixir, e segure o jogo até a meia-noite.",
          highlightCardId: "w1",
        };
      if (pt <= 1)
        return { message: "Aperte Fase de ataques, circulado. Às 21h você vai trazer a meia-noite.", highlightTarget: "endTurn" };
      if (!input.heroPowerUsed && input.hour === 21 && mine >= 1 && (input.elixir ?? 0) >= 1)
        return { message: "Habilidade do herói, circulada: Fenris tem Apressar a Lua, custa 1 de elixir e avança o relógio em +3h — das 21h direto para a meia-noite, quando os Orcs ganham +3 de ATK, DEF e Vida. Aperte o botão circulado e ative o poder!", highlightTarget: "heroPower" };
      if (input.hour >= 0 && input.hour < 6 && has("w1") && (input.elixir ?? 0) >= 1 && pt === 2)
        return {
          message:
            "Meia-noite! Seu Orc em campo ganhou +3 de ATK, DEF e Vida — dura das 00h às 06h. Jogue a carta marcada, ela custa 1 de elixir e já entra fortalecida, depois encerre para atacar com tudo!",
          highlightCardId: "w1",
        };
      if (input.hour >= 0 && input.hour < 6)
        return {
          message:
            "Ainda é meia-noite, olhe o horário no relógio circulado: o buff dura das 00h às 06h. Jogue a carta marcada ou aperte Fase de ataques para atacar com os Orcs fortalecidos.",
          highlightCardId: has("w2") && (input.elixir ?? 0) >= 2 ? "w2" : has("w13") && (input.elixir ?? 0) >= 2 ? "w13" : undefined,
          highlightTarget: "clock",
        };
      return { message: "Parabéns! Você completou o tutorial. Agora é com você, comandante!" };
    }
    case 5: { // Anões: estrutura em campo + habilidade do herói
      const pt = input.playerTurns ?? turn;
      if (input.attackPhase)
        return { message: input.hasStructure ? `Viu? A ${input.structureName ?? "estrutura"} ativou antes dos ataques e gastou 1 cristal de durabilidade (${input.structureDurability ?? "?"}/${input.structureMaxDurability ?? "?"}). Agora ataque: selecione quem ataca e depois o alvo.` : "Fase de ataques: selecione quem ataca e depois o alvo. Vença zerando a Vida do herói inimigo." };
      if (pt <= 1 && mine === 0)
        return { message: "Por último, os Anões. A especialidade deles é a estrutura: uma construção que fica no campo junto dos capangas e ativa ao encerrar o turno, antes dos ataques. Primeiro jogue a carta marcada, ela custa 1 de elixir.", highlightCardId: "d1" };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Fase de ataques, circulado, para o adversário jogar.", highlightTarget: "endTurn" };
      if (pt === 2 && has("d4") && !boardIds.includes("d4"))
        return { message: "Agora jogue o Guerreiro do Clã marcado, ele custa 2 de elixir. No próximo turno você terá 3 de elixir para o poder do herói invocar a estrutura.", highlightCardId: "d4" };
      if (pt === 2)
        return { message: "Aperte Fase de ataques, circulado. No próximo turno, o poder do herói anão vai erguer a estrutura.", highlightTarget: "endTurn" };
      if (!input.hasStructure && !input.heroPowerUsed && (input.elixir ?? 0) >= 3)
        return { message: "Habilidade do herói, circulada: Thorgar tem Torre Rúnica, custa 3 de elixir e invoca a estrutura dele, com 3 de durabilidade. Aperte o botão circulado e ative o poder!", highlightTarget: "heroPower" };
      if (input.hasStructure && pt <= 3)
        return { message: `A ${input.structureName ?? "estrutura"} entrou no campo junto dos capangas: os cristais cheios são a durabilidade restante e os vazios, a já gasta. Aperte Fase de ataques — ela ativa antes dos ataques e gasta 1 cristal.` };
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
            "Olá! Nesse tutorial vou te ensinar o básico do jogo: jogar as cartas, como elas interagem e a contagem de elixir. Aqui é onde fica seu elixir, circulado agora: você pode jogar as cartas de acordo com o elixir que tem, e ele aumenta a cada turno. No Alvorecer, às 06h e 09h, cada carta élfica custa 1 a menos. Jogue o Batedor marcado, que agora custa 0.",
          highlightCardId: "e1",
          highlightTarget: "elixir",
        };
      if (pt <= 1)
        return { message: "Muito bem! Agora aperte Fase de ataques, circulado, para o adversário jogar.", highlightTarget: "endTurn" };
      if (pt === 2 && has("es1") && has("e15"))
        return {
          message:
            "Oh não! O adversário jogou um capanga poderoso! Use o feitiço marcado: ele devolve +1 de elixir e compra 1 carta.",
          highlightCardId: "es1",
        };
      if (pt === 2 && has("e15"))
        return {
          message: "Muito bem! Agora jogue o capanga marcado e aperte Fase de ataques.",
          highlightCardId: "e15",
        };
      if (pt === 2)
        return { message: "Aperte Fase de ataques, circulado, para entrar na fase de ataques.", highlightTarget: "endTurn" };
      if (pt === 3 && foes >= 3 && has("es3"))
        return {
          message:
            "Viu? Seu capanga fraco morreu, pois o ATK dele não conseguiu reduzir a DEF inimiga e a Vida a zero: a DEF serve como um escudo extra antes de tirar a Vida, então o capanga forte inimigo contra-atacou e reduziu a Vida dele a 0.",
          followUp: {
            message: "Uau, o adversário jogou vários capangas fracos! Use o feitiço marcado para matar todos eles de uma vez.",
            highlightCardId: "es3",
          },
        };
      if (!input.heroPowerUsed && (input.elixir ?? 0) >= 3 && pt >= 3 && !has("es3"))
        return { message: "Habilidade da heroína, circulada: Sylvaris tem Visão da Floresta, custa 3 de elixir e você compra 2 cartas. Aperte o botão circulado e ative o poder!", highlightTarget: "heroPower" };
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
