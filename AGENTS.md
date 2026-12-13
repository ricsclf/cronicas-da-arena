# Guerra das Cinco Coroas
Antes de editar, consulte git status e git fetch origin. Use uma árvore de trabalho por agente. Se houver alterações simultâneas, preserve-as e compare os commits antes de integrar.
- main publica no Firebase. Trabalhe em branches e abra PR para revisão. Não use force push.
- develop recebe a integração. Para uma correção urgente, abra PR separado para main.
- Paulo e Codex cuidam da interface em design-paulo. Ricardo define regras em gameplay-ricardo. A migração em arch/vite-ts-migration preserva as decisões de gameplay.
- Faça alterações pontuais em index.html. Compare a interface e as regras com a base antes de substituir trechos. Registre exemplos de cada mudança em docs/GAME-RULES.md.
- Na migração, execute npm ci, npm run sync:legacy, npm run build, npm test e npm run test:e2e. Revise as diferenças geradas. Informe falhas e limitações no PR.
- Mudanças em regras do Firebase e publicação de produção exigem revisão própria.
