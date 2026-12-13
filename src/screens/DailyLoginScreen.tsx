import { useSyncExternalStore } from "react";
import { Badge } from "@components/Badge";
import { Button } from "@components/Button";
import { audioService } from "@services/audio";
import { loginReward, progressionService } from "@services/progression";
import { toastService } from "@services/toast";

export function DailyLoginScreen() {
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const { login, newbie } = progSnap.prog;
  const canDaily = progressionService.dailyLoginClaimable();
  const canNewbie = progressionService.newbieClaimable();
  const nextDaily = (login.day % 30) + 1;

  return (
    <section className="g5c-screen" data-screen="daily">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Recompensas de Entrada</p>
          <h1 className="g5c-title">Login Diário</h1>
        </div>
        <Badge tone="gold">Dia {nextDaily} de 30</Badge>
      </div>

      {!newbie.done && (
        <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="g5c-row g5c-row--between">
            <div>
              <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
                Boas-vindas · Trilha de 7 Dias
              </h2>
              <p className="g5c-modal-copy" style={{ margin: "4px 0 0", fontSize: "0.9rem" }}>
                100 moedas por dia de entrada (200 no 7º dia).
              </p>
            </div>
            <Button
              variant="gold"
              disabled={!canNewbie}
              data-testid="claim-newbie-btn"
              onClick={() => {
                const res = progressionService.claimNewbieLogin();
                if (res.ok) audioService.playCue("elixir");
                toastService.show(res.message, res.ok ? "success" : "warn");
              }}
            >
              {canNewbie ? `Resgatar Dia ${newbie.day + 1}` : "Volte amanhã"}
            </Button>
          </div>

          <div className="g5c-login-grid">
            {Array.from({ length: 7 }, (_, i) => {
              const d = i + 1;
              const claimed = d <= newbie.day;
              const isToday = d === newbie.day + 1 && canNewbie;
              return (
                <div
                  key={d}
                  className={`g5c-login-day ${claimed ? "is-claimed" : ""} ${isToday ? "is-today" : ""}`.trim()}
                >
                  <strong>Dia {d}</strong>
                  <span>{claimed ? "✓ Resgatado" : d === 7 ? "🪙 200 moedas" : "🪙 100 moedas"}</span>
                </div>
              );
            })}
          </div>
        </article>
      )}

      <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="g5c-row g5c-row--between">
          <div>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
              Ciclo Mensal · 30 Dias
            </h2>
            <p className="g5c-modal-copy" style={{ margin: "4px 0 0", fontSize: "0.9rem" }}>
              50 moedas diárias; dias 10 e 20 dão 10 giros (+100 ouro); dia 30 libera um Herói Heroico.
            </p>
          </div>
          <Button
            variant="gold"
            disabled={!canDaily}
            data-testid="claim-daily-btn"
            onClick={() => {
              const res = progressionService.claimDailyLogin();
              if (res.ok) audioService.playCue("elixir");
              toastService.show(res.message, res.ok ? "success" : "warn");
            }}
          >
            {canDaily ? `Resgatar Dia ${nextDaily}` : "Hoje já resgatado"}
          </Button>
        </div>

        <div className="g5c-login-grid">
          {Array.from({ length: 30 }, (_, i) => {
            const d = i + 1;
            const rw = loginReward(d);
            const claimed = d <= login.day;
            const isToday = d === nextDaily && canDaily;
            return (
              <div
                key={d}
                className={`g5c-login-day ${claimed ? "is-claimed" : ""} ${isToday ? "is-today" : ""}`.trim()}
              >
                <strong>Dia {d}</strong>
                <span>{claimed ? `✓ ${rw.label}` : `${rw.icon} ${rw.label}`}</span>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
