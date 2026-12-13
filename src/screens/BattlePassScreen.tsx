import { useSyncExternalStore } from "react";
import { MODE_CARD_ART } from "@factions/narrative";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { navigationService } from "@services/navigation";
import {
  ACHIEVEMENTS,
  DAILY_MISSIONS,
  PASS_SEASON_DAYS,
  passLevel,
  passReward,
  passXpForLevel,
  progressionService,
  WEEKLY_MISSIONS,
} from "@services/progression";
import { toastService } from "@services/toast";

export function BattlePassScreen() {
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const { pass, daily, weekly } = progSnap.prog;
  const level = passLevel(pass.xp);
  const nextXp = passXpForLevel(level + 1);
  const maxTiles = Math.max(50, level + 1);

  return (
    <section className="g5c-screen" data-screen="pass">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Temporada de {PASS_SEASON_DAYS} Dias · 50 Níveis</p>
          <h1 className="g5c-title">Passe de Batalha · Nível {level}</h1>
        </div>
        <Button variant="primary" onClick={() => navigationService.navigate("daily")}>
          Ver Login Diário →
        </Button>
      </div>

      <div className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="g5c-row g5c-row--between">
          <div className="g5c-row">
            <img
              src={MODE_CARD_ART.missions}
              alt="Passe de Batalha"
              style={{ width: 64, height: 44, objectFit: "cover", borderRadius: 8 }}
            />
            <div>
              <strong>{pass.xp} XP acumulados</strong>
              <div style={{ fontSize: "0.84rem", color: "rgba(230,215,180,0.78)" }}>
                Faltam {Math.max(0, nextXp - pass.xp)} XP para o nível {level + 1}
              </div>
            </div>
          </div>
          <Badge tone="gold">50 Níveis + Pós-50</Badge>
        </div>

        <div className="g5c-pass-track" role="region" aria-label="Recompensas por nível do passe">
          {Array.from({ length: maxTiles }, (_, idx) => {
            const lv = idx + 1;
            const reward = passReward(lv);
            const claimed = Boolean(pass.claimed[String(lv)]);
            const ready = !claimed && lv <= level;
            return (
              <div
                key={lv}
                className={`g5c-pass-tile ${ready ? "is-ready" : ""} ${claimed ? "is-claimed" : ""}`.trim()}
              >
                <div>
                  <strong style={{ color: "var(--gold-highlight)" }}>Nível {lv}</strong>
                  <div style={{ fontSize: "0.82rem", marginTop: 4 }}>
                    {reward.icon} {reward.label}
                  </div>
                </div>
                {claimed ? (
                  <Badge tone="gold">✓ Resgatado</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant={ready ? "gold" : "ghost"}
                    disabled={!ready}
                    onClick={() => {
                      const res = progressionService.claimPassReward(lv);
                      toastService.show(res.message, res.ok ? "success" : "warn");
                    }}
                  >
                    {ready ? "Resgatar" : `${passXpForLevel(lv)} XP`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="g5c-grid-2">
        <article className="g5c-panel">
          <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
            Missões Diárias (+50 XP cada)
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {DAILY_MISSIONS.map((m) => {
              const cur = Math.min(m.goal, daily.counts[m.id] || 0);
              return (
                <div key={m.id} className="g5c-row g5c-row--between" style={{ fontSize: "0.9rem" }}>
                  <span>{cur >= m.goal ? `✓ ${m.label}` : m.label}</span>
                  <Badge tone={cur >= m.goal ? "gold" : "lunar"}>
                    {cur}/{m.goal}
                  </Badge>
                </div>
              );
            })}
          </div>
        </article>

        <article className="g5c-panel">
          <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
            Missões Semanais (+100 XP cada)
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {WEEKLY_MISSIONS.map((m) => {
              const cur =
                m.id === "races"
                  ? Object.keys(weekly.counts.races || {}).length
                  : Math.min(m.goal, weekly.counts[m.id] || 0);
              return (
                <div key={m.id} className="g5c-row g5c-row--between" style={{ fontSize: "0.9rem" }}>
                  <span>{cur >= m.goal ? `✓ ${m.label}` : m.label}</span>
                  <Badge tone={cur >= m.goal ? "gold" : "lunar"}>
                    {cur}/{m.goal}
                  </Badge>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      <article className="g5c-panel">
        <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem", marginBottom: 10 }}>
          Conquistas da Temporada (+500 XP cada)
        </h2>
        <div className="g5c-grid-2">
          {ACHIEVEMENTS.map((a) => {
            const cur =
              a.id === "races"
                ? Object.keys(pass.ach.races).length
                : a.id === "streak"
                  ? pass.ach.bestStreak
                  : pass.ach[a.id] || 0;
            const done = Boolean(pass.ach.done[a.id]);
            return (
              <div key={a.id} className="g5c-row g5c-row--between" style={{ fontSize: "0.88rem" }}>
                <span>{done ? `✓ ${a.label}` : a.label}</span>
                <Badge tone={done ? "gold" : "lunar"}>
                  {Math.min(cur, a.goal)}/{a.goal}
                </Badge>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
