import { useSyncExternalStore } from "react";
import { Button } from "@components/Button";
import { AUDIO_TRACKS, audioService, type AudioChannel } from "@services/audio";
import { toastService } from "@services/toast";
import { visualPrefsService, type VisualQuality } from "@services/visualPrefs";

const SLIDERS: ReadonlyArray<{ channel: AudioChannel; label: string }> = [
  { channel: "master", label: "Geral" },
  { channel: "music", label: "Música" },
  { channel: "sfx", label: "Efeitos" },
  { channel: "ambient", label: "Ambiente" },
  { channel: "ui", label: "Interface" },
];

const VFX_OPTIONS: ReadonlyArray<{ id: VisualQuality; label: string }> = [
  { id: "high", label: "Alto" },
  { id: "reduced", label: "Reduzido" },
  { id: "off", label: "Desativado" },
];

export function SettingsScreen() {
  const audioSnap = useSyncExternalStore(audioService.subscribe, audioService.getSnapshot);
  const vfxQuality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);

  return (
    <section className="g5c-screen is-narrow" data-screen="settings">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Preferências do Jogador</p>
          <h1 className="g5c-title">Configurações</h1>
        </div>
        <Button
          variant="ghost"
          data-testid="settings-reset-defaults"
          onClick={() => {
            audioService.resetDefaults();
            visualPrefsService.resetDefault();
            toastService.show("Padrões restaurados (Música 25%, VFX Alto).", "info");
          }}
        >
          Restaurar padrões
        </Button>
      </div>

      <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div>
          <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem", marginBottom: 12 }}>
            Mixagem de Áudio
          </h2>
          <div className="g5c-slider-list">
            {SLIDERS.map(({ channel, label }) => {
              const pct = Math.round(audioSnap.prefs[channel] * 100);
              return (
                <div key={channel} className="g5c-slider-row">
                  <label htmlFor={`vol-${channel}`}>{label}</label>
                  <input
                    id={`vol-${channel}`}
                    data-audio-slider={channel}
                    type="range"
                    min={0}
                    max={100}
                    value={pct}
                    onChange={(e) => audioService.setVolume(channel, Number(e.target.value) / 100)}
                  />
                  <output htmlFor={`vol-${channel}`} data-audio-output={channel}>
                    {pct}%
                  </output>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="g5c-modal-title" style={{ fontSize: "1.05rem", marginBottom: 8 }}>
            Trilha Sonora
          </h2>
          <div className="g5c-row">
            <button
              type="button"
              className={`g5c-pill-btn ${audioSnap.prefs.trackId === "auto" ? "is-active" : ""}`.trim()}
              onClick={() => audioService.setTrackPreference("auto")}
            >
              Automática (Contexto)
            </button>
            {AUDIO_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                className={`g5c-pill-btn ${audioSnap.prefs.trackId === track.id ? "is-active" : ""}`.trim()}
                onClick={() => audioService.setTrackPreference(track.id)}
              >
                {track.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="g5c-modal-title" style={{ fontSize: "1.05rem", marginBottom: 8 }}>
            Qualidade Visual e Partículas
          </h2>
          <div className="g5c-row" role="group" aria-label="Qualidade visual">
            {VFX_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-vfx-option={opt.id}
                className={`g5c-pill-btn ${vfxQuality === opt.id ? "is-active" : ""}`.trim()}
                aria-pressed={vfxQuality === opt.id}
                onClick={() => visualPrefsService.setQuality(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
