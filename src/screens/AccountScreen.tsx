import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Badge, ResourceIndicator } from "@components/Badge";
import { Button } from "@components/Button";
import { ConfirmModal } from "@components/Modal";
import { firebaseService } from "@services/firebase";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";
import { toastService } from "@services/toast";

export function AccountScreen() {
  const acct = useSyncExternalStore(firebaseService.subscribe, firebaseService.getSnapshot);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const nav = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPass, setSignupPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  async function onLogin(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    const res = await firebaseService.signInWithEmail(loginEmail, loginPass);
    setBusy(false);
    toastService.show(res.ok ? "Sessão conectada com sucesso!" : res.error || "Falha no login", res.ok ? "success" : "error");
  }

  async function onSignup(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    const res = await firebaseService.signUpWithEmail(signupName, signupEmail, signupPass);
    setBusy(false);
    toastService.show(res.ok ? "Conta criada e conectada!" : res.error || "Falha no cadastro", res.ok ? "success" : "error");
  }

  return (
    <section className="g5c-screen" data-screen="account">
      <div className="g5c-screen-head">
        <div>
          <p className="g5c-kicker">Sincronização &amp; Perfil Local</p>
          <h1 className="g5c-title">
            {acct.mode === "authenticated"
              ? acct.user?.displayName || acct.user?.email || "Minha Conta"
              : "Conta (Modo Visitante)"}
          </h1>
        </div>
        <div className="g5c-row">
          <Badge tone={acct.mode === "authenticated" ? "gold" : "lunar"}>
            {acct.mode === "authenticated" ? "Conectado (Firebase)" : "Visitante Local"}
          </Badge>
          <ResourceIndicator icon="🃏" label="Cartas" value={`${progressionService.ownedTotal()}/150`} />
        </div>
      </div>

      {acct.error && (
        <div className="g5c-modal-detail" role="alert" style={{ margin: 0, borderColor: "var(--hp-crimson)" }}>
          {acct.error}
        </div>
      )}

      {acct.mode !== "authenticated" && (acct.status === "connecting" || acct.status === "idle") ? (
        <article className="g5c-panel" data-testid="account-restoring">
          <p className="g5c-modal-copy" style={{ margin: 0 }}>
            Restaurando sessão...
          </p>
        </article>
      ) : acct.mode === "authenticated" ? (
        <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <p className="g5c-modal-copy" style={{ margin: 0 }}>
            Logado como <strong>{acct.user?.email || acct.user?.displayName}</strong>. Seus decks, heróis e progresso sincronizam em <code>users/{acct.user?.uid}</code> sem alterar regras de produção.
          </p>
          <div className="g5c-row">
            <Button
              variant="primary"
              onClick={async () => {
                const ok = await firebaseService.syncSelectedHeroesAndDecks(nav.selectedHeroByFaction);
                toastService.show(ok ? "Perfil sincronizado na nuvem." : "Falha na sincronização (modo offline).", ok ? "success" : "warn");
              }}
            >
              Sincronizar Agora
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await firebaseService.signOut();
                toastService.show("Você saiu da conta. Modo visitante ativo.", "info");
              }}
            >
              Sair da Conta
            </Button>
          </div>
        </article>
      ) : (
        <div className="g5c-grid-2">
          <form className="g5c-panel" onSubmit={onLogin} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
              Entrar na Conta
            </h2>
            <input
              className="g5c-input"
              type="email"
              placeholder="E-mail"
              aria-label="E-mail para entrar"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
            <input
              className="g5c-input"
              type="password"
              placeholder="Senha"
              aria-label="Senha para entrar"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              required
            />
            <div className="g5c-row">
              <Button type="submit" variant="gold" disabled={busy}>
                Entrar
              </Button>
              <Button
                variant="primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await firebaseService.signInWithGoogle();
                  setBusy(false);
                  toastService.show(res.ok ? "Conectado com Google!" : res.error || "Indisponível", res.ok ? "success" : "warn");
                }}
              >
                Entrar com Google
              </Button>
            </div>
          </form>

          <form className="g5c-panel" onSubmit={onSignup} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
              Criar Conta
            </h2>
            <input
              className="g5c-input"
              type="text"
              placeholder="Nome de jogador"
              aria-label="Nome de jogador"
              value={signupName}
              onChange={(e) => setSignupName(e.target.value)}
              required
            />
            <input
              className="g5c-input"
              type="email"
              placeholder="E-mail"
              aria-label="E-mail para cadastro"
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
              required
            />
            <input
              className="g5c-input"
              type="password"
              placeholder="Senha (mínimo 6 caracteres)"
              aria-label="Senha para cadastro"
              value={signupPass}
              onChange={(e) => setSignupPass(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" disabled={busy}>
              Criar Conta e Sincronizar
            </Button>
          </form>
        </div>
      )}

      <article className="g5c-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="g5c-modal-title" style={{ fontSize: "1.1rem" }}>
          Pacote Veterano (Teste) &amp; Reiniciar Progresso
        </h2>
        <p className="g5c-modal-copy" style={{ margin: 0, fontSize: "0.94rem" }}>
          O pacote veterano desbloqueia os 5 povos, conclui as 5 fases do tutorial e credita 10.000 de ouro (resgate único por perfil).
        </p>
        <div className="g5c-row">
          <Button
            variant="gold"
            data-testid="veteran-pack-btn"
            disabled={Boolean(progSnap.prog.veteran)}
            onClick={() => {
              const res = progressionService.redeemVeteranPack();
              toastService.show(res.message, res.ok ? "success" : "info");
            }}
          >
            {progSnap.prog.veteran ? "✓ Pacote Veterano Resgatado" : "Resgatar Pacote Veterano"}
          </Button>
          <Button variant="danger" onClick={() => setConfirmResetOpen(true)}>
            Reiniciar Progresso Local
          </Button>
        </div>
      </article>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reiniciar progresso local?"
        body="Você voltará ao início com apenas as cartas básicas dos Elfos e 0 de ouro neste aparelho."
        confirmLabel="Sim, reiniciar"
        cancelLabel="Cancelar"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          progressionService.resetProgress();
          setConfirmResetOpen(false);
          toastService.show("Progresso reiniciado para o início.", "info");
        }}
      />
    </section>
  );
}
