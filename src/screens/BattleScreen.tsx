import { Astrolabe } from "@components/Astrolabe";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { canAfford, cardPrice, hasReadyAttacker, heroOf, isCoinCard, isMidnightWindow, midnightNextTurnWarning, padHour, phaseName, targetActionEligible, type MinionInstance } from "@engine/index";
import type { CardDef } from "@factions/types";
import { getArenaIntroForFaction, type ArenaIntroDef } from "@animations/arenaIntro";
import { editorialService } from "@editorial/service";
import { ArenaIntroVideo } from "@components/ArenaIntroVideo";
import { ArenaStage25D } from "@components/ArenaStage25D";
import { AttackVfxLayer } from "@components/AttackVfxLayer";
import { ArcaneCard } from "@components/ArcaneCard";
import { Button } from "@components/Button";
import { CardInspectModal } from "@components/CardInspectModal";
import { Modal } from "@components/Modal";
import { pvpController } from "@multiplayer/pvp";
import { audioService } from "@services/audio";
import { tutorialCoachStep } from "@services/tutorialCoach";
import { battleController, type FloatingFxItem, type StructureFxItem, type UnitAnimationItem } from "@services/battle";
import { navigationService } from "@services/navigation";
import { toastService } from "@services/toast";
import { visualPrefsService } from "@services/visualPrefs";
import { victoryTitle } from "@services/victory";
import type { StructureState } from "@engine/types";

function renderFxBadges(items: FloatingFxItem[]) {
  return items.map((fx) => (
    <span key={fx.id} className={`g5c-fx-badge g5c-fx-badge--${fx.tone}`}>
      {fx.text}
    </span>
  ));
}

function UnitCard({
  minion,
  side,
  isSelected,
  isTargetable,
  fxItems,
  animKind,
  attackPhase,
  onClick,
  onInspect,
}: {
  minion: MinionInstance;
  side: "ally" | "enemy";
  isSelected: boolean;
  isTargetable: boolean;
  fxItems: FloatingFxItem[];
  animKind?: UnitAnimationItem["kind"] | null;
  attackPhase?: boolean;
  onClick: () => void;
  onInspect: () => void;
}) {
  const displayName = editorialService.getUnitDisplayName(minion);
  const imgSrc = editorialService.getUnitArtPath(minion);

  return (
    <div
      role="button"
      tabIndex={0}
      data-board-side={side}
      data-unit-uid={minion.uid}
      data-can-attack={minion.canAttack ? "true" : "false"}
      data-taunt={minion.taunt ? "true" : "false"}
      data-anim={animKind ?? undefined}
      className={[
        "g5c-unit",
        side === "ally" && attackPhase && minion.canAttack ? "can-attack" : "",
        isSelected ? "is-selected" : "",
        isTargetable ? "is-targetable" : "",
        minion.taunt ? "is-taunt" : "",
        animKind === "attack" ? "is-attacking" : "",
        animKind === "counter" ? "is-countering" : "",
        animKind === "battlecry" || animKind === "ability" ? "is-casting" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onInspect();
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      title={`${displayName} — ATK ${minion.atk} / DEF ${minion.def} / VIDA ${minion.hp} · Clique direito ou ? para detalhes`}
    >
      {renderFxBadges(fxItems)}
      {side === "ally" && attackPhase && minion.canAttack && (
        <span className="g5c-can-attack-badge" aria-hidden="true">⚔</span>
      )}
      <button
        type="button"
        className="g5c-inspect-btn g5c-unit-inspect"
        aria-label={`Detalhes de ${displayName}`}
        title={`Detalhes de ${displayName}`}
        onClick={(e) => {
          e.stopPropagation();
          onInspect();
        }}
      >
        ?
      </button>
      <div aria-hidden="true" className="imperial-jewel" />
      <div className="g5c-unit-art">
        <img src={imgSrc} alt={displayName} />
        <div className="g5c-unit-tags">
          {minion.taunt && <span className="g5c-unit-tag g5c-unit-tag--taunt">🛡 Provocação</span>}
          {minion.spellImmune && <span className="g5c-unit-tag">✦</span>}
          {minion.moonBuffed && <span className="g5c-unit-tag">🌕</span>}
        </div>
      </div>

      <div className="g5c-unit-name" title="Ver detalhes" onClick={(e) => { e.stopPropagation(); onInspect(); }}>{displayName}</div>

      <div className="g5c-unit-stats">
        <span title="Ataque" className="g5c-stat-pill g5c-stat-pill--atk">{minion.atk}</span>
        <span title="Defesa" className={`g5c-stat-pill g5c-stat-pill--def${fxItems.some((f) => f.tone === "damage") ? " is-dropping" : ""}`}>{minion.def}</span>
        <span title="Vida" className={`g5c-stat-pill g5c-stat-pill--hp${fxItems.some((f) => f.tone === "damage") ? " is-dropping" : ""}`}>{minion.hp}</span>
      </div>
    </div>
  );
}

function StructureCard({
  structure,
  side,
  fx,
}: {
  structure: StructureState;
  side: "ally" | "enemy";
  fx?: StructureFxItem | null;
}) {
  const art = { tower: "art-struct-torre", forge: "art-struct-forja", ballista: "art-struct-balista" }[structure.kind];
  const icon = { tower: "ᛟ", forge: "⚒", ballista: "➶" }[structure.kind];
  const effect = {
    tower: "2 de dano a todos os capangas inimigos ao encerrar o turno.",
    forge: "+2 de escudo à heroína e −1 de ATK nos capangas inimigos ao encerrar o turno.",
    ballista: "2 de dano a um capanga inimigo aleatório ao encerrar o turno.",
  }[structure.kind];
  return (
    <div
      className={[
        "g5c-structure-slot",
        "g5c-structure-card",
        `g5c-structure-card--${structure.kind}`,
        fx ? `is-${fx.phase === "summon" ? "summoning" : "activating"}-${structure.kind}` : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-structure-side={side}
      data-structure-kind={structure.kind}
      data-structure-fx={fx ? `${fx.phase}-${structure.kind}` : undefined}
      title={`${structure.name} — Durabilidade ${structure.durability}/${structure.maxDurability}. ${effect}`}
    >
      <strong className="g5c-structure-name">
        <span className="g5c-structure-icon" aria-hidden="true">{icon}</span> {structure.name}
      </strong>
      <div className="g5c-structure-art">
        <img src={`/assets/extracted/cards/${art}.webp`} alt={structure.name} />
        {fx && <span className={`g5c-structure-fx-overlay g5c-structure-fx-overlay--${structure.kind}`} aria-hidden="true" />}
      </div>
      <span className="g5c-structure-effect">{effect}</span>
      <span className="g5c-structure-crystals" aria-label={`Durabilidade ${structure.durability} de ${structure.maxDurability}`}>
        {Array.from({ length: structure.maxDurability }, (_, i) => (
          <span key={i} className={i < structure.durability ? "g5c-crystal is-full" : "g5c-crystal is-empty"} aria-hidden="true">
            {i < structure.durability ? "◆" : "◇"}
          </span>
        ))}
        <small>{structure.durability}/{structure.maxDurability}</small>
      </span>
    </div>
  );
}

/** Efeito da ativação sobre a raia atingida: laser fino da Torre varrendo
    esquerda→direita sobre os capangas, brasas da Forja, virote da Balista. */
function StructureLaneFx({ fx }: { fx: StructureFxItem }) {
  if (fx.kind === "tower") {
    return (
      <div className="g5c-tower-laser" data-testid="tower-laser" aria-hidden="true">
        <span className="g5c-tower-laser-beam" />
        <span className="g5c-tower-laser-head" />
      </div>
    );
  }
  if (fx.kind === "forge") {
    return <div className="g5c-forge-embers" data-testid="forge-embers" aria-hidden="true" />;
  }
  return <div className="g5c-ballista-bolt" data-testid="ballista-bolt" aria-hidden="true" />;
}

export function BattleScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const battle = useSyncExternalStore(battleController.subscribe, battleController.getSnapshot);
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const vfxQuality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const [inspectedCard, setInspectedCard] = useState<CardDef | null>(null);
  // Carta da mão aberta em preview: clique NUNCA joga direto, só confirmação.
  const [handPreview, setHandPreview] = useState<{ index: number; cardId: string } | null>(null);
  const [heroPowerPreview, setHeroPowerPreview] = useState(false);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [heroNow, setHeroNow] = useState(() => Date.now());
  const [mulliganSelection, setMulliganSelection] = useState<{ key: string; indices: number[] }>({
    key: "",
    indices: [],
  });
  // Tutorial (Ricardo, 2026-12-19): cada etapa exige apertar Avançar.
  const [tutorialAcked, setTutorialAcked] = useState<string | null>(null);
  const [tutorialFollowUp, setTutorialFollowUp] = useState(false);
  const [tutorialSeenKey, setTutorialSeenKey] = useState<string | null>(null);
  const [activeIntro, setActiveIntro] = useState<ArenaIntroDef | null>(() =>
    battle.state ? getArenaIntroForFaction(battle.state.player.race) : null,
  );
  const [hudRevealed, setHudRevealed] = useState<boolean>(() =>
    !(battle.state && getArenaIntroForFaction(battle.state.player.race)),
  );
  const handleRevealHud = useCallback(() => setHudRevealed(true), []);
  const handleIntroComplete = useCallback(() => {
    setHudRevealed(true);
    setActiveIntro(null);
  }, []);
  const clockRef = useRef<HTMLDivElement | null>(null);

  function inspectMinion(m: MinionInstance) {
    const base = editorialService.getCardPresentation(m.defId);
    if (base) {
      // Atributos atuais em campo (buffs/dano), não os impressos na carta.
      setInspectedCard({ ...base, atk: m.atk, def: m.def, hp: m.hp });
      return;
    }
    const notes = [
      m.taunt ? "Provocação." : "",
      m.spellImmune ? "Imune a feitiços." : "",
      m.moonBuffed ? "Fortalecido pelo ciclo noturno." : "",
    ]
      .filter(Boolean)
      .join(" ");
    setInspectedCard({
      id: m.defId,
      race: m.race,
      kind: "minion",
      name: editorialService.getUnitDisplayName(m),
      cost: m.cost,
      atk: m.atk,
      def: m.def,
      hp: m.hp,
      text: notes || "Unidade invocada em combate.",
      artPath: editorialService.getUnitArtPath(m),
    });
  }

  const state = battle.state;
  const currentHour = state?.hour ?? 6;

  // Ordem da abertura (Ricardo, 2026-12-23): animação de entrada termina
  // ou é pulada → seleção simultânea de heróis → cartas/mulligan. Nenhum
  // modal da abertura pode tapar a animação do PV.
  const introDone = !activeIntro && hudRevealed;
  useEffect(() => {
    if (introDone && battle.phase === "heroSelect") battleController.beginHeroSelection();
  }, [introDone, battle.phase]);
  useEffect(() => {
    if (battle.phase !== "heroSelect" || !battle.heroDeadline) return;
    setHeroNow(Date.now());
    const t = setInterval(() => setHeroNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [battle.phase, battle.heroDeadline]);
  useEffect(() => {
    if (battle.phase === "heroSelect" && battle.defaultHeroId && !battle.heroOptions.includes(selectedHeroId ?? "")) {
      setSelectedHeroId(battle.defaultHeroId);
    }
  }, [battle.phase, battle.defaultHeroId, battle.heroOptions, selectedHeroId]);

  useEffect(() => {
    const el = clockRef.current;
    if (!el || vfxQuality === "off") return;
    gsap.fromTo(
      el,
      { scale: 1.08, filter: "brightness(1.3)" },
      { scale: 1, filter: "brightness(1)", duration: 0.45, ease: "power2.out", clearProps: "transform,filter" },
    );
  }, [currentHour, vfxQuality]);

  if (!state) return null;

  const playerHero = editorialService.getHeroPresentationDef(state.player.heroId) ?? heroOf(state.player);
  const aiHero = editorialService.getHeroPresentationDef(state.ai.heroId) ?? heroOf(state.ai);
  const pt = state.pendingTarget;
  const heroPowerUsesTarget =
    playerHero.power === "sacrifice" ||
    playerHero.power === "draculaDrain" ||
    playerHero.power === "lunaAmbush";

  const isPlayerTurn = battle.phase === "player" && !state.over && !battle.animating;
  const inAttackPhase = isPlayerTurn && battle.turnPhase === "attacks";
  const midnightOn = isMidnightWindow(state);
  // Orc em campo às 21h: aviso visível e persistente da meia-noite.
  const midnightNext = midnightNextTurnWarning(state);
  // Provocação primeiro; herói só sem defensores (ou bypass ativo).
  const enemyTaunts = state.ai.board.filter((m) => m.taunt);
  const bypassActive = state.player.bypassMinionsTurn === state.turnStamp;

  const enemyHeroAttackable =
    inAttackPhase &&
    battle.selectedAttackerUid !== null &&
    !pt &&
    !battle.heroPowerTargeting &&
    (state.ai.board.length === 0 || bypassActive);

  const inHeroSelect =
    introDone && battle.phase === "heroSelect" && state.openingPhase === "heroSelect" && !state.tutorial;
  const heroSecondsLeft = battle.heroDeadline
    ? Math.max(0, Math.ceil((battle.heroDeadline - heroNow) / 1000))
    : null;
  const inMulligan =
    introDone && battle.phase === "mulligan" && state.openingPhase === "mulligan" && !state.tutorial;
  const mulliganKey = inMulligan
    ? `${battle.matchInfo?.mode ?? "match"}:${state.player.hand.map((card) => card.id).join(",")}:${state.ai.hand.length}`
    : "";
  const selectedMulliganIndices =
    mulliganSelection.key === mulliganKey ? mulliganSelection.indices : [];
  const toggleMulliganCard = (index: number) => {
    if (battle.mulliganWaiting) return;
    setMulliganSelection((current) => {
      const indices = current.key === mulliganKey ? current.indices : [];
      return {
        key: mulliganKey,
        indices: indices.includes(index)
          ? indices.filter((item) => item !== index)
          : [...indices, index].sort((a, b) => a - b),
      };
    });
  };

  const contextualPrompt = inHeroSelect
    ? battle.heroWaiting
      ? "Herói confirmado. Aguardando o oponente escolher..."
      : `Escolha seu herói contra ${editorialService.getFactionLabel(state.ai.race)}.`
    : inMulligan
    ? battle.mulliganWaiting
      ? "Mulligan confirmado. Aguardando o oponente confirmar..."
      : "Mulligan inicial: escolha as cartas que quer trocar e confirme."
    : pt
    ? `${editorialService.translateCombatText(pt.label)}: ${editorialService.translateCombatText(pt.hint || "Clique em um capanga válido.")}`
    : battle.heroPowerTargeting
      ? `Alvo de ${playerHero.powerName}: clique no capanga desejado.`
      : battle.selectedAttackerUid !== null
        ? enemyTaunts.length && !bypassActive
          ? "Atacante selecionado: Provocação em campo — clique no capanga com 🛡."
          : state.ai.board.length > 0 && !bypassActive
            ? "Atacante selecionado: clique num capanga inimigo (defensores protegem o herói)."
            : "Atacante selecionado: clique num capanga inimigo ou no herói adversário."
        : inAttackPhase
          ? hasReadyAttacker(state, "player")
            ? "Fase de ataque: escolha um capanga e seu alvo. Atacar e passar resolve os restantes."
            : "Sem capangas prontos. Clique em Passar turno."
          : battle.phase === "ai-thinking"
          ? battle.paused
            ? "Partida pausada aguardando retomada..."
            : "Turno do adversário em andamento..."
          : battle.phase === "remote-waiting"
            ? "Aguardando jogada do oponente na sala PvP..."
            : null;

  const previewCard =
    handPreview && state.player.hand[handPreview.index]?.id === handPreview.cardId
      ? state.player.hand[handPreview.index]
      : null;
  const previewPresented = previewCard
    ? editorialService.getCardPresentation(previewCard) ?? previewCard
    : null;
  const previewBoardFull =
    previewCard?.kind === "minion" &&
    state.player.board.length >= 4;
  const previewBlockReason = !previewCard
    ? null
    : state.over
      ? "A partida terminou."
      : inMulligan
        ? "Confirme o mulligan inicial antes de jogar."
        : !isPlayerTurn
          ? "Aguarde o seu turno para jogar esta carta."
        : inAttackPhase
          ? "Fase de ataque: cartas travadas até o próximo turno."
          : pt
          ? "Escolha primeiro o alvo do efeito pendente."
          : !canAfford(state.player, previewCard, state)
            ? `Elixir insuficiente: custa ${cardPrice(state, state.player, previewCard)}, você tem ${state.player.elixir}.`
            : previewBoardFull
              ? "Campo cheio (máximo 4 capangas)."
              : null;

  const arenaFx = battle.floatingFx.filter((f) => f.target === "arena");
  const tutorialStep = state.tutorial
    ? tutorialCoachStep({
        phase: state.tutorialPhase,
        aiThinking: battle.phase === "ai-thinking",
        attackPhase: inAttackPhase,
        boardEmpty: state.player.board.length === 0,
        hour: state.hour,
        turnCount: state.turnCount,
        playerTurns: state.player.turnsTaken,
        playerBoard: state.player.board.length,
        enemyBoard: state.ai.board.length,
        handIds: state.player.hand.map((c) => c.id),
        playerBoardIds: state.player.board.map((m) => m.defId),
        elixir: state.player.elixir,
        heroPowerUsed: state.player.heroPowerUsed,
        hasStructure: Boolean(state.player.structure),
        structureName: state.player.structure?.name,
        structureDurability: state.player.structure?.durability,
        structureMaxDurability: state.player.structure?.maxDurability,
      })
    : null;
  const tutorialKey = tutorialStep ? `${state.tutorialPhase}:${tutorialStep.message}` : null;
  if (tutorialKey !== tutorialSeenKey) {
    setTutorialSeenKey(tutorialKey);
    setTutorialFollowUp(false);
    setTutorialAcked(null);
  }
  const tutorialDisplayed = tutorialFollowUp && tutorialStep?.followUp ? tutorialStep.followUp : tutorialStep;
  const tutorialCoach = tutorialDisplayed && tutorialAcked !== tutorialDisplayed.message ? tutorialDisplayed.message : null;
  const tutorialHighlightId = tutorialDisplayed?.highlightCardId ?? null;
  const tutorialHighlightTarget = tutorialCoach ? tutorialDisplayed?.highlightTarget ?? null : null;
  const advanceTutorial = () => {
    if (!tutorialStep || !tutorialDisplayed) return;
    if (!tutorialFollowUp && tutorialStep.followUp) setTutorialFollowUp(true);
    else setTutorialAcked(tutorialDisplayed.message);
  };
  const enemyHeroFx = battle.floatingFx.filter((f) => f.target === "enemy-hero");
  const playerHeroFx = battle.floatingFx.filter((f) => f.target === "player-hero");
  // Estruturas anãs: animação na carta do dono + efeito na raia atingida.
  const structureFxFor = (owner: "ally" | "enemy") =>
    battle.structureFx.filter((f) => f.owner === owner).at(-1) ?? null;
  const laneFxFor = (lane: "ally" | "enemy") =>
    battle.structureFx
      .filter((f) => f.phase === "activate" && f.owner !== lane)
      .at(-1) ?? null;
  const allyStructureFx = structureFxFor("ally");
  const enemyStructureFx = structureFxFor("enemy");
  const heroSummonClass = (fx: StructureFxItem | null) =>
    fx?.phase === "summon" ? ` is-hero-summon-${fx.kind}` : "";

  return (
    <div
      className={`g5c-battle-shell ${!hudRevealed ? "is-intro-active" : ""}`.trim()}
      data-screen="match"
    >
        <ArenaStage25D
          hour={state.hour}
          faction={state.player.race}
          burstNonce={battle.burstNonce}
          burstKind={battle.burstKind}
        />
        {activeIntro && (
          <ArenaIntroVideo
            intro={activeIntro}
            faction={state.player.race}
            onRevealHud={handleRevealHud}
            onComplete={handleIntroComplete}
          />
        )}
        <AttackVfxLayer strikes={battle.attackFx} />

      {/* 1. Área Superior / Adversário */}
      <header className="g5c-battle-top">
        <div
          className={`g5c-enemy-plate ${enemyHeroAttackable ? "is-targetable" : ""}`.trim()}
          role={enemyHeroAttackable ? "button" : undefined}
          tabIndex={enemyHeroAttackable ? 0 : undefined}
          data-testid="enemy-hero-plate"
          onClick={() => {
            if (enemyHeroAttackable) battleController.attackEnemyHero();
          }}
        >
          <div className={`g5c-hero-avatar-ring${heroSummonClass(enemyStructureFx)}`} data-hero-avatar="enemy">
            {renderFxBadges(enemyHeroFx)}
            {state.openingPhase === "heroSelect" ? (
              <span className="crest-portrait" data-hero="hidden" aria-label="Herói do oponente oculto">?</span>
            ) : (
              <span className="crest-portrait" data-hero={state.ai.heroId}><img className="g5c-hero-avatar-img" src={aiHero.img} alt={aiHero.name} /></span>
            )}
          </div>
          <div className="g5c-hero-vitals">
            <div className="g5c-hero-name-row">
              {state.openingPhase === "heroSelect" ? (
                <><span>Herói oculto</span><small>{editorialService.getFactionLabel(state.ai.race)}</small></>
              ) : (
                <><span>{aiHero.name.split(",")[0]}</span><small>{aiHero.name.includes(",") && <span className="hud-separator">, </span>}{[aiHero.name.split(",").slice(1).join(",").trim(), editorialService.getFactionLabel(state.ai.race)].filter(Boolean).join(" · ")}</small></>
              )}
              
            </div>
            <div className="g5c-hp-bar">
              <div
                className="g5c-hp-fill"
                style={{ width: `${Math.max(0, Math.min(100, (state.ai.hp / state.ai.maxHp) * 100))}%` }}
              />
              <span className="g5c-hp-label" data-testid="enemy-hero-hp">
                {state.ai.hp}/{state.ai.maxHp}
                {state.ai.shield > 0 ? ` (+${state.ai.shield}🛡)` : ""}
              </span>
            </div>
          </div>
          <div className="g5c-enemy-stats">
            <span title="Elixir do adversário">◆ {state.ai.elixir}</span>
            {/* Mão do oponente virada: só a quantidade (Ricardo, 2026-12-19) */}
            <span className="g5c-enemy-hand-backs" data-testid="enemy-hand-backs" title={`Cartas na mão do adversário: ${state.ai.hand.length}`} aria-label={`Mão do adversário: ${state.ai.hand.length} cartas viradas`}>
              {Array.from({ length: Math.min(state.ai.hand.length, 8) }, (_, i) => (
                <span key={i} className="g5c-card-back g5c-card-back--hand" aria-hidden="true">✧</span>
              ))}
              <strong>{state.ai.hand.length}</strong>
            </span>
            {/* Deck do oponente virado pra ele: só a quantidade */}
            <span className="g5c-enemy-deck" data-testid="enemy-deck" title={`Cartas no deck do adversário: ${state.ai.deck.length}`} aria-label={`Deck do adversário: ${state.ai.deck.length} cartas`}>
              <span className="g5c-card-back g5c-card-back--deck" aria-hidden="true">✧</span>
              <strong>{state.ai.deck.length}</strong>
            </span>
          </div>
        </div>

        <div
          ref={clockRef}
          className={`g5c-clock-hud ${midnightOn ? "is-midnight" : ""} ${tutorialHighlightTarget === "clock" ? "is-tutorial-circled" : ""}`.trim()}
          data-tutorial-circled={tutorialHighlightTarget === "clock" ? "clock" : undefined}
          data-testid="battle-clock"
        >
          <span className="imperial-time">Dia {state.day}<span className="hud-separator"> · </span></span>
          <Astrolabe hour={currentHour} />
          <span className="imperial-phase"><strong>{padHour(state.hour)}</strong>{phaseName(state.hour)}</span>
          {midnightNext ? (
            <span className="next-watch is-midnight-warning" data-testid="midnight-next-turn-warning" role="alert">
              🌕 Meia-noite no próximo turno — Orcs despertam!
            </span>
          ) : (
            <span className="next-watch">✧ Próximo · {padHour(state.hour + 3)} — {phaseName(state.hour + 3)}</span>
          )}
        </div>

        <div className="g5c-battle-controls">
          <button
            type="button"
            className="g5c-pill-btn"
            onClick={() => audioService.toggleMute()}
            aria-pressed={audioSnap.prefs.muted}
          >
            {audioSnap.prefs.muted ? "🔇" : "🔊"}
          </button>
          <button
            type="button"
            className="g5c-pill-btn is-active"
            data-testid="battle-open-pause"
            onClick={() => navigationService.togglePause(true)}
          >
            ⏸ Pausa (Esc)
          </button>
        </div>
      </header>

      {/* 2. Campo de Batalha Panorâmico 2.5D */}
      <main className="g5c-battle-arena">
        {/* Raia do Adversário */}
        <div className="g5c-lane-wrap" aria-label="Campo do adversário">
          {laneFxFor("enemy") && <StructureLaneFx fx={laneFxFor("enemy")!} />}
          <div className="g5c-lane">
            {state.ai.structure && <StructureCard structure={state.ai.structure} side="enemy" fx={enemyStructureFx} />}
            {state.ai.board.length === 0 && !state.ai.structure ? (
              <div className="g5c-lane-empty">Campo adversário vazio</div>
            ) : (
              state.ai.board.map((m) => {
                const targetable = Boolean(
                  isPlayerTurn &&
                    ((pt && pt.side === "enemy" && targetActionEligible(pt, m, state.ai)) ||
                      (battle.heroPowerTargeting && playerHero.power === "draculaDrain") ||
                      (inAttackPhase &&
                        battle.selectedAttackerUid !== null &&
                        !pt &&
                        !battle.heroPowerTargeting &&
                        (bypassActive || enemyTaunts.length === 0 || m.taunt))),
                );
                return (
                  <UnitCard attackPhase={inAttackPhase}
                    key={m.uid}
                    minion={m}
                    side="enemy"
                    isSelected={false}
                    isTargetable={targetable}
                    fxItems={battle.floatingFx.filter((f) => f.target === "minion" && f.uid === m.uid)}
                    animKind={battle.unitAnimations.filter((a) => a.uid === m.uid).at(-1)?.kind ?? null}
                    onClick={() => targetable ? battleController.selectTargetMinion("enemy", m.uid) : inspectMinion(m)}
                    onInspect={() => inspectMinion(m)}
                  />
                );
              })
            )}
          </div>
        </div>

        {arenaFx.length > 0 && (
          <div className="g5c-arena-fx" aria-live="polite" style={{ pointerEvents: "none" }}>
            {renderFxBadges(arenaFx)}
          </div>
        )}
        {(tutorialCoach || contextualPrompt) && (
          <div className="g5c-battle-banner" role="status" style={{ pointerEvents: tutorialCoach ? "auto" : "none" }}>
            <span>{tutorialCoach ?? contextualPrompt}</span>
            {tutorialCoach && (
              <Button size="sm" onClick={advanceTutorial} data-testid="tutorial-advance">
                Avançar
              </Button>
            )}
            {(battle.selectedAttackerUid !== null || battle.heroPowerTargeting) && (
              <Button size="sm" variant="ghost" onClick={() => battleController.cancelSelection()}>
                Cancelar
              </Button>
            )}
          </div>
        )}

        {/* Raia do Jogador */}
        <div className="g5c-lane-wrap" aria-label="Seu campo">
          {laneFxFor("ally") && <StructureLaneFx fx={laneFxFor("ally")!} />}
          <div className="g5c-lane">
            {state.player.structure && <StructureCard structure={state.player.structure} side="ally" fx={allyStructureFx} />}
            {state.player.board.length === 0 && !state.player.structure ? (
              <div className="g5c-lane-empty">Jogue uma carta da sua mão para invocar aqui</div>
            ) : (
              state.player.board.map((m) => {
                const targetable = Boolean(
                  isPlayerTurn &&
                    ((pt && pt.side === "ally" && targetActionEligible(pt, m, state.player)) ||
                      (battle.heroPowerTargeting &&
                        (playerHero.power === "sacrifice" || playerHero.power === "lunaAmbush"))),
                );
                return (
                  <UnitCard attackPhase={inAttackPhase}
                    key={m.uid}
                    minion={m}
                    side="ally"
                    isSelected={battle.selectedAttackerUid === m.uid}
                    isTargetable={targetable}
                    fxItems={battle.floatingFx.filter((f) => f.target === "minion" && f.uid === m.uid)}
                    animKind={battle.unitAnimations.filter((a) => a.uid === m.uid).at(-1)?.kind ?? null}
                    onClick={() => targetable || (inAttackPhase && m.canAttack && !pt && !battle.heroPowerTargeting) || battle.selectedAttackerUid === m.uid ? battleController.selectTargetMinion("ally", m.uid) : inspectMinion(m)}
                    onInspect={() => inspectMinion(m)}
                  />
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* 3. Doca Unificada do Jogador */}
      <footer className="g5c-battle-dock">
        <div className="g5c-dock-player">
          <div className={`g5c-hero-avatar-ring${heroSummonClass(allyStructureFx)}`} data-hero-avatar="ally">
            {renderFxBadges(playerHeroFx)}
            {state.openingPhase === "heroSelect" && !state.player.heroChoiceDone ? (
              <span className="crest-portrait" data-hero="choosing" aria-label="Escolha seu herói">?</span>
            ) : (
              <span className="crest-portrait" data-hero={state.player.heroId}><img className="g5c-hero-avatar-img" src={playerHero.img} alt={playerHero.name} /></span>
            )}
          </div>
          <div className="g5c-hero-vitals">
            <div className="g5c-hero-name-row">
              {state.openingPhase === "heroSelect" && !state.player.heroChoiceDone ? (
                <><span>Escolha seu herói</span><small>{editorialService.getFactionLabel(state.player.race)}</small></>
              ) : (
                <><span>{playerHero.name.split(",")[0]}</span><small>{playerHero.name.includes(",") && <span className="hud-separator">, </span>}{[playerHero.name.split(",").slice(1).join(",").trim(), editorialService.getFactionLabel(state.player.race)].filter(Boolean).join(" · ")}</small></>
              )}
            </div>
            <div className="g5c-hp-bar">
              <div
                className="g5c-hp-fill"
                style={{ width: `${Math.max(0, Math.min(100, (state.player.hp / state.player.maxHp) * 100))}%` }}
              />
              <span className="g5c-hp-label" data-testid="player-hero-hp">
                {state.player.hp}/{state.player.maxHp}
                {state.player.shield > 0 ? ` (+${state.player.shield}🛡)` : ""}
              </span>
            </div>
          </div>

          <div className={`g5c-elixir-pill ${tutorialHighlightTarget === "elixir" ? "is-tutorial-circled" : ""}`.trim()} data-testid="player-elixir" data-tutorial-circled={tutorialHighlightTarget === "elixir" ? "elixir" : undefined} title="Elixir disponível">
            <img src="/assets/ui/ui-elixir-flask.png" alt="" />
            <span>{state.player.elixir}</span>
          </div>

          <button
            type="button"
            data-testid="hero-power-btn"
            data-tutorial-circled={tutorialHighlightTarget === "heroPower" ? "heroPower" : undefined}
            className={[
              "g5c-power-btn",
              tutorialHighlightTarget === "heroPower" ? "is-tutorial-circled" : "",
              !inAttackPhase && !state.player.heroPowerUsed && state.player.elixir >= playerHero.powerCost && isPlayerTurn ? "is-ready" : "",
              battle.heroPowerTargeting ? "is-armed" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={!isPlayerTurn || inAttackPhase || state.player.heroPowerUsed || state.player.elixir < playerHero.powerCost}
            title={playerHero.powerText}
            onClick={() =>
              battle.heroPowerTargeting
                ? battleController.triggerHeroPower()
                : setHeroPowerPreview(true)
            }
          >
            <strong style={{ color: "var(--gold-highlight)" }}>
              {playerHero.powerName.split("—")[0]?.trim()} · {playerHero.powerCost}💧
            </strong>
            <span style={{ opacity: 0.85 }}>
              {inAttackPhase
                ? "Travado na fase de ataque"
                : state.player.heroPowerUsed
                  ? "Usado neste turno"
                : battle.heroPowerTargeting
                  ? "Selecione alvo"
                    : heroPowerUsesTarget
                      ? "Ativar (escolher alvo)"
                      : "Ativar Poder"}
            </span>
          </button>
        </div>

        <div className="g5c-hand-strip" aria-label="Sua mão de cartas">
          {state.player.hand.map((card, idx) => {
            const presented = editorialService.getCardPresentation(card) ?? card;
            const affordable = canAfford(state.player, card, state);
            const boardFull =
              card.kind === "minion" &&
              state.player.board.length >= 4;
            const playable = isPlayerTurn && !inAttackPhase && affordable && !boardFull && !pt;
            return (
              <div
                key={`${card.id}-${idx}`}
                style={{ transformOrigin: "50% 160%", rotate: (state.player.hand.length <= 6 ? (idx - (state.player.hand.length-1)/2)*3 : 0) + "deg" }}
                data-hand-card={card.id}
                data-playable={playable ? "true" : "false"}
                data-tutorial-target={tutorialHighlightId === card.id ? "true" : "false"}
                className={`g5c-hand-card ${playable ? "is-playable" : "is-cant-afford"} ${tutorialHighlightId === card.id ? "is-tutorial-target" : ""}`.trim()}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (playable) {
                    battleController.playHandCard(idx);
                  } else {
                    setHandPreview({ index: idx, cardId: card.id });
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setHandPreview({ index: idx, cardId: card.id });
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (playable) {
                      battleController.playHandCard(idx);
                    } else {
                      setHandPreview({ index: idx, cardId: card.id });
                    }
                  }
                }}
                title={
                  playable
                    ? `${presented.name} — Clique para jogar · Botão direito ou ? para ver detalhes`
                    : `${presented.name} — Clique para ver o motivo ou detalhes`
                }
              >
                <div className="g5c-hand-card-art">
                  <img
                    src={presented.artPath ?? `/previa/art/race-${card.race}.webp`}
                    alt={presented.name}
                  />
                  <span className="g5c-card-cost">{cardPrice(state, state.player, card)}</span>
                </div>
                <div className="g5c-hand-card-name" title="Ver detalhes" onClick={(e) => { e.stopPropagation(); setHandPreview({ index: idx, cardId: card.id }); }}>{presented.name}</div>
                {(presented.text || card.text) && (
                  <div className="g5c-hand-card-effect">{presented.text || card.text}</div>
                )}
                <div className="g5c-hand-card-foot">
                  <span>
                    {card.kind === "minion"
                      ? `${card.atk ?? 0}/${card.def ?? 0}/${card.hp ?? 0}`
                      : "Feitiço"}
                  </span>
                  <button
                    type="button"
                    className="g5c-inspect-btn"
                    aria-label={`Detalhes de ${presented.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHandPreview({ index: idx, cardId: card.id });
                    }}
                  >
                    ?
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="g5c-dock-turn">
          <div className="g5c-deck-meta">
            Deck {state.player.deck.length} · Resgatadas {state.player.cardsRescued}/30
          </div>
          <button
            type="button"
            data-testid="battle-end-turn"
            data-tutorial-circled={tutorialHighlightTarget === "endTurn" ? "endTurn" : undefined}
            className={`g5c-turn-btn ${!isPlayerTurn ? "is-waiting" : ""} ${tutorialHighlightTarget === "endTurn" ? "is-tutorial-circled" : ""}`.trim()}
            disabled={!isPlayerTurn}
            onClick={() => battleController.passTurn()}
          >
            <img src="/assets/ui/ui-hourglass-icon.png" alt="" />
            <span className="g5c-turn-label">
              {inAttackPhase ? (
                <strong>{state && hasReadyAttacker(state, "player") ? "Atacar e passar" : "Passar turno"}</strong>
              ) : isPlayerTurn ? (
                <>
                  <strong>Fase de ataques</strong>
                  <small className="g5c-turn-sub">Encerrar cartas e poderes</small>
                </>
              ) : (
                <strong>
                  {battle.phase === "heroSelect"
                    ? "Escolha de heróis"
                    : battle.phase === "mulligan"
                      ? "Mulligan inicial"
                    : battle.phase === "remote-waiting"
                      ? "Vez do Oponente"
                      : "Vez da IA..."}
                </strong>
              )}
            </span>
          </button>
        </div>
      </footer>

      {battle.opponentReveal && (
        <div className="g5c-opponent-reveal" data-testid="opponent-reveal" role="status" aria-label={`Oponente jogou ${battle.opponentReveal.card.name}`}>
          <span className="g5c-opponent-reveal-label">Oponente jogou</span>
          <ArcaneCard key={battle.opponentReveal.key} card={battle.opponentReveal.card} variant="tile" showEffect />
        </div>
      )}

      <Modal
        open={inHeroSelect}
        title="Escolha seu herói"
        className="g5c-mulligan-modal g5c-hero-select-modal"
        ornate
        sigil="✦"
      >
        <div data-testid="hero-select-modal">
          <p className="g5c-mulligan-status">
            Oponente: <strong>{editorialService.getFactionLabel(state.ai.race)}</strong>. Os dois
            escolhem ao mesmo tempo, sem ver o herói um do outro.
            {heroSecondsLeft !== null ? <> Tempo: <strong>{heroSecondsLeft}s</strong>.</> : null}
          </p>
          <div className="g5c-hero-select-grid" aria-label="Heróis disponíveis">
            {battle.heroOptions.map((heroId) => {
              const hero = editorialService.getHeroPresentationDef(heroId);
              if (!hero) return null;
              const selected = selectedHeroId === heroId;
              return (
                <button
                  key={heroId}
                  type="button"
                  className={`g5c-hero-select-card${selected ? " is-selected" : ""}`}
                  data-testid={`hero-option-${heroId}`}
                  aria-pressed={selected}
                  disabled={battle.heroWaiting}
                  onClick={() => setSelectedHeroId(heroId)}
                >
                  <img src={hero.img} alt={hero.name} />
                  <strong>{hero.name}</strong>
                  <span>{hero.passive}</span>
                  <span>{hero.powerName}: {hero.powerText}</span>
                  <span className="g5c-mulligan-badge">{selected ? "Selecionado" : "Escolher"}</span>
                </button>
              );
            })}
          </div>
          {battle.heroWaiting ? (
            <p className="g5c-mulligan-waiting" role="status">
              Herói confirmado. Aguardando o oponente escolher...
            </p>
          ) : (
            <div className="g5c-modal-actions">
              <Button
                variant="gold"
                data-testid="hero-select-confirm"
                disabled={!selectedHeroId}
                onClick={() => selectedHeroId && battleController.confirmHeroChoice(selectedHeroId)}
              >
                Confirmar herói
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={inMulligan}
        title="Mulligan inicial"
        className="g5c-mulligan-modal"
        ornate
        sigil="✦"
      >
        <div data-testid="mulligan-modal">
          <p className="g5c-mulligan-status">
            {state.player.isSecond ? (
              <>
                <strong>O oponente começa.</strong> Você joga em segundo com 4 cartas +{" "}
                <strong>Moeda</strong> extra.
              </>
            ) : (
              <>
                <strong>Você começa</strong> com 3 cartas. O oponente joga em segundo com 4 cartas +{" "}
                <strong>Moeda</strong> extra.
              </>
            )}
          </p>
          <p className="g5c-modal-copy g5c-mulligan-copy">
            Toque nas cartas que quer trocar. Você pode trocar qualquer quantidade uma única vez;
            as substitutas vêm aleatoriamente do deck restante.
            {state.player.isSecond ? " A Moeda fica na mão e não entra na troca." : ""}
          </p>

          <div className="g5c-mulligan-grid" aria-label="Cartas iniciais para mulligan">
            {state.player.hand.map((card, index) => {
              const presented = editorialService.getCardPresentation(card) ?? card;
              const coin = isCoinCard(card);
              const selected = selectedMulliganIndices.includes(index);
              return (
                <button
                  key={`${card.id}-${index}`}
                  type="button"
                  className={`g5c-mulligan-card${selected ? " is-selected" : ""}${coin ? " is-coin" : ""}`}
                  data-testid={`mulligan-card-${index}`}
                  data-card-id={card.id}
                  aria-pressed={coin ? undefined : selected}
                  aria-label={
                    coin
                      ? "Moeda: fica na mão, ganhe +1 de elixir no turno em que jogar"
                      : `${presented.name}: ${selected ? "marcada para trocar" : "manter"}`
                  }
                  disabled={coin || battle.mulliganWaiting}
                  onClick={() => toggleMulliganCard(index)}
                >
                  <ArcaneCard card={presented} variant="tile" showEffect />
                  <span className="g5c-mulligan-badge">
                    {coin ? "Moeda · fica" : selected ? "Trocar" : "Manter"}
                  </span>
                </button>
              );
            })}
          </div>

          {battle.mulliganWaiting ? (
            <p className="g5c-mulligan-waiting" role="status">
              Mulligan confirmado. Aguardando o oponente confirmar...
            </p>
          ) : (
            <div className="g5c-modal-actions">
              <Button
                variant="gold"
                data-testid="mulligan-confirm"
                onClick={() => battleController.confirmMulligan(selectedMulliganIndices)}
              >
                {selectedMulliganIndices.length === 0
                  ? "Manter mão e começar"
                  : `Confirmar troca de ${selectedMulliganIndices.length} ${
                      selectedMulliganIndices.length === 1 ? "carta" : "cartas"
                    }`}
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />

      <CardInspectModal
        card={previewPresented}
        onClose={() => setHandPreview(null)}
        action={
          previewCard && handPreview
            ? {
                label:
                  previewCard.kind === "minion"
                    ? `Jogar por ${cardPrice(state, state.player, previewCard)} de elixir`
                    : `Conjurar por ${cardPrice(state, state.player, previewCard)} de elixir`,
                disabled: Boolean(previewBlockReason),
                hint: previewBlockReason ?? undefined,
                onConfirm: () => {
                  if (battleController.playHandCard(handPreview.index)) {
                    setHandPreview(null);
                  }
                },
              }
            : null
        }
      />

      <Modal
        open={heroPowerPreview}
        title={playerHero.powerName}
        onClose={() => setHeroPowerPreview(false)}
      >
        <p className="g5c-modal-copy">{playerHero.powerText}</p>
        <p className="g5c-modal-copy">
          Custo: {playerHero.powerCost} de elixir
          {heroPowerUsesTarget ? " · Depois de ativar, clique no capanga alvo." : ""}
        </p>
        <div className="g5c-modal-actions">
          <Button variant="ghost" onClick={() => setHeroPowerPreview(false)}>
            Cancelar
          </Button>
          <Button
            variant="gold"
            data-testid="hero-power-confirm"
            onClick={() => {
              setHeroPowerPreview(false);
              battleController.triggerHeroPower();
            }}
          >
            Ativar poder
          </Button>
        </div>
      </Modal>

      <Modal
        open={battle.phase === "over"}
        title={victoryTitle(battle.result, state.player.race, state.ai.race)}
        ornate
        sigil={battle.result === "win" ? "♛" : "⚔"}
      >
        <p className="g5c-modal-copy">
          {battle.result === "win"
            ? "Seu exército prevaleceu sob o pulso do relógio."
            : battle.result === "draw"
              ? "Ambos os heróis tombaram no mesmo instante."
              : "Seu herói caiu em combate. Ajuste seu baralho e tente novamente."}
        </p>
        {battle.rewardsSummary.length > 0 && (
          <div className="g5c-modal-detail">
            {battle.rewardsSummary.map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        )}
        <div className="g5c-modal-actions">
          {battle.matchInfo && (
            <Button
              variant="gold"
              onClick={() => {
                if (battle.matchInfo?.mode === "pvp") {
                  void pvpController.requestRematch();
                  toastService.show("Revanche solicitada! Aguardando o adversário...", "info");
                  return;
                }
                battleController.startMatch(battle.matchInfo!);
              }}
            >
              Jogar Novamente
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              if (battle.matchInfo?.mode === "pvp") {
                void pvpController.leaveRoom();
              }
              battleController.resetMatch();
              navigationService.confirmAbandon();
            }}
          >
            Voltar ao Lobby
          </Button>
        </div>
      </Modal>
    </div>
  );
}
