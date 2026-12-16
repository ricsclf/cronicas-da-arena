import { Astrolabe } from "@components/Astrolabe";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { canAfford, heroOf, isMidnightWindow, midnightNextTurnWarning, padHour, phaseName, targetActionEligible, type MinionInstance } from "@engine/index";
import type { CardDef } from "@factions/types";
import { editorialService } from "@editorial/service";
import { ArenaStage25D } from "@components/ArenaStage25D";
import { Button } from "@components/Button";
import { CardInspectModal } from "@components/CardInspectModal";
import { Modal } from "@components/Modal";
import { pvpController } from "@multiplayer/pvp";
import { audioService } from "@services/audio";
import { battleController, type FloatingFxItem, type UnitAnimationItem } from "@services/battle";
import { navigationService } from "@services/navigation";
import { toastService } from "@services/toast";
import { visualPrefsService } from "@services/visualPrefs";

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
  onClick,
  onInspect,
}: {
  minion: MinionInstance;
  side: "ally" | "enemy";
  isSelected: boolean;
  isTargetable: boolean;
  fxItems: FloatingFxItem[];
  animKind?: UnitAnimationItem["kind"] | null;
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
        side === "ally" && minion.canAttack ? "can-attack" : "",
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
        <span title="Defesa" className="g5c-stat-pill g5c-stat-pill--def">{minion.def}</span>
        <span title="Vida" className="g5c-stat-pill g5c-stat-pill--hp">{minion.hp}</span>
      </div>
    </div>
  );
}

export function BattleScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const battle = useSyncExternalStore(battleController.subscribe, battleController.getSnapshot);
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const vfxQuality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const [logOpen, setLogOpen] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<CardDef | null>(null);
  // Carta da mão aberta em preview: clique NUNCA joga direto, só confirmação.
  const [handPreview, setHandPreview] = useState<{ index: number; cardId: string } | null>(null);
  const [heroPowerPreview, setHeroPowerPreview] = useState(false);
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

  const isPlayerTurn = battle.phase === "player" && !state.over;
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

  const contextualPrompt = pt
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
          ? "Fase de ataque: clique num capanga pronto e depois no alvo — ou passe o turno."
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
    (previewCard.bc === "infiltrate" ? state.ai.board.length >= 4 : state.player.board.length >= 4);
  const previewBlockReason = !previewCard
    ? null
    : state.over
      ? "A partida terminou."
      : !isPlayerTurn
        ? "Aguarde o seu turno para jogar esta carta."
        : inAttackPhase
          ? "Fase de ataque: cartas travadas até o próximo turno."
          : pt
          ? "Escolha primeiro o alvo do efeito pendente."
          : !canAfford(state.player, previewCard)
            ? `Elixir insuficiente: custa ${previewCard.cost}, você tem ${state.player.elixir}.`
            : previewBoardFull
              ? "Campo cheio (máximo 4 capangas)."
              : null;

  const arenaFx = battle.floatingFx.filter((f) => f.target === "arena");
  const tutorialCoach = state.tutorial
    ? battle.phase === "ai-thinking"
      ? "Turno do inimigo: observe."
      : inAttackPhase
        ? "Clique num capanga pronto, depois no alvo. A DEF absorve o dano antes da Vida. Ou passe o turno."
        : state.player.board.length === 0
          ? "Clique numa carta da mão e confirme para invocar."
          : "Jogue cartas se quiser. Depois, encerre o turno para a fase de ataque."
    : null;
  const enemyHeroFx = battle.floatingFx.filter((f) => f.target === "enemy-hero");
  const playerHeroFx = battle.floatingFx.filter((f) => f.target === "player-hero");

  return (
    <div className="g5c-battle-shell" data-screen="match">
        <ArenaStage25D
          hour={state.hour}
          faction={state.player.race}
          burstNonce={battle.burstNonce}
          burstKind={battle.burstKind}
        />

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
          <div className="g5c-hero-avatar-ring">
            {renderFxBadges(enemyHeroFx)}
            <span className="crest-banner" aria-hidden="true" data-faction={state.ai.race}>
              {{human:"✧",elf:"❧",vampire:"☾",werewolf:"ᛏ",dwarf:"ᛟ"}[state.ai.race]}
            </span>
            <span className="crest-portrait" data-hero={state.ai.heroId}><img className="g5c-hero-avatar-img" src={aiHero.img} alt={aiHero.name} /></span>
          </div>
          <div className="g5c-hero-vitals">
            <div className="g5c-hero-name-row">
              <span>{aiHero.name.split(",")[0]}</span><small>{aiHero.name.includes(",") && <span className="hud-separator">, </span>}{[aiHero.name.split(",").slice(1).join(",").trim(), editorialService.getFactionLabel(state.ai.race)].filter(Boolean).join(" · ")}</small>
              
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
            <span title="Cartas na mão do adversário">▥ {state.ai.hand.length}</span>
            <span title="Cartas no deck do adversário">▤ {state.ai.deck.length}</span>
          </div>
        </div>

        <div
          ref={clockRef}
          className={`g5c-clock-hud ${midnightOn ? "is-midnight" : ""}`.trim()}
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
            className={`g5c-pill-btn ${logOpen ? "is-active" : ""}`.trim()}
            data-testid="battle-log-toggle"
            onClick={() => setLogOpen((v) => !v)}
          >
            Log ({battle.combatLog.length})
          </button>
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
          {state.ai.structure && (
            <div className="g5c-structure-slot">
              <strong style={{ color: "var(--gold-highlight)" }}>{state.ai.structure.name}</strong>
              <span>Durabilidade: {state.ai.structure.durability}/{state.ai.structure.maxDurability}</span>
            </div>
          )}
          <div className="g5c-lane">
            {state.ai.board.length === 0 ? (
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
                  <UnitCard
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
          <div className="g5c-battle-banner" role="status" style={{ pointerEvents: "none" }}>
            <span>{tutorialCoach ?? contextualPrompt}</span>
            {(battle.selectedAttackerUid !== null || battle.heroPowerTargeting) && (
              <Button size="sm" variant="ghost" onClick={() => battleController.cancelSelection()}>
                Cancelar
              </Button>
            )}
          </div>
        )}

        {/* Raia do Jogador */}
        <div className="g5c-lane-wrap" aria-label="Seu campo">
          {state.player.structure && (
            <div className="g5c-structure-slot">
              <strong style={{ color: "var(--gold-highlight)" }}>{state.player.structure.name}</strong>
              <span>Durabilidade: {state.player.structure.durability}/{state.player.structure.maxDurability}</span>
            </div>
          )}
          <div className="g5c-lane">
            {state.player.board.length === 0 ? (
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
                  <UnitCard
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
          <div className="g5c-hero-avatar-ring">
            {renderFxBadges(playerHeroFx)}
            <span className="crest-banner" aria-hidden="true" data-faction={state.player.race}>
              {{human:"✧",elf:"❧",vampire:"☾",werewolf:"ᛏ",dwarf:"ᛟ"}[state.player.race]}
            </span>
            <span className="crest-portrait" data-hero={state.player.heroId}><img className="g5c-hero-avatar-img" src={playerHero.img} alt={playerHero.name} /></span>
          </div>
          <div className="g5c-hero-vitals">
            <div className="g5c-hero-name-row">
              <span>{playerHero.name.split(",")[0]}</span><small>{playerHero.name.includes(",") && <span className="hud-separator">, </span>}{[playerHero.name.split(",").slice(1).join(",").trim(), editorialService.getFactionLabel(state.player.race)].filter(Boolean).join(" · ")}</small>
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

          <div className="g5c-elixir-pill" data-testid="player-elixir" title="Elixir disponível">
            <img src="/assets/ui/ui-elixir-flask.png" alt="" />
            <span>{state.player.elixir}</span>
          </div>

          <button
            type="button"
            data-testid="hero-power-btn"
            className={[
              "g5c-power-btn",
              !state.player.heroPowerUsed && state.player.elixir >= playerHero.powerCost && isPlayerTurn ? "is-ready" : "",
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
            const affordable = canAfford(state.player, card);
            const boardFull =
              card.kind === "minion" &&
              (card.bc === "infiltrate" ? state.ai.board.length >= 4 : state.player.board.length >= 4);
            const playable = isPlayerTurn && !inAttackPhase && affordable && !boardFull && !pt;
            return (
              <div
                key={`${card.id}-${idx}`}
                style={{ transformOrigin: "50% 160%", rotate: (state.player.hand.length <= 6 ? (idx - (state.player.hand.length-1)/2)*3 : 0) + "deg" }}
                data-hand-card={card.id}
                data-playable={playable ? "true" : "false"}
                className={`g5c-hand-card ${playable ? "is-playable" : "is-cant-afford"}`.trim()}
                role="button"
                tabIndex={0}
                onClick={() => setHandPreview({ index: idx, cardId: card.id })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setHandPreview({ index: idx, cardId: card.id });
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setHandPreview({ index: idx, cardId: card.id });
                  }
                }}
                title={`${presented.name} — Clique para ver a carta e confirmar`}
              >
                <div className="g5c-hand-card-art">
                  <img
                    src={presented.artPath ?? `/previa/art/race-${card.race}.webp`}
                    alt={presented.name}
                  />
                  <span className="g5c-card-cost">{card.cost}</span>
                </div>
                <div className="g5c-hand-card-name" title="Ver detalhes" onClick={(e) => { e.stopPropagation(); setHandPreview({ index: idx, cardId: card.id }); }}>{presented.name}</div>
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
          <div style={{ fontSize: "0.78rem", color: "rgba(230,215,180,0.8)" }}>
            📚 Deck {state.player.deck.length} · Resgatadas {state.player.cardsRescued}/30
          </div>
          <button
            type="button"
            data-testid="battle-end-turn"
            className={`g5c-turn-btn ${!isPlayerTurn ? "is-waiting" : ""}`.trim()}
            disabled={!isPlayerTurn}
            onClick={() => battleController.passTurn()}
          >
            <img src="/assets/ui/ui-hourglass-icon.png" alt="" />
            <span>
              {inAttackPhase
                ? "⚔️ Passar turno"
                : isPlayerTurn
                  ? "Encerrar turno · ⚔️ Fase de ataque"
                  : battle.phase === "remote-waiting"
                    ? "Vez do Oponente"
                    : "Vez da IA..."}
            </span>
          </button>
        </div>
      </footer>

      {logOpen && (
        <aside className="g5c-log-drawer" aria-label="Registro de combate">
          <div className="g5c-modal-head" style={{ marginBottom: 4 }}>
            <h2 className="g5c-modal-title" style={{ fontSize: "1rem" }}>
              Registro de Combate
            </h2>
            <Button size="sm" variant="ghost" onClick={() => setLogOpen(false)}>
              ✕
            </Button>
          </div>
          <div className="g5c-log-list">
            {battle.combatLog.slice().reverse().map((line, i) => (
              <div key={i} style={{ paddingBottom: 4, borderBottom: "1px solid rgba(197,165,98,0.14)" }}>
                {line}
              </div>
            ))}
          </div>
        </aside>
      )}

      <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />

      <CardInspectModal
        card={previewPresented}
        onClose={() => setHandPreview(null)}
        action={
          previewCard && handPreview
            ? {
                label:
                  previewCard.kind === "minion"
                    ? `Jogar por ${previewCard.cost} de elixir`
                    : `Conjurar por ${previewCard.cost} de elixir`,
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
        title={
          battle.result === "win"
            ? "Vitória de Asterian!"
            : battle.result === "draw"
              ? "Empate na Arena"
              : "Derrota no Campo"
        }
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
