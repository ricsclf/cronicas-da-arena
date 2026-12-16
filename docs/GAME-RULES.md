# Referência de paridade
A P2.2 usa febf33d. Para a P2.3, a referência é [de1ece0](https://github.com/ricsclf/cronicas-da-arena/blob/de1ece0/docs/regras-2026-12-13-valores-oficiais.md), ainda em revisão no PR #13.

 DEF absorve dano e se consome. Com 5 de vida e DEF 3, um golpe de 4 deixa vida 4 e DEF 0. Outro golpe de 2 deixa vida 2. Resolver imunidades e escudos especiais antes.
O relógio é compartilhado. Avançar 3 horas às 21h leva a 00h do dia seguinte. O bônus lunar vale às 00h e 03h. O período diurno vai de 06h até antes das 18h.
Para cada alteração, registrar carta, estado inicial, ação, estado final e exceções.

## Paridade da P2.3
- Mártir Arcano custa 5 e devolve 3 no próximo turno após morrer.
- Forja Ancestral concede 2 de escudo e reduz 1 de DEF dos inimigos por multiplicador.
- Ferreiro de Runas acrescenta 2 de dano à próxima ativação. Fundação Sólida concede duas ativações gratuitas.
- Marcha Forçada reduz o ataque em 2, com mínimo zero.
- Dominação custa 9. A IA da Sentinela avalia vida mais DEF até 6 e considera o escudo que bloqueia o próximo dano.
- Ao integrar, regenerar o catálogo e comparar os atributos dos 90 lacaios com a tabela do PR #13.

## Arena imperial A3
Exemplo visual sem alteração de regras. Às 09h o pátio recebe luz diurna. Às 21h a lua aparece e o ponteiro acompanha a hora do motor. Selecionar uma unidade mantém sua base no piso.

## Inspeção em combate
Toque no nome ou em ? para consultar uma carta mesmo sem elixir. A arte continua disponível para jogar ou escolher alvos válidos. O cenário mantém a proporção e recorta o excedente inferior em telas largas.

## Composição imperial
Na batalha, use o botão ? para inspecionar uma unidade. A mão exibe os nomes e permite rolagem lateral quando cheia. O astrolábio exibe a hora controlada pela partida.

## Fase de ataque manual (2026-12-15; rótulos e passe automático em 2026-12-16)
Na fase principal o jogador só joga cartas e usa o poder do herói; nenhum capanga ataca. "Encerrar turno" abre a fase de ataque: a estrutura anã e os demais efeitos de início da fase resolvem uma vez, cartas e poder travam, e o jogador escolhe atacante e alvo um por um (Provocação primeiro; herói só sem defensores ou com bypass; ataque duplo pode selecionar de novo). Sem nenhum capanga disponível para atacar, o turno passa automaticamente ao encerrar (sem segundo clique), depois de resolver a estrutura/efeitos da fase. Na fase de ataque o botão mostra "Passar turno": todas as cartas prontas não usadas atacam um alvo válido aleatório — inclusive ATK 0 — e só então o turno passa. Capanga morto não contra-ataca; o revide só acontece se o defensor sobreviver. Exemplo: capanga pronto sacrificado na fase principal não ataca; capanga usado manualmente não ataca de novo ao passar; campo vazio com Torre Rúnica causa 2 nos inimigos e já passa o turno. Vale para IA (ninguém segura ataque, nem no difícil), PvP por snapshot e servidor autoritativo (intenções `startAttackPhase`, `attack`, `concludeAttacks`; `passTurn` é o mesmo botão).

## Duração da partida e fadiga (2026-12-16)
A partida não tem tempo limite nem limite de turnos: só acaba quando um herói zera a vida (empate se os dois zerarem juntos; abandono conta como vida zerada). São 30 cartas para puxar no total (mão inicial inclusa), com o baralho de 12 reembaralhado quando acaba. Na 31ª compra, sem carta, o herói toma 1 de dano de fadiga; na 32ª toma 2; e assim por diante, crescente. Exemplo: após 30 compras a vida segue 30; três compras seguintes deixam a vida em 29, 27 e 24.
## Textos e valores (2026-12-16)
- Lâmina Relâmpago (h7): comportamento anterior 5 ATK / 4 DEF / 8 Vida; novo 12 ATK / 0 DEF / 1 Vida (planilha "card game", aba balanceamento), custo 5 e Investida inalterados. Exemplo esperado: entra e ataca no mesmo turno causando 12; qualquer dano de 1 ou mais a elimina (DEF 0, Vida 1).
- Descrições de cartas/heróis não explicam mais que a DEF absorve o dano antes da Vida; a explicação fica no tutorial (fase de ataques), nas Regras (Básico) e na palavra-chave "DEF (escudo)". Exemplo nas regras: DEF 2 / Vida 4 sofrendo 5 de dano fica DEF 0 / Vida 1.
- Dissipação Astral (vs3) mostra o número nos dois textos: "Adicione um escudo de 6 ao seu herói" / "Seu herói ganha 6 de escudo".
