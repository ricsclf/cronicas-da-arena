import {
  applyHeroChoice,
  applyMulligan,
  canAfford,
  createGame,
  drainEvents,
  endTurn,
  executePendingTarget,
  hasReadyAttacker,
  heroOf,
  lunaAmbushEligible,
  performAttack,
  resolveAttackPhase,
  playCard,
  runAiTurn,
  startAttackPhase,
  startTurn,
  targetActionEligible,
  useHeroPower,
  type GameEvent,
  type GameResult,
  type GameState,
  type Rng,
  type TurnPhase,
} from "@engine/index";
import { HERO_IDS_BY_FACTION, ORIGINAL_HERO_BY_FACTION } from "@factions/index";
import type { CardDef, FactionId } from "@factions/types";
import type { StructureKind } from "@engine/types";
import { editorialService } from "@editorial/service";
import type { ArenaVfxBurstKind } from "@animations/arenaVfx";
import type { MergedMatchView } from "@multiplayer/authoritativeClient";
import {
  adoptPvpSnapshot,
  buildPvpSnapshot,
  flipPvpEvent,
  otherPvpRole,
  type PvpRole,
  type PvpWireAction,
  type PvpWirePlayerStep,
  type PvpWireState,
  type PvpWireStep,
} from "@multiplayer/pvp";
import type { MatchIntent } from "@server/types";
import type { AmbiencePeriod, AudioService } from "@services/audio";
import { audioService } from "@services/audio";
import type { ActiveMatchInfo } from "@services/navigation";
import { progressionService, type ProgressionService } from "@services/progression";
import { toastService } from "@services/toast";

export type BattlePhase = "idle" | "heroSelect" | "mulligan" | "player" | "ai-thinking" | "remote-waiting" | "over";

export interface UnitAnimationItem {
  id: number;
  uid: number;
  kind: "attack" | "counter" | "battlecry" | "ability";
  side: "ally" | "enemy";
}

/** Animação da estrutura anã (Ricardo, 2026-12-19): invocação e ativação
    têm figura própria por tipo — Torre Rúnica (Thorgar) ≠ Forja
    Ancestral (Brunhilda) ≠ Balista. owner = lado dono da estrutura. */
export interface StructureFxItem {
  id: number;
  kind: StructureKind;
  owner: "ally" | "enemy";
  phase: "summon" | "activate";
}

/** Ponto de origem/alvo de um efeito de ataque (UID de capanga ou avatar de herói). */
export type AttackFxAnchor =
  | { kind: "minion"; uid: number }
  | { kind: "hero"; side: "ally" | "enemy" };

/** Estilo visual do golpe: cada povo/poder tem forma e cor próprias. */
export type AttackFxVariant =
  | "holy"
  | "nature"
  | "blood"
  | "impact"
  | "rune"
  | "lightning"
  | "beam"
  | "lunar"
  | "sonic";

/** Raio/efeito de ataque ligando origem→alvo (#61). */
export interface AttackFxItem {
  id: number;
  kind: "attack" | "counter" | "power";
  variant: AttackFxVariant;
  source: AttackFxAnchor;
  target: AttackFxAnchor;
}

/** Ataque físico de capanga: cor/forma pela facção que atacou. */
const RACE_ATTACK_VARIANT: Record<FactionId, AttackFxVariant> = {
  human: "holy",
  elf: "nature",
  vampire: "blood",
  werewolf: "impact",
  dwarf: "rune",
};

/** Poder de herói: estilo próprio por tipo de poder (não só pela facção). */
const POWER_VARIANT: Record<string, AttackFxVariant> = {
  echo: "sonic",
  elfBlast: "beam",
  draculaDrain: "lightning",
  lunaAmbush: "lunar",
  sacrifice: "blood",
};

export interface FloatingFxItem {
  id: number;
  target: "minion" | "player-hero" | "enemy-hero" | "arena";
  uid?: number;
  text: string;
  tone: "damage" | "heal" | "buff" | "sun" | "info";
}

export interface BattleMatchStats {
  minionsPlayed: number;
  spellsPlayed: number;
  powersUsed: number;
  heroDamageDealt: number;
}

export interface BattleSnapshot {
  revision: number;
  matchInfo: ActiveMatchInfo | null;
  state: GameState | null;
  phase: BattlePhase;
  /** Mulligan já confirmado localmente, aguardando o oponente. */
  mulliganWaiting: boolean;
  /** Herói já confirmado localmente, aguardando a revelação simultânea. */
  heroWaiting: boolean;
  /** Heróis desbloqueados da raça do jogador para a seleção da abertura. */
  heroOptions: string[];
  /** Herói padrão seguro se o timer da seleção acabar. */
  defaultHeroId: string | null;
  /** Prazo (epoch ms) da seleção; null antes da animação de entrada acabar. */
  heroDeadline: number | null;
  /** Fase do turno do jogador: principal ou ataques. */
  turnPhase: TurnPhase;
  paused: boolean;
  pvpRole: PvpRole | null;
  selectedAttackerUid: number | null;
  heroPowerTargeting: boolean;
  combatLog: string[];
  floatingFx: FloatingFxItem[];
  unitAnimations: UnitAnimationItem[];
  structureFx: StructureFxItem[];
  attackFx: AttackFxItem[];
  burstNonce: number;
  burstKind: ArenaVfxBurstKind;
  /** Carta jogada pelo oponente, mostrada ~1s antes do efeito (Ricardo, 2026-12-19). */
  opponentReveal: { card: CardDef; key: number } | null;
  /** Reproduzindo animações uma por uma: entrada travada até terminar. */
  animating: boolean;
  result: GameResult | null;
  rewardsSummary: string[];
  stats: BattleMatchStats;
}

export interface StartBattleOptions {
  rng?: Rng;
  aiDelayMs?: number;
  pvpRole?: PvpRole;
  opponentRace?: FactionId;
  opponentHeroId?: string;
  opponentDeckIds?: string[];
  matchId?: number;
  initialVersion?: number;
  initialWireState?: PvpWireState | null;
  onPublishPvpState?: (wire: PvpWireState) => void;
  authoritativeView?: MergedMatchView | null;
  onSendIntent?: (intent: MatchIntent) => Promise<{ ok: boolean; error?: string }>;
}

export function hourToAmbiencePeriod(hour: number): AmbiencePeriod {
  if (hour === 6) return "dawn";
  if (hour === 9 || hour === 12 || hour === 15) return "day";
  if (hour === 18) return "dusk";
  if (hour === 21) return "night";
  return "midnight";
}

export function hourToArenaImage(hour: number): string {
  const padded = String(((hour % 24) + 24) % 24).padStart(2, "0");
  return `/assets/arena/cycle-${padded}h.webp`;
}

export interface BattleControllerDeps {
  audio?: AudioService;
  progression?: ProgressionService;
  toast?: typeof toastService;
}

export function createBattleController(deps: BattleControllerDeps = {}) {
  const audio = deps.audio ?? audioService;
  const progression = deps.progression ?? progressionService;
  const toast = deps.toast ?? toastService;

  let revision = 0;
  let matchInfo: ActiveMatchInfo | null = null;
  let state: GameState | null = null;
  let phase: BattlePhase = "idle";
  let paused = false;
  let aiPendingWhilePaused = false;
  let aiDelayMs = 520;
  let rng: Rng = Math.random;

  let pvpRole: PvpRole | null = null;
  let pvpVersion = 0;
  let pvpMatchId = 1;
  let publishPvpCb: ((wire: PvpWireState) => void) | null = null;
  let sendIntentCb: ((intent: MatchIntent) => Promise<{ ok: boolean; error?: string }>) | null = null;
  let lastAuthAudioHour: number | null = null;
  // Passos da minha ação aguardando publicação no PvP: acumulam entre a
  // jogada que pede alvo e a escolha do alvo, e vão junto no snapshot
  // para o oponente reproduzir cada movimento (Ricardo, 2026-12-22).
  let pendingPvpSteps: Array<{ ev: GameEvent; snap: GameState }> = [];
  // Snapshots do oponente que chegaram enquanto eu ainda animava a
  // jogada anterior: entram na fila e reproduzem em ordem, sem pular.
  let remoteWireQueue: PvpWireState[] = [];
  let pendingMulliganIndices: number[] | null = null;
  let mulliganSubmitted = false;
  let pendingHeroChoice: string | null = null;
  let heroSubmitted = false;
  let heroDeadline: number | null = null;
  let heroTimer: ReturnType<typeof setTimeout> | null = null;
  let heroForceTimer: ReturnType<typeof setTimeout> | null = null;
  let onPlaybackIdle: (() => void) | null = null;
  let replayingRemote = false;
  let lastOpponentOpts: {
    race?: FactionId;
    heroId?: string;
    deckIds?: string[];
  } | null = null;

  let selectedAttackerUid: number | null = null;
  let heroPowerTargeting = false;
  let combatLog: string[] = [];
  let floatingFx: FloatingFxItem[] = [];
  let unitAnimations: UnitAnimationItem[] = [];
  let structureFx: StructureFxItem[] = [];
  let attackFx: AttackFxItem[] = [];
  let burstNonce = 0;
  let burstKind: ArenaVfxBurstKind = "clock";
  // Reprodução passo a passo (Ricardo, 2026-12-19): o estado exibido é o
  // snapshot de cada evento, um por um — nada de turno inteiro instantâneo
  // com o campo final vazio e a vida já caída sem ver o que aconteceu.
  let displayState: GameState | null = null;
  let opponentReveal: { card: CardDef; key: number } | null = null;
  let animating = false;
  let pendingGameOver: GameResult | null = null;
  let result: GameResult | null = null;
  let rewardsSummary: string[] = [];
  let recordedResult = false;
  let fxIdCounter = 1;
  let aiTimer: ReturnType<typeof setTimeout> | null = null;
  const fxTimers = new Set<ReturnType<typeof setTimeout>>();

  let stats: BattleMatchStats = {
    minionsPlayed: 0,
    spellsPlayed: 0,
    powersUsed: 0,
    heroDamageDealt: 0,
  };

  const listeners = new Set<() => void>();

  function buildSnapshot(): BattleSnapshot {
    return {
      revision,
      matchInfo,
      state: displayState ?? state,
      phase,
      mulliganWaiting:
        phase === "mulligan" && Boolean(mulliganSubmitted || state?.player.mulliganDone),
      heroWaiting:
        phase === "heroSelect" && Boolean(heroSubmitted || state?.player.heroChoiceDone),
      heroOptions: matchInfo && phase === "heroSelect" ? unlockedHeroOptions(matchInfo.faction) : [],
      defaultHeroId: matchInfo && phase === "heroSelect" ? defaultHeroId() : null,
      heroDeadline: phase === "heroSelect" ? heroDeadline : null,
      turnPhase: state?.turnPhase === "attacks" ? "attacks" : "main",
      paused,
      pvpRole,
      selectedAttackerUid,
      heroPowerTargeting,
      combatLog: [...combatLog],
      floatingFx: [...floatingFx],
      unitAnimations: [...unitAnimations],
      structureFx: [...structureFx],
      attackFx: [...attackFx],
      burstNonce,
      burstKind,
      opponentReveal,
      animating,
      result,
      rewardsSummary: [...rewardsSummary],
      stats: { ...stats },
    };
  }

  let cachedSnapshot: BattleSnapshot = buildSnapshot();

  function emit() {
    revision += 1;
    cachedSnapshot = buildSnapshot();
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  function clearTimers() {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    clearHeroTimers();
    fxTimers.forEach((t) => clearTimeout(t));
    fxTimers.clear();
  }

  function clearHeroTimers() {
    if (heroTimer) clearTimeout(heroTimer);
    if (heroForceTimer) clearTimeout(heroForceTimer);
    heroTimer = null;
    heroForceTimer = null;
    heroDeadline = null;
  }

  function unlockedHeroOptions(race: FactionId): string[] {
    const options = HERO_IDS_BY_FACTION[race].filter((id) => progression.isHeroUnlocked(id));
    return options.length ? options : [ORIGINAL_HERO_BY_FACTION[race]];
  }

  function defaultHeroId(): string | null {
    if (!matchInfo) return null;
    const options = unlockedHeroOptions(matchInfo.faction);
    return options.includes(matchInfo.heroId) ? matchInfo.heroId : options[0];
  }

  /**
   * Timer curto da seleção simultânea. Só arma depois que a animação de
   * entrada termina/pula (a tela chama beginHeroSelection), para a tela
   * de heróis nunca tapar a animação nem roubar tempo dela. Se acabar,
   * confirma o herói padrão seguro.
   */
  function armHeroTimer() {
    if (phase !== "heroSelect" || heroSubmitted || heroTimer) return;
    heroDeadline = Date.now() + 20_000;
    heroTimer = setTimeout(() => {
      heroTimer = null;
      heroDeadline = null;
      const fallback = defaultHeroId();
      if (fallback) confirmHeroChoice(fallback);
    }, 20_000);
  }

  /**
   * Guest que já escolheu mas o host demora/desconecta: depois da espera,
   * publica a própria escolha mesmo sem a do host. Quando o host voltar
   * e escolher, a transição compra as cartas uma única vez.
   */
  function armHeroForceTimer() {
    if (heroForceTimer) return;
    heroForceTimer = setTimeout(() => {
      heroForceTimer = null;
      if (!state || phase !== "heroSelect" || !pendingHeroChoice) return;
      const choice = pendingHeroChoice;
      pendingHeroChoice = null;
      if (applyHeroChoice(state, "player", choice, rng, unlockedHeroOptions(state.player.race))) {
        processEvents(drainEvents(state));
        publishPvpSnapshot(null, { kind: "heroSelect", detail: "guest" });
      }
      emit();
    }, 10_000);
  }

  function confirmHeroChoice(heroId: string): boolean {
    if (!state || state.over || phase !== "heroSelect" || animating) return false;
    if (state.openingPhase !== "heroSelect" || state.player.heroChoiceDone || heroSubmitted) {
      return false;
    }
    const options = unlockedHeroOptions(state.player.race);
    if (!options.includes(heroId)) return false;
    if (heroTimer) clearTimeout(heroTimer);
    heroTimer = null;
    heroDeadline = null;

    if (sendIntentCb) {
      heroSubmitted = true;
      emit();
      const sent = dispatchAuthoritativeIntent({ type: "chooseHero", heroId });
      if (!sent) {
        heroSubmitted = false;
        armHeroTimer();
        emit();
      }
      return sent;
    }

    if (state.pvp && pvpRole === "guest" && !state.ai.heroChoiceDone) {
      // Escolha simultânea, publicação sequencial (igual ao mulligan):
      // guarda e aplica quando o snapshot do host chegar.
      pendingHeroChoice = heroId;
      heroSubmitted = true;
      armHeroForceTimer();
      audio.playCue("click");
      emit();
      return true;
    }

    const ok = applyHeroChoice(state, "player", heroId, rng, options);
    if (!ok) return false;
    heroSubmitted = true;
    processEvents(drainEvents(state));
    audio.playCue("click");
    phase = state.openingPhase === "heroSelect" ? "heroSelect" : "mulligan";
    if (state.pvp && pvpRole) {
      publishPvpSnapshot(null, { kind: "heroSelect", detail: pvpRole });
    }
    if (phase !== "heroSelect") {
      heroSubmitted = false;
      clearHeroTimers();
    }
    emit();
    return true;
  }

  function triggerBurst(kind: ArenaVfxBurstKind) {
    burstNonce += 1;
    burstKind = kind;
  }

  let fxStagger = 0;
  let fxImmediate = false;
  function nextFxDelay(): number {
    if (fxImmediate) return 0;
    const delay = fxStagger;
    fxStagger = Math.min(fxStagger + 350, 4200);
    return delay;
  }
  function pushUnitAnim(item: Omit<UnitAnimationItem, "id">) {
    const id = fxIdCounter++;
    // Ataque/contra-ataque aparecem na hora; o resto entra na sequência.
    const delay = fxImmediate ? 0 : item.kind === "attack" || item.kind === "counter" ? 0 : nextFxDelay();
    const show = () => {
      unitAnimations = [...unitAnimations.slice(-11), { ...item, id }];
      emit();
    };
    if (delay > 0) {
      const h = setTimeout(() => { fxTimers.delete(h); show(); }, delay);
      fxTimers.add(h);
    } else show();
    const handle = setTimeout(() => {
      fxTimers.delete(handle);
      unitAnimations = unitAnimations.filter((a) => a.id !== id);
      emit();
    }, delay + 1350); // ataque levemente mais demorado (Ricardo, 2026-12-19)
    fxTimers.add(handle);
  }
  function pushFx(item: Omit<FloatingFxItem, "id">) {
    const id = fxIdCounter++;
    const delay = nextFxDelay();
    const show = () => {
      floatingFx = [...floatingFx.slice(-11), { ...item, id }];
      emit();
    };
    if (delay > 0) {
      const h = setTimeout(() => { fxTimers.delete(h); show(); }, delay);
      fxTimers.add(h);
    } else show();
    const handle = setTimeout(() => {
      fxTimers.delete(handle);
      floatingFx = floatingFx.filter((f) => f.id !== id);
      emit();
    }, delay + 1250);
    fxTimers.add(handle);
  }

  function pushStructureFx(item: Omit<StructureFxItem, "id">) {
    const id = fxIdCounter++;
    const delay = nextFxDelay();
    const show = () => {
      structureFx = [...structureFx.slice(-3), { ...item, id }];
      emit();
    };
    if (delay > 0) {
      const h = setTimeout(() => { fxTimers.delete(h); show(); }, delay);
      fxTimers.add(h);
    } else show();
    const handle = setTimeout(() => {
      fxTimers.delete(handle);
      structureFx = structureFx.filter((f) => f.id !== id);
      emit();
    }, delay + 1600);
    fxTimers.add(handle);
  }

  function minionOnDisplay(uid: number) {
    const st = displayState ?? state;
    if (!st) return null;
    return st.player.board.find((m) => m.uid === uid) ?? st.ai.board.find((m) => m.uid === uid) ?? null;
  }

  /** O raio vive ~1s e não bloqueia a fila: a animação de ataque atual segue igual. */
  function pushAttackFx(item: Omit<AttackFxItem, "id">) {
    const id = fxIdCounter++;
    attackFx = [...attackFx.slice(-7), { ...item, id }];
    const handle = setTimeout(() => {
      fxTimers.delete(handle);
      attackFx = attackFx.filter((fx) => fx.id !== id);
      emit();
    }, 1000);
    fxTimers.add(handle);
  }

  function appendLog(text: string) {
    combatLog = [...combatLog.slice(-59), text];
  }

  function finalizeGameOver(res: GameResult) {
    phase = "over";
    result = res;
    selectedAttackerUid = null;
    heroPowerTargeting = false;
    if (!recordedResult && matchInfo) {
      recordedResult = true;
      const rec = progression.recordMatchResult({
        mode: matchInfo.mode,
        race: matchInfo.faction,
        won: res === "win",
        difficulty: matchInfo.difficulty,
        tutorialPhase: matchInfo.tutorialPhase,
        pvpMatchKey:
          matchInfo.mode === "pvp" && matchInfo.roomCode
            ? `${matchInfo.roomCode}:${pvpMatchId}`
            : undefined,
        minionsPlayed: stats.minionsPlayed,
        spellsPlayed: stats.spellsPlayed,
        powersUsed: stats.powersUsed,
        heroDamageDealt: stats.heroDamageDealt,
      });
      rewardsSummary = rec.rewardsText;
      if (rec.rewardsText.length) {
        toast.show(rec.rewardsText[0], "success");
      }
    }
    audio.playCue(res === "win" ? "victory" : "defeat");
  }

  function processEvents(events: GameEvent[], opts: { instant?: boolean; deferGameOver?: boolean } = {}) {
    if (!state) return;
    fxStagger = 0;
    const prevImmediate = fxImmediate;
    if (opts.instant) fxImmediate = true;
    let playedAttackCue = false;
    let playedHealCue = false;
    let playedSpellCue = false;
    let playedPowerCue = false;

    for (const ev of events) {
      switch (ev.type) {
        case "log":
          appendLog(editorialService.translateCombatText(ev.text));
          break;
        case "toast":
          // Sem aviso pra fechar: vai pro histórico fixo à esquerda.
          appendLog(editorialService.translateCombatText(ev.text));
          break;
        case "attack": {
          // Atacante avança/recua; defensor vivo revida (contra-ataque).
          if (!playedAttackCue) audio.playCue("attack");
          triggerBurst("attack");
          playedAttackCue = true;
          pushUnitAnim({
            uid: ev.attackerUid,
            kind: ev.counter ? "counter" : "attack",
            side: ev.attackerSide === "player" ? "ally" : "enemy",
          });
          // Raio de ataque: liga quem atacou a quem recebeu (capanga ou herói).
          const attackerSide = ev.attackerSide === "player" ? "ally" : "enemy";
          const attackerRace = minionOnDisplay(ev.attackerUid)?.race ?? "human";
          pushAttackFx({
            kind: ev.counter ? "counter" : "attack",
            variant: RACE_ATTACK_VARIANT[attackerRace] ?? "holy",
            source: { kind: "minion", uid: ev.attackerUid },
            target:
              ev.targetUid !== null
                ? { kind: "minion", uid: ev.targetUid }
                : { kind: "hero", side: attackerSide === "ally" ? "enemy" : "ally" },
          });
          pushFx({
            target: "arena",
            text: ev.counter
              ? `↩ ${editorialService.translateCombatText(ev.attackerName)} contra-atacou!`
              : `⚔ ${editorialService.translateCombatText(ev.attackerName)} atacou ${editorialService.translateCombatText(ev.targetName)}!`,
            tone: "damage",
          });
          break;
        }
        case "spellCast":
          if (!playedSpellCue) { audio.playCue("spell"); playedSpellCue = true; }
          triggerBurst("spell");
          pushFx({
            target: "arena",
            text: `✨ ${editorialService.translateCombatText(ev.name)}`,
            tone: "info",
          });
          break;
        case "battlecry":
          if (!playedPowerCue) { audio.playCue("power"); playedPowerCue = true; }
          triggerBurst("battlecry");
          pushUnitAnim({
            uid: ev.uid,
            kind: "battlecry",
            side: (displayState ?? state).player.board.some((m) => m.uid === ev.uid) ? "ally" : "enemy",
          });
          pushFx({ target: "minion", uid: ev.uid, text: "📣 Grito de Guerra!", tone: "buff" });
          break;
        case "ability": {
          // O evento ability agora vem antes dos efeitos do poder (para o alvo
          // ainda estar em campo). Seus FX próprios não consomem o stagger da
          // fila dos eventos seguintes, preservando o ritmo anterior.
          const prevImmediateForAbility = fxImmediate;
          fxImmediate = true;
          try {
            const isClock = ev.name.includes("Apressar a Lua");
          if (!playedPowerCue) { audio.playCue(isClock ? "timeShift" : "power"); playedPowerCue = true; }
          triggerBurst(isClock ? "clock" : "power");
          if (ev.uid !== null) {
            pushUnitAnim({
              uid: ev.uid,
              kind: "ability",
              side: (displayState ?? state).player.board.some((m) => m.uid === ev.uid) ? "ally" : "enemy",
            });
            pushFx({
              target: "minion",
              uid: ev.uid,
              text: `✦ ${editorialService.translateCombatText(ev.name)}`,
              tone: "info",
            });
          } else {
            pushFx({
              target: "arena",
              text: `✦ ${editorialService.translateCombatText(ev.name)}`,
              tone: "info",
            });
            // Poder do herói inimigo também pulsa no herói dele, não só
            // o selo no meio da arena (Ricardo, 2026-12-20).
            if (ev.side === "enemy") {
              pushFx({
                target: "enemy-hero",
                text: `✦ ${editorialService.translateCombatText(ev.name)}`,
                tone: "info",
              });
            }
          }
          // Poder de herói: raio do avatar do herói até os alvos atingidos (#61).
          if (ev.targets?.length) {
            const sourceSide = ev.side === "player" ? "ally" : "enemy";
            const power = heroOf(ev.side === "player" ? (displayState ?? state).player : (displayState ?? state).ai).power;
            const variant = POWER_VARIANT[power] ?? "beam";
            for (const target of ev.targets) {
              pushAttackFx({
                kind: "power",
                variant,
                source: { kind: "hero", side: sourceSide },
                target:
                  target.kind === "minion"
                    ? { kind: "minion", uid: target.uid }
                    : { kind: "hero", side: target.side === "player" ? "ally" : "enemy" },
              });
            }
          }
          } finally {
            fxImmediate = prevImmediateForAbility;
          }
          break;
        }
        case "summon":
          audio.playCue("summon");
          triggerBurst("summon");
          pushUnitAnim({ uid: ev.uid, kind: "battlecry", side: (displayState ?? state).player.board.some((m) => m.uid === ev.uid) ? "ally" : "enemy" });
          pushFx({ target: "minion", uid: ev.uid, text: "Invocado!", tone: "buff" });
          break;
        case "dmgMinion":
          if (!playedAttackCue) {
            audio.playCue("attack");
            triggerBurst("attack");
            playedAttackCue = true;
          }
          pushFx({
            target: "minion",
            uid: ev.uid,
            // DEF e Vida caindo visíveis, separados (Ricardo, 2026-12-19).
            text: ev.blocked > 0 && ev.amount > 0 ? `DEF −${ev.blocked} · Vida −${ev.amount}` : ev.amount > 0 ? `Vida −${ev.amount}` : `DEF −${ev.blocked}`,
            tone: "damage",
          });
          break;
        case "dmgHero":
          if (!playedAttackCue) {
            audio.playCue("attack");
            triggerBurst("attack");
            playedAttackCue = true;
          }
          if (ev.side === "enemy" && ev.amount > 0 && !replayingRemote) {
            stats.heroDamageDealt += ev.amount;
          }
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `-${ev.amount}`,
            tone: "damage",
          });
          break;
        case "sunHero":
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `☀ -${ev.amount}`,
            tone: "sun",
          });
          break;
        case "healHero":
          if (!playedHealCue) {
            audio.playCue("elixir");
            playedHealCue = true;
          }
          pushFx({
            target: ev.side === "enemy" ? "enemy-hero" : "player-hero",
            text: `+${ev.amount}`,
            tone: "heal",
          });
          break;
        case "buffMinion":
          pushFx({ target: "minion", uid: ev.uid, text: `+${ev.amount}`, tone: "buff" });
          break;
        case "statBuff":
          pushFx({ target: "minion", uid: ev.uid, text: ev.text, tone: "buff" });
          break;
        case "structSummon":
          audio.playCue("power");
          triggerBurst("power");
          pushStructureFx({ kind: ev.kind, owner: ev.side === "player" ? "ally" : "enemy", phase: "summon" });
          pushFx({ target: "arena", text: `${ev.name}: ${ev.text}`, tone: "info" });
          break;
        case "structAct":
          audio.playCue("power");
          triggerBurst("power");
          // Só a ativação de verdade anima a estrutura (laser da Torre,
          // brasas da Forja); reparo/fundação/terremoto não disparam.
          if (ev.activation) {
            pushStructureFx({ kind: ev.kind, owner: ev.side === "player" ? "ally" : "enemy", phase: "activate" });
          }
          pushFx({ target: "arena", text: `${ev.name}: ${ev.text}`, tone: "info" });
          break;
        case "structGone":
          pushFx({ target: "arena", text: `${ev.name}: ${ev.text}`, tone: "damage" });
          break;
        case "clock":
          audio.playCue("timeShift");
          triggerBurst("clock");
          audio.setAmbience(hourToAmbiencePeriod(ev.hour), state.player.race);
          pushFx({
            target: "arena",
            text: `Dia ${ev.day} · ${String(ev.hour).padStart(2, "0")}h (${ev.source})`,
            tone: "info",
          });
          break;
        case "midnightWarning":
          appendLog(editorialService.translateCombatText("🌕 Meia-noite no próximo turno! Às 00h os Orcs ficam mais fortes."));
          break;
        case "gameOver":
          if (opts.deferGameOver) pendingGameOver = ev.result;
          else finalizeGameOver(ev.result);
          break;
        case "death":
          triggerBurst("attack");
          pushFx({ target: "arena", text: `💀 ${editorialService.translateCombatText(ev.name)} morreu`, tone: "damage" });
          break;
      }
    }

    if (state.over && phase !== "over") {
      const fallbackRes: GameResult =
        state.player.hp <= 0 && state.ai.hp <= 0
          ? "draw"
          : state.ai.hp <= 0
            ? "win"
            : "lose";
      if (opts.deferGameOver) pendingGameOver = fallbackRes;
      else finalizeGameOver(fallbackRes);
    }
    fxImmediate = prevImmediate;
  }

  interface PlaybackStep { ev: GameEvent; snap: GameState }

  function cloneForDisplay(st: GameState): GameState {
    return structuredClone({ ...st, events: [] });
  }

  /** Executa a ação gravando um snapshot do estado a cada evento. */
  function recordSteps<T>(fn: () => T): { result: T; steps: PlaybackStep[]; initial: GameState } {
    const steps: PlaybackStep[] = [];
    const initial = cloneForDisplay(state!);
    const eventsArr = state!.events;
    const origPush = eventsArr.push.bind(eventsArr);
    eventsArr.push = (...evs: GameEvent[]) => {
      const r = origPush(...evs);
      for (const ev of evs) steps.push({ ev, snap: cloneForDisplay(state!) });
      return r;
    };
    try {
      const result = fn();
      // Eventos que o próprio motor retirou (ex.: ability tentativa de poder
      // que falhou) não viram passo visual.
      const alive = new Set(state?.events ?? []);
      return { result, steps: steps.filter((s) => alive.has(s.ev)), initial };
    } finally {
      eventsArr.push = origPush;
    }
  }

  function stepDelayMs(ev: GameEvent): number {
    switch (ev.type) {
      case "log": case "toast": case "midnightWarning": return 0;
      // Carta inimiga: a revelação (antes do efeito) já segurou ~1,1s;
      // aqui é só o tempo do efeito em si na tela.
      case "spellCast": case "summon": return ev.side === "enemy" ? 650 : 450;
      case "attack": return 900;
      case "dmgMinion": case "dmgHero": case "sunHero": case "healHero": case "death": return 450;
      case "battlecry": case "ability": case "structSummon": case "structAct": case "structGone": return 700;
      case "clock": return 450;
      default: return 350;
    }
  }

  /**
   * Reproduz os eventos um por um sobre os snapshots: carta do oponente
   * aparece ~1,1s ANTES do efeito (capanga ainda fora do campo, dano do
   * feitiço ainda não aplicado — Ricardo, 2026-12-20: não estava vendo
   * as animações do inimigo jogando), cada ataque anima sozinho e a
   * vida cai no passo do dano. Com aiDelayMs=0 (testes) aplica tudo
   * na hora.
   */
  function playSteps(
    steps: PlaybackStep[],
    initial: GameState,
    done: () => void,
    opts: { remote?: boolean } = {},
  ) {
    if (!steps.length || aiDelayMs <= 0) {
      const prevRemote = replayingRemote;
      if (opts.remote) replayingRemote = true;
      // displayState no último passo para os FX acharem os capangas certos.
      if (steps.length) displayState = steps[steps.length - 1].snap;
      processEvents(steps.map((x) => x.ev));
      displayState = null;
      replayingRemote = prevRemote;
      done();
      return;
    }
    if (opts.remote) replayingRemote = true;
    animating = true;
    displayState = initial;
    let i = 0;
    let revealShownForStep = -1;
    const finish = () => {
      displayState = null;
      opponentReveal = null;
      animating = false;
      if (opts.remote) replayingRemote = false;
      if (pendingGameOver) {
        const res = pendingGameOver;
        pendingGameOver = null;
        finalizeGameOver(res);
      }
      emit();
      done();
      // Snapshot do oponente que chegou durante esta animação: agora
      // reproduz, em ordem.
      if (!animating && remoteWireQueue.length) onPlaybackIdle?.();
    };
    const next = () => {
      while (i < steps.length) {
        const { ev, snap } = steps[i];
        const isEnemyCard =
          (ev.type === "spellCast" || ev.type === "summon") && ev.side === "enemy" && Boolean(ev.cardId);
        if (isEnemyCard && revealShownForStep !== i) {
          // Fase da revelação: mostra a carta sobre o estado ANTERIOR,
          // sem aplicar o efeito ainda.
          const presented = editorialService.getCardPresentation(
            (ev as { cardId?: string }).cardId as string,
          );
          if (presented) {
            revealShownForStep = i;
            displayState = i === 0 ? initial : steps[i - 1].snap;
            opponentReveal = { card: presented, key: fxIdCounter++ };
            emit();
            const h = setTimeout(() => { fxTimers.delete(h); next(); }, 1100);
            fxTimers.add(h);
            return;
          }
        }
        i += 1;
        displayState = snap;
        if (!isEnemyCard && ev.type !== "log" && ev.type !== "toast") {
          opponentReveal = null;
        }
        processEvents([ev], { instant: true, deferGameOver: i < steps.length });
        emit();
        const delay = stepDelayMs(ev);
        if (delay > 0) {
          const h = setTimeout(() => { fxTimers.delete(h); next(); }, delay);
          fxTimers.add(h);
          return;
        }
      }
      finish();
    };
    next();
  }

  /** Roda a ação, drena os eventos e reproduz um por um; done no fim. */
  function runWithPlayback<T>(fn: () => T, done: (result: T) => void, onRecorded?: (result: T) => void): T {
    const { result, steps, initial } = recordSteps(fn);
    if (state) drainEvents(state);
    // No PvP os passos vão junto no próximo snapshot publicado: é assim
    // que o oponente vê carta revelada, grito, poder e cada ataque um
    // por um, em vez de só o campo final trocado de uma vez.
    if (state?.pvp) pendingPvpSteps = [...pendingPvpSteps, ...steps];
    onRecorded?.(result);
    playSteps(steps, initial, () => done(result));
    return result;
  }

  function publishPvpSnapshot(awaitingStart: PvpRole | null, lastAction: PvpWireAction | null = null) {
    const steps = pendingPvpSteps;
    pendingPvpSteps = [];
    if (!state || !state.pvp || !pvpRole || !publishPvpCb) return;
    const wire = buildPvpSnapshot(
      state,
      pvpRole,
      pvpVersion,
      pvpMatchId,
      combatLog,
      awaitingStart,
      lastAction,
      steps.length ? steps : null,
    );
    pvpVersion = wire.v;
    publishPvpCb(wire);
  }

  /** RTDB pode devolver array como objeto: normaliza para lista. */
  function wireArray<T>(raw: T[] | Record<string, T> | null | undefined): T[] {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === "object") return Object.values(raw);
    return [];
  }

  function applyWirePlayerStep(
    base: GameState["player"],
    step: PvpWirePlayerStep,
    isMine: boolean,
  ): GameState["player"] {
    const board = wireArray(step.board).map((m) => ({ ...m }));
    // Mão/deck: só a quantidade importa durante a reprodução. A minha
    // mão continua a anterior (a carta comprada aparece no estado final);
    // a do oponente é virada, só contagem.
    const hand = isMine
      ? base.hand.slice(0, Math.max(step.handCount, 0))
      : Array.from({ length: step.handCount }, (_, i) => makeHiddenCard(base.race, i));
    const deck =
      step.deckCount <= base.deck.length
        ? base.deck.slice(0, step.deckCount)
        : [
            ...base.deck,
            ...Array.from({ length: step.deckCount - base.deck.length }, (_, i) =>
              makeHiddenCard(base.race, 100 + i),
            ),
          ];
    return {
      ...base,
      hp: step.hp,
      maxHp: step.maxHp,
      elixir: step.elixir,
      shield: step.shield,
      heroPowerUsed: step.heroPowerUsed,
      hand,
      deck,
      board,
      structure: step.structure ?? null,
    };
  }

  /**
   * Converte os passos do snapshot para a minha perspectiva: evento com
   * lados invertidos e snapshot de exibição montado sobre o estado
   * anterior. É a reprodução que mostra cada movimento do oponente.
   */
  function buildRemoteSteps(
    wire: PvpWireState,
    prev: GameState,
  ): PlaybackStep[] {
    if (!pvpRole || !wire.actionSteps?.length) return [];
    if (wire.actionActorRole && wire.actionActorRole === pvpRole) return [];
    return wireArray(wire.actionSteps).map((step: PvpWireStep) => {
      const mine = pvpRole === "host" ? step.host : step.guest;
      const theirs = pvpRole === "host" ? step.guest : step.host;
      const snap: GameState = {
        ...cloneForDisplay(prev),
        day: step.day,
        hour: step.hour,
        turnPhase: step.turnPhase === "attacks" ? "attacks" : "main",
        over: Boolean(step.over),
        activeSide: "ai",
        pendingTarget: null,
        player: applyWirePlayerStep(prev.player, mine, true),
        ai: applyWirePlayerStep(prev.ai, theirs, false),
      };
      return { ev: flipPvpEvent(step.ev), snap };
    });
  }

  function executeAiTurnNow() {
    if (!state || state.over || state.pvp) return;
    if (paused) {
      aiPendingWhilePaused = true;
      emit();
      return;
    }
    aiPendingWhilePaused = false;
    phase = "ai-thinking";
    // Inicia o turno da IA (compra, elixir do turno, reset de poder/ataques).
    // Sem isto a IA ficava com o elixir de abertura para sempre e parava de
    // jogar capangas depois do primeiro turno. Tudo gravado e reproduzido
    // um evento por vez: carta revelada, ataques um por um, vida caindo
    // no passo certo (Ricardo, 2026-12-19).
    runWithPlayback(
      () => {
        try {
          startTurn(state!, "ai", { rng, autoPickTargets: true });
        } catch (err) {
          console.error("Início do turno da IA falhou; tentando jogar mesmo assim.", err);
        }
        try {
          if (!state!.over) runAiTurn(state!, { rng, autoPickTargets: true });
        } catch (err) {
          console.error("Turno da IA falhou; devolvendo o turno ao jogador.", err);
          try {
            if (!state!.over && state!.activeSide !== "player") {
              endTurn(state!, "ai");
              if (!state!.over) startTurn(state!, "player", { rng, autoPickTargets: false });
            }
          } catch {
            // último recurso: fase do jogador abaixo destrava a partida
          }
        }
      },
      () => {
        if (state && !state.over) phase = "player";
        emit();
      },
    );
  }

  function makeHiddenCard(race: FactionId, index: number): CardDef {
    return {
      id: `__hidden_${index}`,
      name: "Carta Oculta",
      race,
      kind: "minion",
      cost: 0,
      atk: 0,
      hp: 1,
      text: "",
      artPath: null,
    };
  }

  function buildDisplayStateFromAuthoritative(view: MergedMatchView): GameState {
    const localPlayer = {
      side: "player" as const,
      race: view.me.race,
      isAI: false,
      hp: view.me.hp,
      maxHp: view.me.maxHp,
      elixir: view.me.elixir,
      shield: view.me.shield,
      heroId: view.me.heroId,
      deckList: [],
      deck: Array.from({ length: view.me.deckCount }, (_, i) => makeHiddenCard(view.me.race, i)),
      hand: JSON.parse(JSON.stringify(view.myHand)) as CardDef[],
      board: JSON.parse(JSON.stringify(view.me.board)) as GameState["player"]["board"],
      bcThisTurn: 0,
      heroPowerUsed: view.me.heroPowerUsed,
      bcEvents: [],
      bcBlocked: false,
      attackBlockNext: false,
      attackBlockedTurn: 0,
      bcBlockNext: false,
      hasteAura: false,
      hasteAuraUid: null,
      pendingDrain: 0,
      pendingZero: false,
      pendingHalve: false,
      pendingBonusElixir: 0,
      pendingWeaveCut: 0,
      turnsTaken: 0,
      skipNextElixirGrant: false,
      sunPaidOpening: false,
      eclipseNext: false,
      isSecond: view.myRole === "guest",
      mulliganDone: Boolean(view.me.mulliganDone),
      heroChoiceDone: Boolean(view.me.heroChoiceDone),
      pvpRole: view.myRole,
      endsRound: view.myRole === "guest",
      isRemote: false,
      cardsRescued: view.me.cardsRescued,
      fatigue: 0,
      structure: view.me.structure
        ? (JSON.parse(JSON.stringify(view.me.structure)) as GameState["player"]["structure"])
        : null,
      graveyard: [],
    };

    const oppRole = otherPvpRole(view.myRole);
    const remotePlayer = {
      side: "ai" as const,
      race: view.opponent.race,
      isAI: false,
      hp: view.opponent.hp,
      maxHp: view.opponent.maxHp,
      elixir: view.opponent.elixir,
      shield: view.opponent.shield,
      heroId: view.opponent.heroId,
      deckList: [],
      deck: Array.from({ length: view.opponent.deckCount }, (_, i) => makeHiddenCard(view.opponent.race, i)),
      hand: Array.from({ length: view.opponent.handCount }, (_, i) => makeHiddenCard(view.opponent.race, i)),
      board: JSON.parse(JSON.stringify(view.opponent.board)) as GameState["ai"]["board"],
      bcThisTurn: 0,
      heroPowerUsed: view.opponent.heroPowerUsed,
      bcEvents: [],
      bcBlocked: false,
      attackBlockNext: false,
      attackBlockedTurn: 0,
      bcBlockNext: false,
      hasteAura: false,
      hasteAuraUid: null,
      pendingDrain: 0,
      pendingZero: false,
      pendingHalve: false,
      pendingBonusElixir: 0,
      pendingWeaveCut: 0,
      turnsTaken: 0,
      skipNextElixirGrant: false,
      sunPaidOpening: false,
      eclipseNext: false,
      isSecond: oppRole === "guest",
      mulliganDone: Boolean(view.opponent.mulliganDone),
      heroChoiceDone: Boolean(view.opponent.heroChoiceDone),
      pvpRole: oppRole,
      endsRound: oppRole === "guest",
      isRemote: true,
      cardsRescued: view.opponent.cardsRescued,
      fatigue: 0,
      structure: view.opponent.structure
        ? (JSON.parse(JSON.stringify(view.opponent.structure)) as GameState["ai"]["structure"])
        : null,
      graveyard: [],
    };

    return {
      uidCounter: 1,
      player: localPlayer,
      ai: remotePlayer,
      day: view.day,
      hour: view.hour,
      turnCount: view.turnCount,
      over: view.over,
      started: true,
      turnStamp: view.turnCount,
      activeSide: view.isMyTurn ? "player" : "ai",
      turnPhase: view.turnPhase,
      openingPhase: view.openingPhase ?? "playing",
      difficulty: "medio",
      tutorial: false,
      pvp: true,
      midnightWarnedDay: -1,
      pendingTarget: view.myPendingTarget
        ? (JSON.parse(JSON.stringify(view.myPendingTarget)) as GameState["pendingTarget"])
        : null,
      lastSummonedUid: null,
      aiTurnLosses: [],
      events: [],
      _spellDmg: false,
      _mirroring: false,
      _replayingBC: false,
    };
  }

  let intentInFlight = false;
  function dispatchAuthoritativeIntent(intent: MatchIntent): boolean {
    if (!sendIntentCb || intentInFlight) return false;
    intentInFlight = true;
    void sendIntentCb(intent)
      .then((res) => {
        if (!res.ok) toast.show(res.error || "Ação rejeitada pelo servidor.", "warn");
      })
      .catch(() => toast.show("Falha de rede ao enviar a jogada.", "warn"))
      .finally(() => { intentInFlight = false; });
    return true;
  }

  function adoptAuthoritativeView(view: MergedMatchView): boolean {
    if (!matchInfo || matchInfo.mode !== "pvp" || !sendIntentCb) return false;
    if (view.matchNumber < pvpMatchId) return false;
    if (view.matchNumber === pvpMatchId && view.v <= pvpVersion && state !== null) return false;

    if (view.matchNumber > pvpMatchId) {
      recordedResult = false;
      result = null;
      rewardsSummary = [];
      pendingMulliganIndices = null;
      mulliganSubmitted = false;
      pendingHeroChoice = null;
      heroSubmitted = false;
      clearHeroTimers();
    }
    if (view.openingPhase === "heroSelect") {
      heroSubmitted = Boolean(view.me.heroChoiceDone);
    } else {
      heroSubmitted = false;
      pendingHeroChoice = null;
      clearHeroTimers();
    }
    if (view.openingPhase !== "mulligan" || view.me.mulliganDone) {
      mulliganSubmitted = Boolean(view.me.mulliganDone && view.openingPhase === "mulligan");
      if (view.openingPhase !== "mulligan") pendingMulliganIndices = null;
    }

    const prevEnemyUids = new Set((state?.ai.board ?? []).map((m) => m.uid));
    const prevEnemyHp = new Map((state?.ai.board ?? []).map((m) => [m.uid, m.hp + m.def]));
    const prevAllyHp = new Map((state?.player.board ?? []).map((m) => [m.uid, m.hp + m.def]));
    const prevPlayerHeroHp = state?.player.hp ?? null;
    pvpRole = view.myRole;
    pvpVersion = view.v;
    pvpMatchId = view.matchNumber;

    state = buildDisplayStateFromAuthoritative(view);
    combatLog = view.log.map((line) => editorialService.translateCombatText(line));
    if (!view.isMyTurn || view.over || view.turnPhase !== "attacks") {
      selectedAttackerUid = null;
    }
    if (!view.isMyTurn || view.over || view.turnPhase === "attacks") {
      heroPowerTargeting = false;
    }

    fxStagger = 0;
    // Animação da última ação (ataque/feitiço/grito/poder) também no PvP
    // autoritativo: burst + selo visível, não só o log.
    if (view.lastAction && view.v > 0) {
      const kind = view.lastAction.kind;
      if (kind === "attack") { triggerBurst("attack"); pushFx({ target: "arena", text: "⚔ Ataque!", tone: "damage" }); }
      else if (kind === "spell") { triggerBurst("spell"); pushFx({ target: "arena", text: "✨ Feitiço!", tone: "info" }); }
      else if (kind === "battlecry") { triggerBurst("battlecry"); pushFx({ target: "arena", text: "📣 Grito de Guerra!", tone: "buff" }); }
      else if (kind === "power" || kind === "ability") { triggerBurst("power"); pushFx({ target: "arena", text: "✦ Habilidade!", tone: "info" }); }
      else if (kind === "play") triggerBurst("summon");
    }

    // Adversário no PvP: capanga novo entra animado; dano sofrido aparece.
    for (const m of state.ai.board) {
      if (!prevEnemyUids.has(m.uid)) {
        pushUnitAnim({ uid: m.uid, kind: "battlecry", side: "enemy" });
        pushFx({ target: "minion", uid: m.uid, text: "Invocado!", tone: "buff" });
      } else if ((prevEnemyHp.get(m.uid) ?? 0) > m.hp + m.def) {
        pushFx({ target: "minion", uid: m.uid, text: `-${(prevEnemyHp.get(m.uid) ?? 0) - (m.hp + m.def)}`, tone: "damage" });
      }
    }
    for (const m of state.player.board) {
      if ((prevAllyHp.get(m.uid) ?? 0) > m.hp + m.def) {
        pushFx({ target: "minion", uid: m.uid, text: `-${(prevAllyHp.get(m.uid) ?? 0) - (m.hp + m.def)}`, tone: "damage" });
      }
    }
    if (prevPlayerHeroHp !== null && state.player.hp < prevPlayerHeroHp) {
      pushFx({ target: "player-hero", text: `-${prevPlayerHeroHp - state.player.hp}`, tone: "damage" });
    }
    if (lastAuthAudioHour !== view.hour) {
      lastAuthAudioHour = view.hour;
      audio.setContext("combat");
      audio.setAmbience(hourToAmbiencePeriod(view.hour), view.me.race);
    }

    if (view.over) {
      phase = "over";
      const nextRes: GameResult =
        view.winnerUid === null && view.me.hp <= 0 && view.opponent.hp <= 0
          ? "draw"
          : view.me.hp > 0 && view.opponent.hp <= 0
            ? "win"
            : view.winnerUid !== null && view.me.hp <= 0
              ? "lose"
              : view.winnerUid === null
                ? "draw"
                : "win";
      result = nextRes;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      if (!recordedResult) {
        recordedResult = true;
        rewardsSummary = [
          nextRes === "win"
            ? "Vitória validada pelo servidor (+50 Ouro · +100 XP em users/$uid/economy)."
            : "Partida validada pelo servidor (+15 Ouro · +40 XP em users/$uid/economy).",
        ];
        audio.playCue(nextRes === "win" ? "victory" : "defeat");
      }
    } else {
      result = null;
      rewardsSummary = [];
      phase =
        view.openingPhase === "heroSelect"
          ? "heroSelect"
          : view.openingPhase === "mulligan"
            ? "mulligan"
            : view.isMyTurn
            ? "player"
            : "remote-waiting";
    }

    emit();
    return true;
  }

  /**
   * Passa o turno de fato: todos os prontos não usados atacam alvo
   * válido (inclusive ATK 0), efeitos de fim de turno resolvem e o
   * turno vai para a IA/PvP. Usado pelo botão "Passar turno" na fase
   * de ataque e pelo passe automático ao encerrar sem prontos.
   */
  function concludeAttacksAndPass(): boolean {
    if (!state || state.over || phase !== "player" || animating) return false;
    selectedAttackerUid = null;
    heroPowerTargeting = false;
    audio.playCue("turnPass");
    phase = "ai-thinking";
    // Ataques automáticos um por um na tela (Ricardo, 2026-12-19), só
    // depois o turno passa de verdade pra IA/PvP.
    runWithPlayback(
      () => {
        resolveAttackPhase(state!, "player", { rng });
        endTurn(state!, "player");
      },
      () => {
        if (!state) return;
        if (state.over) {
          if (state.pvp) publishPvpSnapshot(null, { kind: "endTurn", detail: "over" });
          emit();
          return;
        }
        if (state.pvp && pvpRole) {
          const nextRole = otherPvpRole(pvpRole);
          state.activeSide = "ai";
          phase = "remote-waiting";
          publishPvpSnapshot(nextRole, { kind: "endTurn", detail: nextRole });
          emit();
          return;
        }
        phase = "ai-thinking";
        emit();
        if (aiDelayMs <= 0) {
          executeAiTurnNow();
        } else {
          aiTimer = setTimeout(() => {
            aiTimer = null;
            executeAiTurnNow();
          }, aiDelayMs);
        }
      },
    );
    return true;
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot(): BattleSnapshot {
      return cachedSnapshot;
    },

    adoptAuthoritativeView,

    startMatch(info: ActiveMatchInfo, opts: StartBattleOptions = {}): void {
      clearTimers();
      matchInfo = { ...info };
      rng = opts.rng ?? Math.random;
      aiDelayMs = typeof opts.aiDelayMs === "number" ? opts.aiDelayMs : 520;
      pvpRole = info.mode === "pvp" ? opts.pvpRole ?? "host" : null;
      pvpVersion = typeof opts.initialVersion === "number" ? opts.initialVersion : 0;
      pvpMatchId = typeof opts.matchId === "number" ? opts.matchId : 1;
      publishPvpCb = opts.onPublishPvpState ?? null;
      sendIntentCb = opts.onSendIntent ?? null;
      lastAuthAudioHour = null;
      lastOpponentOpts = {
        race: opts.opponentRace,
        heroId: opts.opponentHeroId,
        deckIds: opts.opponentDeckIds ? [...opts.opponentDeckIds] : undefined,
      };

      paused = false;
      aiPendingWhilePaused = false;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      combatLog = [];
      floatingFx = [];
      unitAnimations = [];
      structureFx = [];
      attackFx = [];
      displayState = null;
      opponentReveal = null;
      animating = false;
      pendingPvpSteps = [];
      remoteWireQueue = [];
      pendingMulliganIndices = null;
      mulliganSubmitted = false;
      pendingHeroChoice = null;
      heroSubmitted = false;
      clearHeroTimers();
      pendingGameOver = null;
      result = null;
      rewardsSummary = [];
      recordedResult = false;
      stats = { minionsPlayed: 0, spellsPlayed: 0, powersUsed: 0, heroDamageDealt: 0 };

      if (info.mode === "pvp" && opts.authoritativeView && sendIntentCb) {
        pvpVersion = -1;
        pvpMatchId = opts.authoritativeView.matchNumber;
        adoptAuthoritativeView(opts.authoritativeView);
        return;
      }

      if (info.mode === "pvp" && opts.initialWireState && pvpRole) {
        this.adoptRemoteSnapshot(opts.initialWireState);
        return;
      }

      const deckIds = info.tutorialPhase ? undefined : progression.getDeckIds(info.faction);
      state = createGame({
        playerRace: info.faction,
        playerHeroId: info.heroId,
        playerDeckIds: deckIds,
        aiRace: opts.opponentRace,
        aiHeroId: opts.opponentHeroId,
        aiDeckIds: opts.opponentDeckIds,
        difficulty: info.difficulty,
        tutorialPhase: info.tutorialPhase,
        pvp: info.mode === "pvp",
        rng,
      });

      phase = state.over
        ? "over"
        : state.openingPhase === "heroSelect"
          ? "heroSelect"
          : state.openingPhase === "mulligan"
            ? "mulligan"
            : "player";

      audio.setContext("combat");
      audio.setAmbience(hourToAmbiencePeriod(state.hour), state.player.race);
      const initEvents = drainEvents(state);
      processEvents(initEvents);
      if (state.pvp && pvpRole === "host") {
        publishPvpSnapshot(null, { kind: "start", detail: "host-init" });
      }
      emit();
    },

    adoptRemoteSnapshot(wire: PvpWireState): boolean {
      if (!matchInfo || matchInfo.mode !== "pvp" || !pvpRole) return false;
      if (wire.v <= pvpVersion && state !== null) return false;
      // Chegou enquanto eu ainda animava a jogada anterior (ex.: meus
      // ataques automáticos): entra na fila e reproduz em ordem, sem
      // pular nenhum movimento do oponente.
      if (animating && state !== null && wire.matchId === pvpMatchId) {
        if (!remoteWireQueue.some((w) => w.v === wire.v)) remoteWireQueue.push(wire);
        onPlaybackIdle = () => {
          const nextWire = remoteWireQueue.shift();
          if (nextWire) this.adoptRemoteSnapshot(nextWire);
        };
        return true;
      }

      if (wire.matchId > pvpMatchId) {
        recordedResult = false;
        result = null;
        rewardsSummary = [];
        stats = { minionsPlayed: 0, spellsPlayed: 0, powersUsed: 0, heroDamageDealt: 0 };
        remoteWireQueue = [];
        pendingPvpSteps = [];
        pendingMulliganIndices = null;
        mulliganSubmitted = false;
        pendingHeroChoice = null;
        heroSubmitted = false;
        clearHeroTimers();
      }

      const prevState = state ? cloneForDisplay(state) : null;
      pvpVersion = wire.v;
      pvpMatchId = wire.matchId;

      const prevEnemyUids = new Set((state?.ai.board ?? []).map((m) => m.uid));
      const prevAllyHp = new Map((state?.player.board ?? []).map((m) => [m.uid, m.hp + m.def]));
      const prevEnemyHp = new Map((state?.ai.board ?? []).map((m) => [m.uid, m.hp + m.def]));
      const prevPlayerHeroHp = state?.player.hp ?? null;
      const adopted = adoptPvpSnapshot(wire, pvpRole);
      state = adopted.state;
      combatLog = adopted.combatLog.map((line) => editorialService.translateCombatText(line));
      selectedAttackerUid = null;
      heroPowerTargeting = false;

      // Heróis PvP sem colisão: guest aplica a escolha guardada quando o
      // host confirma; a transição compra as cartas uma única vez e a
      // reconexão não duplica cartas nem Moeda.
      let appliedPendingHero = false;
      if (
        state.openingPhase === "heroSelect" &&
        pvpRole === "guest" &&
        pendingHeroChoice !== null &&
        state.ai.heroChoiceDone &&
        !state.player.heroChoiceDone
      ) {
        appliedPendingHero = applyHeroChoice(
          state,
          "player",
          pendingHeroChoice,
          rng,
          unlockedHeroOptions(state.player.race),
        );
        if (appliedPendingHero) {
          pendingHeroChoice = null;
          heroSubmitted = false;
          clearHeroTimers();
          processEvents(drainEvents(state));
          publishPvpSnapshot(null, { kind: "heroSelect", detail: "guest" });
        }
      }
      if (state.openingPhase !== "heroSelect") {
        pendingHeroChoice = null;
        heroSubmitted = false;
        clearHeroTimers();
      }

      // Mulligan PvP sem colisão de snapshots: os dois escolhem ao mesmo
      // tempo na tela, mas a confirmação do guest só é aplicada/publicada
      // depois da do host. Assim um snapshot não apaga o outro e a
      // reconexão não duplica cartas nem Moeda.
      let appliedPendingMulligan = false;
      if (
        state.openingPhase === "mulligan" &&
        pvpRole === "guest" &&
        pendingMulliganIndices !== null &&
        state.ai.mulliganDone &&
        !state.player.mulliganDone
      ) {
        appliedPendingMulligan = applyMulligan(
          state,
          "player",
          pendingMulliganIndices,
          rng,
        );
        if (appliedPendingMulligan) {
          pendingMulliganIndices = null;
          mulliganSubmitted = true;
          processEvents(drainEvents(state));
          publishPvpSnapshot(null, { kind: "mulligan", detail: "guest" });
        }
      }
      if (state.openingPhase !== "mulligan") {
        pendingMulliganIndices = null;
        mulliganSubmitted = false;
      }

      audio.setContext("combat");
      audio.setAmbience(hourToAmbiencePeriod(state.hour), state.player.race);

      // Cada movimento do oponente, um por um (Ricardo, 2026-12-22):
      // carta revelada antes do efeito, grito, poder, cada ataque com o
      // atacante avançando e o dano caindo no passo certo. Só cai no
      // selo genérico/diff quando o snapshot não traz passos (cliente
      // antigo do outro lado).
      const remoteSteps = prevState ? buildRemoteSteps(wire, prevState) : [];
      fxStagger = 0;
      if (!remoteSteps.length) {
        if (wire.lastAction && (wire.lastAction.kind === "spell" || wire.lastAction.kind === "play") && wire.lastAction.detail) {
          const presented = editorialService.getCardPresentation(wire.lastAction.detail);
          if (presented) {
            opponentReveal = { card: presented, key: fxIdCounter++ };
            const revealKey = opponentReveal.key;
            const h = setTimeout(() => {
              fxTimers.delete(h);
              if (opponentReveal?.key === revealKey) { opponentReveal = null; emit(); }
            }, 1000);
            fxTimers.add(h);
          }
        }
        if (wire.lastAction) {
          const kind = wire.lastAction.kind;
          if (kind === "attack") { triggerBurst("attack"); pushFx({ target: "arena", text: "⚔ Ataque!", tone: "damage" }); }
          else if (kind === "spell") { triggerBurst("spell"); pushFx({ target: "arena", text: "✨ Feitiço!", tone: "info" }); }
          else if (kind === "battlecry") { triggerBurst("battlecry"); pushFx({ target: "arena", text: "📣 Grito de Guerra!", tone: "buff" }); }
          else if (kind === "power" || kind === "ability" || kind === "bc") { triggerBurst("power"); pushFx({ target: "arena", text: "✦ Habilidade!", tone: "info" }); }
          else if (kind === "play") triggerBurst("summon");
          if (kind === "attack" && wire.lastAction.detail?.startsWith("minion:")) {
            const attackerUid = Number(wire.lastAction.detail.slice("minion:".length));
            if (Number.isFinite(attackerUid) && state.ai.board.some((m) => m.uid === attackerUid)) {
              pushUnitAnim({ uid: attackerUid, kind: "attack", side: "enemy" });
            }
          }
        }
        for (const m of state.ai.board) {
          if (!prevEnemyUids.has(m.uid)) {
            pushUnitAnim({ uid: m.uid, kind: "battlecry", side: "enemy" });
            pushFx({ target: "minion", uid: m.uid, text: "Invocado!", tone: "buff" });
          } else if ((prevEnemyHp.get(m.uid) ?? 0) > m.hp + m.def) {
            pushFx({ target: "minion", uid: m.uid, text: `-${(prevEnemyHp.get(m.uid) ?? 0) - (m.hp + m.def)}`, tone: "damage" });
          }
        }
        for (const m of state.player.board) {
          if ((prevAllyHp.get(m.uid) ?? 0) > m.hp + m.def) {
            pushFx({ target: "minion", uid: m.uid, text: `-${(prevAllyHp.get(m.uid) ?? 0) - (m.hp + m.def)}`, tone: "damage" });
          }
        }
        if (prevPlayerHeroHp !== null && state.player.hp < prevPlayerHeroHp) {
          pushFx({ target: "player-hero", text: `-${prevPlayerHeroHp - state.player.hp}`, tone: "damage" });
        }
      }

      // Início do meu turno (compra, sol/noite eteriano, buff de
      // meia-noite): gravado para o oponente também ver esses passos no
      // snapshot de confirmação, e reproduzido aqui depois dos passos
      // dele, sem travar a confirmação.
      let ownStartSteps: PlaybackStep[] = [];
      if (state.over && !remoteSteps.length) {
        const res: GameResult =
          state.player.hp <= 0 && state.ai.hp <= 0
            ? "draw"
            : state.ai.hp <= 0
              ? "win"
              : "lose";
        finalizeGameOver(res);
      } else if (appliedPendingMulligan) {
        phase = state.over ? "over" : "remote-waiting";
      } else if (state.openingPhase === "heroSelect") {
        phase = "heroSelect";
        heroSubmitted = Boolean(state.player.heroChoiceDone || pendingHeroChoice !== null);
      } else if (appliedPendingHero || state.openingPhase === "mulligan") {
        phase = "mulligan";
        mulliganSubmitted = Boolean(state.player.mulliganDone || pendingMulliganIndices !== null);
      } else if (adopted.shouldStartMyTurn && !state.over) {
        const recorded = recordSteps(() =>
          startTurn(state!, "player", { rng, autoPickTargets: false }),
        );
        ownStartSteps = recorded.steps;
        drainEvents(state);
        pendingPvpSteps = [...pendingPvpSteps, ...ownStartSteps];
        phase = state.over ? "over" : "player";
        // Envia confirmação com awaitingStart = null para impedir compra dupla em reconexão
        publishPvpSnapshot(null, { kind: "confirmTurn", detail: pvpRole });
      } else {
        phase = state.activeSide === "player" ? "player" : "remote-waiting";
        if (state.over) phase = "over";
      }

      const playback = [...remoteSteps, ...ownStartSteps];
      if (playback.length && prevState) {
        // Entrada travada (animating) até terminar de ver tudo; a fase
        // final já está definida e o próximo snapshot entra na fila.
        playSteps(playback, prevState, () => {
          if (state?.over && phase !== "over") {
            const res: GameResult =
              state.player.hp <= 0 && state.ai.hp <= 0
                ? "draw"
                : state.ai.hp <= 0
                  ? "win"
                  : "lose";
            finalizeGameOver(res);
          }
          emit();
          const nextWire = remoteWireQueue.shift();
          if (nextWire) this.adoptRemoteSnapshot(nextWire);
        }, { remote: remoteSteps.length > 0 });
      }
      emit();
      return true;
    },

    /** Animação de entrada terminou/pulou: abre a seleção e arma o timer. */
    beginHeroSelection(): void {
      if (phase !== "heroSelect") return;
      armHeroTimer();
      emit();
    },

    confirmHeroChoice,

    confirmMulligan(replaceIndices: number[]): boolean {
      if (!state || state.over || phase !== "mulligan" || animating) return false;
      if (state.openingPhase !== "mulligan" || state.player.mulliganDone || mulliganSubmitted) {
        return false;
      }
      const indices = [...new Set(replaceIndices)].filter(
        (index) => Number.isInteger(index) && index >= 0 && index < state!.player.hand.length,
      );

      if (sendIntentCb) {
        mulliganSubmitted = true;
        emit();
        const sent = dispatchAuthoritativeIntent({ type: "mulligan", replaceIndices: indices });
        if (!sent) {
          mulliganSubmitted = false;
          emit();
        }
        return sent;
      }

      if (state.pvp && pvpRole === "guest" && !state.ai.mulliganDone) {
        // Escolha simultânea, publicação sequencial: guarda a seleção e
        // aplica quando o snapshot do host chegar.
        pendingMulliganIndices = indices;
        mulliganSubmitted = true;
        audio.playCue("click");
        emit();
        return true;
      }

      const ok = applyMulligan(state, "player", indices, rng);
      if (!ok) return false;
      mulliganSubmitted = true;
      processEvents(drainEvents(state));
      audio.playCue("click");

      if (state.pvp && pvpRole === "host") {
        phase = state.openingPhase === "mulligan" ? "mulligan" : "player";
        publishPvpSnapshot(null, { kind: "mulligan", detail: "host" });
      } else if (state.pvp && pvpRole === "guest") {
        phase = state.over ? "over" : "remote-waiting";
        publishPvpSnapshot(null, { kind: "mulligan", detail: "guest" });
      } else {
        phase = state.over
          ? "over"
          : state.openingPhase === "mulligan"
            ? "mulligan"
            : "player";
        mulliganSubmitted = state.openingPhase === "mulligan";
      }
      emit();
      return true;
    },

    playHandCard(handIndex: number): boolean {
      if (!state || state.over || phase !== "player" || animating) return false;
      if (state.turnPhase === "attacks") {
        toast.show("Fase de ataque: cartas travadas. Escolha os alvos ou passe o turno.", "warn");
        return false;
      }
      if (state.pendingTarget) {
        toast.show(
          editorialService.translateCombatText(
            state.pendingTarget.hint || "Escolha primeiro o alvo da habilidade pendente.",
          ),
          "warn",
        );
        return false;
      }

      const card = state.player.hand[handIndex];
      if (!card) return false;
      if (!canAfford(state.player, card)) {
        const displayName = editorialService.getCardPresentation(card)?.name ?? card.name;
        toast.show(`Elixir insuficiente: ${displayName} custa ${card.cost}.`, "warn");
        return false;
      }
      if (card.kind === "minion" && state.player.board.length >= 4) {
        toast.show("Seu campo está cheio (máximo 4 capangas).", "warn");
        return false;
      }

      if (sendIntentCb) {
        selectedAttackerUid = null;
        heroPowerTargeting = false;
        return dispatchAuthoritativeIntent({ type: "playCard", handIndex });
      }

      selectedAttackerUid = null;
      heroPowerTargeting = false;

      const ok = runWithPlayback(
        () => playCard(state!, "player", handIndex, undefined, { rng, autoPickTargets: false }),
        () => emit(),
        (played) => {
          if (played) {
            if (card.kind === "minion") stats.minionsPlayed += 1;
            else stats.spellsPlayed += 1;
          }
          if (played && state && !state.pendingTarget && state.pvp) {
            publishPvpSnapshot(null, { kind: card.kind === "spell" ? "spell" : "play", detail: card.id });
          }
        },
      );
      if (!ok) return false;
      return true;
    },

    triggerHeroPower(): boolean {
      if (!state || state.over || phase !== "player" || animating) return false;
      if (state.turnPhase === "attacks") {
        toast.show("Fase de ataque: poder de herói travado.", "warn");
        return false;
      }
      if (state.pendingTarget) {
        toast.show("Conclua a escolha de alvo atual primeiro.", "warn");
        return false;
      }
      if (state.player.heroPowerUsed) {
        toast.show("Você já usou seu poder de herói neste turno.", "warn");
        return false;
      }

      const hero = editorialService.getHeroPresentationDef(state.player.heroId) ?? heroOf(state.player);
      if (state.player.elixir < hero.powerCost) {
        toast.show(`Elixir insuficiente para ${hero.powerName}.`, "warn");
        return false;
      }

      if (hero.power === "sacrifice") {
        if (!state.player.board.length) {
          toast.show("É preciso ter um aliado em campo para sacrificar.", "warn");
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "draculaDrain") {
        if (!state.ai.board.length) {
          toast.show("Não há capangas inimigos em campo.", "warn");
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "lunaAmbush") {
        const hasEligible = state.player.board.some((m) => lunaAmbushEligible(state!.player, m));
        if (!hasEligible) {
          toast.show(
            editorialService.translateCombatText("Nenhum capanga aliado elegível para Emboscada Lunar."),
            "warn",
          );
          return false;
        }
        selectedAttackerUid = null;
        heroPowerTargeting = !heroPowerTargeting;
        emit();
        return true;
      }

      if (hero.power === "elfBlast" && !state.ai.board.length) {
        toast.show(`Não há capangas inimigos para atingir com ${hero.powerName.split("—")[0]?.trim()}.`, "warn");
        return false;
      }

      if (sendIntentCb) {
        return dispatchAuthoritativeIntent({ type: "useHeroPower" });
      }

      const ok = runWithPlayback(
        () => useHeroPower(state!, state!.player, undefined, { rng, autoPickTargets: false }),
        () => emit(),
        (used) => { if (used) stats.powersUsed += 1; if (used && state?.pvp) publishPvpSnapshot(null, { kind: "power", detail: hero.power }); },
      );
      if (!ok) return false;
      return true;
    },

    selectTargetMinion(side: "ally" | "enemy", uid: number): boolean {
      if (!state || state.over || phase !== "player" || animating) return false;

      if (state.pendingTarget) {
        const pt = state.pendingTarget;
        if (pt.side !== side) {
          toast.show(`Selecione um capanga ${pt.side === "ally" ? "aliado" : "inimigo"}.`, "warn");
          return false;
        }
        const owner = side === "ally" ? state.player : state.ai;
        const target = owner.board.find((m) => m.uid === uid);
        if (!target || !targetActionEligible(pt, target, owner)) {
          toast.show("Este capanga não é um alvo válido para o efeito.", "warn");
          return false;
        }
        if (sendIntentCb) {
          return dispatchAuthoritativeIntent({ type: "selectTarget", side, uid });
        }
        const ok = runWithPlayback(
          () => executePendingTarget(state!, uid, { rng, autoPickTargets: false }),
          () => emit(),
          (doneOk) => {
            if (doneOk && state?.pvp && !state.pendingTarget) {
              publishPvpSnapshot(null, { kind: pt.kind, detail: pt.action });
            }
          },
        );
        return ok;
      }

      if (heroPowerTargeting) {
        const hero = editorialService.getHeroPresentationDef(state.player.heroId) ?? heroOf(state.player);
        const expectedSide = hero.power === "draculaDrain" ? "enemy" : "ally";
        if (side !== expectedSide) {
          toast.show(
            `Escolha um capanga ${expectedSide === "enemy" ? "inimigo" : "aliado"} para ${hero.powerName}.`,
            "warn",
          );
          return false;
        }
        if (sendIntentCb) {
          heroPowerTargeting = false;
          return dispatchAuthoritativeIntent({ type: "useHeroPower", targetUid: uid });
        }
        heroPowerTargeting = false;
        const ok = runWithPlayback(
          () => useHeroPower(state!, state!.player, uid, { rng, autoPickTargets: false }),
          () => emit(),
          (used) => { if (used) stats.powersUsed += 1; if (used && state?.pvp) publishPvpSnapshot(null, { kind: "power", detail: hero.power }); },
        );
        if (!ok) {
          toast.show("Alvo inválido para o poder de herói.", "warn");
          return false;
        }
        return true;
      }

      if (selectedAttackerUid !== null && side === "enemy") {
        if (sendIntentCb) {
          const attackerUid = selectedAttackerUid;
          selectedAttackerUid = null;
          return dispatchAuthoritativeIntent({
            type: "attack",
            attackerUid,
            target: { type: "minion", minionUid: uid },
          });
        }
        const attackerUid = selectedAttackerUid;
        selectedAttackerUid = null;
        const ok = runWithPlayback(
          () => performAttack(state!, "player", attackerUid, { type: "minion", minionUid: uid }),
          () => emit(),
          (attacked) => {
            if (attacked && state?.pvp) publishPvpSnapshot(null, { kind: "attack", detail: `minion:${attackerUid}` });
          },
        );
        if (!ok) {
          toast.show("Este ataque não pôde ser concluído.", "warn");
          emit();
        }
        return ok;
      }

      if (side === "ally") {
        const unit = state.player.board.find((m) => m.uid === uid);
        if (!unit) return false;
        if (state.turnPhase !== "attacks") {
          toast.show(
            "Ataques só na fase de ataque: encerre o turno primeiro.",
            "info",
          );
          return false;
        }
        if (!unit.canAttack) {
          toast.show(`${unit.name} ainda não pode atacar neste turno.`, "info");
          return false;
        }
        selectedAttackerUid = selectedAttackerUid === uid ? null : uid;
        audio.playCue("click");
        emit();
        return true;
      }

      return false;
    },

    attackEnemyHero(): boolean {
      if (!state || state.over || phase !== "player" || animating || selectedAttackerUid === null) return false;
      if (state.turnPhase !== "attacks") return false;
      if (state.pendingTarget || heroPowerTargeting) return false;

      if (sendIntentCb) {
        const attackerUid = selectedAttackerUid;
        selectedAttackerUid = null;
        return dispatchAuthoritativeIntent({
          type: "attack",
          attackerUid,
          target: { type: "hero" },
        });
      }

      const attackerUid = selectedAttackerUid;
      selectedAttackerUid = null;
      const ok = runWithPlayback(
        () => performAttack(state!, "player", attackerUid, { type: "hero" }),
        () => emit(),
        (attacked) => {
          if (attacked && state?.pvp) publishPvpSnapshot(null, { kind: "attack", detail: `hero:${attackerUid}` });
        },
      );
      if (!ok) {
        toast.show(
          "Não dá para atacar o herói agora — capangas defensores (Provocação) precisam cair primeiro.",
          "warn",
        );
        emit();
      }
      return ok;
    },

    cancelSelection(): void {
      if (selectedAttackerUid === null && !heroPowerTargeting) return;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      audio.playCue("click");
      emit();
    },

    /**
     * Botão de turno em duas etapas:
     * 1) fase principal -> "Encerrar turno" abre a fase de ataque
     *    (estrutura e demais efeitos de início da fase resolvem,
     *    cartas/poder travam). Sem nenhum capanga disponível para
     *    atacar, o turno passa automaticamente, sem segundo clique;
     * 2) fase de ataque -> "Passar turno" faz TODOS os prontos não
     *    usados atacarem alvo válido (inclusive ATK 0) e só então
     *    passa o turno para a IA/PvP.
     */
    passTurn(): boolean {
      if (!state || state.over || phase !== "player" || animating) return false;
      if (state.pendingTarget) {
        toast.show("Escolha o alvo do efeito antes de passar o turno.", "warn");
        return false;
      }

      if (state.turnPhase !== "attacks") {
        selectedAttackerUid = null;
        heroPowerTargeting = false;
        if (sendIntentCb) {
          // Servidor autoritativo: sem prontos, ele mesmo passa o turno.
          return dispatchAuthoritativeIntent({ type: "startAttackPhase" });
        }
        audio.playCue("click");
        runWithPlayback(
          () => startAttackPhase(state!, "player", { rng }),
          () => {
            if (!state) return;
            if (state.over) {
              if (state.pvp) publishPvpSnapshot(null, { kind: "endTurn", detail: "over" });
              emit();
              return;
            }
            if (!hasReadyAttacker(state, "player")) {
              toast.show("Sem capangas prontos para atacar: turno passado.", "info");
              concludeAttacksAndPass();
              return;
            }
            if (state.pvp) {
              publishPvpSnapshot(null, { kind: "attackPhase", detail: pvpRole ?? "player" });
            }
            toast.show(
              "Fase de ataque: clique num capanga pronto e depois no alvo. Passar turno ataca com os restantes.",
              "info",
            );
            emit();
          },
        );
        return true;
      }

      if (sendIntentCb) {
        selectedAttackerUid = null;
        heroPowerTargeting = false;
        return dispatchAuthoritativeIntent({ type: "concludeAttacks" });
      }
      return concludeAttacksAndPass();
    },

    forfeitPvpMatch(): boolean {
      if (sendIntentCb) {
        return dispatchAuthoritativeIntent({ type: "abandon" });
      }
      if (!state || !state.pvp || state.over || !pvpRole) return false;
      state.player.hp = 0;
      state.over = true;
      appendLog(`${heroOf(state.player).name} abandonou a arena.`);
      finalizeGameOver("lose");
      publishPvpSnapshot(null, { kind: "abandon", detail: pvpRole });
      emit();
      return true;
    },

    startPvpRematch(): boolean {
      if (!matchInfo || matchInfo.mode !== "pvp" || pvpRole !== "host" || !state || !state.over) {
        return false;
      }
      clearTimers();
      pvpMatchId += 1;
      paused = false;
      aiPendingWhilePaused = false;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      combatLog = [];
      floatingFx = [];
      unitAnimations = [];
      structureFx = [];
      attackFx = [];
      result = null;
      rewardsSummary = [];
      recordedResult = false;
      pendingMulliganIndices = null;
      mulliganSubmitted = false;
      pendingHeroChoice = null;
      heroSubmitted = false;
      clearHeroTimers();
      pendingPvpSteps = [];
      remoteWireQueue = [];
      stats = { minionsPlayed: 0, spellsPlayed: 0, powersUsed: 0, heroDamageDealt: 0 };

      const deckIds = progression.getDeckIds(matchInfo.faction);
      state = createGame({
        playerRace: matchInfo.faction,
        playerHeroId: matchInfo.heroId,
        playerDeckIds: deckIds,
        aiRace: lastOpponentOpts?.race,
        aiHeroId: lastOpponentOpts?.heroId,
        aiDeckIds: lastOpponentOpts?.deckIds,
        difficulty: matchInfo.difficulty,
        tutorialPhase: undefined,
        pvp: true,
        rng,
      });

      phase = state.over ? "over" : state.openingPhase === "heroSelect" ? "heroSelect" : state.openingPhase === "mulligan" ? "mulligan" : "player";
      audio.setContext("combat");
      audio.setAmbience(hourToAmbiencePeriod(state.hour), state.player.race);
      processEvents(drainEvents(state));
      publishPvpSnapshot(null, { kind: "rematch", detail: String(pvpMatchId) });
      emit();
      return true;
    },

    setPaused(nextPaused: boolean): void {
      if (paused === nextPaused) return;
      paused = nextPaused;
      if (!paused && aiPendingWhilePaused && phase === "ai-thinking" && state && !state.over) {
        executeAiTurnNow();
        return;
      }
      emit();
    },

    resetMatch(): void {
      clearTimers();
      matchInfo = null;
      state = null;
      phase = "idle";
      paused = false;
      aiPendingWhilePaused = false;
      pvpRole = null;
      pvpVersion = 0;
      publishPvpCb = null;
      sendIntentCb = null;
      lastAuthAudioHour = null;
      selectedAttackerUid = null;
      heroPowerTargeting = false;
      combatLog = [];
      floatingFx = [];
      unitAnimations = [];
      structureFx = [];
      attackFx = [];
      displayState = null;
      opponentReveal = null;
      animating = false;
      pendingPvpSteps = [];
      remoteWireQueue = [];
      pendingMulliganIndices = null;
      mulliganSubmitted = false;
      pendingHeroChoice = null;
      heroSubmitted = false;
      clearHeroTimers();
      pendingGameOver = null;
      result = null;
      rewardsSummary = [];
      recordedResult = false;
      emit();
    },
  };
}

export const battleController = createBattleController();
export type BattleController = ReturnType<typeof createBattleController>;
