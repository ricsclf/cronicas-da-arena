# Segurança Firebase RTDB — Guerra das Cinco Coroas

## 1. O que `database.rules.json` protege imediatamente

1. **Fechamento padrão da raiz (`.read: false`, `.write: false`):** bloqueia leitura ou escrita global e impede listagem pública de `/users` e `/rooms`.
2. **Isolamento estrito de `/users/$uid`:** somente o usuário autenticado (`auth != null && auth.uid === $uid`) pode ler ou gravar o próprio perfil, decks, configurações (`config`), coleção e progresso.
3. **Validação estrutural de `/rooms/$code`:** aceita exclusivamente códigos no padrão `^[A-Z0-9]{4}$`, exige estrutura mínima (`createdAt`, `hostRace`) na criação/atualização e valida `status` (`waiting` | `playing` | `finished`) e `presence/{host,guest}` booleanos.

## 2. Limitação intencional para manter compatibilidade hoje (Visitantes no PvP)

No código legado (`index.html` L12559–12646), jogadores em modo visitante criam e entram em salas PvP sem chamar `firebase.auth().signInAnonymously()`. Por isso, exigir `auth != null` em `/rooms/$code` neste momento quebraria partidas de visitantes no cliente atual.

### Próximo passo recomendado (antes do lançamento público — P1/P3):
1. Ativar **Anonymous Auth** no console do Firebase e autenticar visitantes automaticamente ao abrir o PvP (zero atrito para o jogador).
2. Gravar `hostUid` e `guestUid` na sala e restringir escrita em `/rooms/$code` para `auth != null && (data.child('hostUid').val() === auth.uid || data.child('guestUid').val() === auth.uid)`.

## 3. O que depende da Fase 4 (Validação Server-Side)

Mesmo com regras por `uid`, enquanto o cliente calcular cartas compradas, ouro ganho e dano no navegador (`progPush` / `pvpPushState`), um usuário técnico pode adulterar valores no DevTools antes de enviar ao Firebase.

- **Solução planejada (Fase 4):** o mesmo motor puro em TypeScript (`src/engine/`, sem DOM) criado na Fase 1 rodará em um serviço Node (Cloud Run / WebSockets / PartyKit, exigindo plano Blaze) para validar turnos PvP, compra de cartas e recompensas de ouro no servidor, tornando `/users/$uid/moedas` e `/users/$uid/progresso` somente-leitura para o cliente.

## Nota de Deploy
Este arquivo está versionado apenas na branch `arch/vite-ts-migration`. **Não** execute `firebase deploy --only database` sem revisar e testar antes em emulador ou ambiente de homologação.
