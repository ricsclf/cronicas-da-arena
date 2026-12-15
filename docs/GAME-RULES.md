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

## Fase de ataques manual (2026-12-15)
Na fase principal o jogador só joga cartas e usa o poder do herói; nenhum capanga ataca. "Encerrar turno" abre a fase de ataques: a estrutura anã resolve uma vez, cartas e poder travam, e o jogador escolhe atacante e alvo um por um (Provocação primeiro; herói só sem defensores ou com bypass; ataque duplo pode selecionar de novo). "Concluir ataques — passar turno" faz cada capanga pronto não usado atacar um alvo válido aleatório e só então passa o turno. Exemplo: capanga pronto sacrificado na fase principal não ataca; capanga usado manualmente não ataca de novo ao concluir. Vale para IA (ordem inalterada), PvP por snapshot e servidor autoritativo (intenções `startAttackPhase`, `attack`, `concludeAttacks`).
