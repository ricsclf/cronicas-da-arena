# Migração incremental
O fluxo de produção copia index.html, assets e previa. A entrada v2.html usa React e Vite e gera dist. A publicação atual não usa dist.
O catálogo em src/factions vem do legado via scripts/sync-from-legacy.mjs. Atualize a fonte antes de regenerar os JSONs. O motor TypeScript recebe estado e devolve resultados sem DOM, áudio ou Firebase. Compare cada função com o legado antes de conectar a interface.
As regras do banco são propostas. Validar em emulador com visitante e conta autenticada antes de publicar.
