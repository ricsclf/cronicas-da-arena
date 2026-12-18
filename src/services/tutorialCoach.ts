// Lições do tutorial por fase (Ricardo, 2026-12-18): mensagens curtas.
// 1 Elfos: elixir, ATK/DEF/VIDA, como vencer. 2 Humanos: grito de guerra.
// 3 Eterianos: horário da partida. 4 Orcs: buffs de meia-noite.
export function tutorialCoachMessage(input: {
  phase?: 1 | 2 | 3 | 4;
  aiThinking: boolean;
  attackPhase: boolean;
  boardEmpty: boolean;
  hour: number;
}): string {
  if (input.aiThinking) return "Turno do inimigo: observe.";
  if (input.attackPhase) {
    return input.phase === 1
      ? "Clique no capanga pronto e no alvo. Vença zerando a Vida do herói inimigo."
      : "Clique num capanga pronto, depois no alvo. Ou passe o turno.";
  }
  switch (input.phase) {
    case 2:
      return input.boardEmpty
        ? "Humanos: ao entrar em campo, o capanga solta o grito de guerra. Invoque um."
        : "O grito acontece na hora que ele entra. Jogue mais ou encerre para atacar.";
    case 3:
      return input.boardEmpty
        ? "O relógio avança 3h por rodada: dia e noite mudam os efeitos. Invoque um capanga."
        : "De dia os eterianos sofrem; à noite ficam fortes. Jogue ou encerre para atacar.";
    case 4:
      return input.boardEmpty
        ? "Orcs despertam à meia-noite: buff das 0h às 6h. Invoque um capanga."
        : "Perto da meia-noite seus orcs ganham o buff. Jogue ou encerre para atacar.";
    default:
      return input.boardEmpty
        ? "Elixir paga as cartas e aumenta a cada turno. Clique numa carta e confirme."
        : "ATK é o dano; DEF absorve antes da Vida. Encerre o turno para atacar.";
  }
}
