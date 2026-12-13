# Guerra das Cinco Coroas

Jogo de cartas tático com cinco povos, batalhas contra IA, tutorial e PvP.

## Rodar no computador

Se os arquivos estiverem compactados, extraia arena.zip, lobby.zip e trilhas.zip na raiz do projeto, ao lado de index.html. Eles contêm as pastas assets e previa. A versão já extraída dispensa essa etapa.

Execute `python3 -m http.server 8765 --bind 127.0.0.1` na raiz e abra http://127.0.0.1:8765/. Abrir o HTML diretamente carrega o menu clássico. Para jogar, acesse a raiz pelo servidor. A página previa/code/lobby-showcase.html aberta isoladamente é uma demonstração.

## Manutenção

O arquivo index.html contém as regras e os controles da partida. assets/lobby.js conecta o menu ao combate. Os estilos estão em assets/cartas.css, assets/coroas.css, assets/secoes.css e assets/patio-marco.css. O menu cinematográfico fica em previa/code.

## Publicação

Ao atualizar main, o GitHub Actions prepara a pasta public e publica no Firebase Hosting. O fluxo aceita as pastas assets e previa diretamente ou os três pacotes. Mantenha os dois diretórios completos se optar pela versão extraída. Revise as mudanças em uma branch antes de mesclar.
