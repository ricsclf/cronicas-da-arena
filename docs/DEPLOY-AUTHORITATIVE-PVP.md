# Runbook de Implantação — Servidor PvP Autoritativo (P2.6+)

Este guia descreve a transição segura do modo legado (`database.rules.json`) para o motor autoritativo hospedado em **Cloud Run / Cloud Functions v2**, sem perder compatibilidade de IDs de cartas, heróis ou facções.

> **Aviso:** nenhuma etapa deste documento foi executada em produção ainda; use apenas após aprovação final de infra e conta Firebase no plano **Blaze**.

---

## 1. Pré-requisitos
1. Projeto `jogo-de-cartas-pvp` no plano **Firebase Blaze**.
2. Substituição em `src/server/rtdbBridgeServer.ts` (ao migrar dos emuladores locais para produção) das chamadas HTTP de emulador pelo **`firebase-admin`** (`getAuth().verifyIdToken(...)` e `getDatabase().ref(...)`), habilitado via Service Account padrão do Cloud Run.
3. Confirmação de todas as suítes locais verdes:
   - `npm test`
   - `npm run test:authoritative:emulator`
   - `npm run test:e2e:authoritative`

## 2. Build e Deploy do Serviço Autoritativo (Cloud Run)
```bash
# 1. Build da imagem usando Dockerfile.pvp-server
gcloud builds submit --tag gcr.io/jogo-de-cartas-pvp/cronicas-pvp-server -f Dockerfile.pvp-server .

# 2. Deploy em Cloud Run (exemplo us-central1 / southamerica-east1)
gcloud run deploy cronicas-pvp-server \
  --image gcr.io/jogo-de-cartas-pvp/cronicas-pvp-server \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --set-env-vars ALLOWED_ORIGINS=https://jogo-de-cartas-pvp.web.app,FIREBASE_DATABASE_NAMESPACE=jogo-de-cartas-pvp-default-rtdb
```
Verifique o healthcheck após subir:
```bash
curl -fsS https://<CLOUD_RUN_URL>/healthz
```

## 3. Ativação no Frontend Vite
Defina no build de produção do frontend:
```bash
VITE_PVP_AUTHORITATIVE_URL=https://<CLOUD_RUN_URL> npm run build
```
Sem essa variável (e fora de `127.0.0.1` / `localhost`), o cliente permanece automaticamente no fluxo `legacy-rtdb` compatível com `database.rules.json` atual.

## 4. Promoção das Regras v2 no Firebase RTDB
1. Somente após confirmar os clientes apontando para `VITE_PVP_AUTHORITATIVE_URL`, copie `database.rules.v2.candidate.json` para `database.rules.json` em PR dedicado.
2. Execute `firebase deploy --only database`.
3. A partir desse instante:
   - `matches_hands/$matchId/$uid` passa a isolar cartas estritamente ao dono.
   - `matches_private/$matchId` fica inacessível a qualquer cliente.
   - `users/$uid/economy` torna-se somente-leitura para clientes (escrito apenas pelo Admin SDK).

## 5. Plano de Rollback
1. Restaurar a versão anterior de `database.rules.json` via Firebase Console / `firebase deploy --only database`.
2. Republicar o frontend sem `VITE_PVP_AUTHORITATIVE_URL` para retornar imediatamente ao modo `legacy-rtdb`.
