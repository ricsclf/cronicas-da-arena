# Especificação de Assets em Camadas 2.5D — Guerra das Cinco Coroas

Objetivo: substituir vídeos pesados de IA por **pintura digital viva em tempo real** (nitidez nativa em 1440p/4K, peso 3×–5× menor e controle exato de iluminação pelo relógio de 24h).

Direção artística: fantasia medieval estilizada (referência *League of Legends* / *Legends of Runeterra*), composição limpa estilo *Overwatch*, paleta azul profundo (`#0B1422`), ouro envelhecido (`#C5A562`) e marfim (`#E6D7B4`).

---

## Pacote 1 — Arena Pátio do Marco 2.5D (Fase 2.2 · Prioridade Alta)

Requisito inegociável: **registro fixo de câmera (0 px de deslocamento arquitetônico)** em todas as camadas para garantir alinhamento perfeito nas transições `06h → 12h → 18h → 00h`.

| # | Camada (arquivo) | Dimensão | Formato & Canal | Conteúdo / Função no Motor Gráfico (PixiJS) |
|---|---|---|---|---|
| 1 | `arena-sky-base.webp` | `2560 × 1440` | WebP (sem alfa) | Céu neutro/crepuscular suave e montanhas distantes sem arquitetura no plano de fundo. Recebe gradiente procedural e discos solar/lunar pelo horário. |
| 2 | `arena-horizon-mid.webp` | `2560 × 1440` | WebP com alfa | Colinas médias, muralhas distantes, árvores longínquas e cachoeira base. Recebe parallax mínimo (`0.15×`) e neblina de profundidade por horário. |
| 3 | `arena-architecture-fixed.png` | `2560 × 1440` | PNG/WebP lossless com alfa | Pátio principal, arcos, pontes, torres e balaustrada em luz neutra/difusa (**sem sol duro nem brilho de fogo pintado**), permitindo reiluminação limpa por shader/color matrix em qualquer hora. |
| 4 | `arena-emissive-lights.png` | `2560 × 1440` | PNG com alfa (fundo preto/transparente) | Apenas janelas acesas do castelo e núcleos dos braseiros/tochas em exatamente a mesma posição da arquitetura. O shader aumenta a intensidade das chamas entre `18h` e `03h` e reduz às `12h`. |
| 5 | `arena-foreground-vignette.png` | `2560 × 1440` | PNG com alfa | Folhagem/parapeito bem próximos nos cantos (deixando **80% do centro completamente livre** para o tabuleiro e cartas). Recebe leve oscilação de vento e parallax frontal (`0.4×`). |

**Orçamento de peso alvo (Pacote 1 completo):** `<= 2,2 MB` no total (vs. `9,06 MB` do MP4 4K atual).

---

## Pacote 2 — Piloto do Aldric 2.5D na Tela Inicial (Fase 2.3 · Substitui o MP4 720p de 6,77 MB)

Composição *Overwatch*: **terço esquerdo escuro/livre** para navegação minimalista vertical; **personagem em destaque à direita** sem painéis bloqueando rosto ou silhueta.

| # | Camada (arquivo) | Dimensão | Formato & Canal | Conteúdo / Função no Motor Gráfico |
|---|---|---|---|---|
| 1 | `aldric-bg-sky.webp` | `2560 × 1440` | WebP (sem alfa) | Céu dourado/azulado e cadeia de montanhas atrás da cidadela. |
| 2 | `aldric-mid-citadel.png` | `2560 × 1440` | PNG/WebP com alfa | Castelo humano no morro, aqueduto e cachoeiras (com o céu recortado atrás). Permite movimento sutil da cachoeira + névoa entre montanha e muralha. |
| 3 | `aldric-hero-body.png` | `1400 × 1600` (aprox.) | PNG/WebP lossless com alfa | Comandante Aldric sem fundo (armadura, rosto, espada/posto), mantendo área abaixo/direita sem corte. Recebe respiração sutil (`scaleY` / micro-rotação ancorada) e parallax intermediário. |
| 4 | `aldric-hero-cape-banner.png` | `1400 × 1600` | PNG com alfa | Capa de pele/tecido e estandarte azul-ouro isolados em camada separada do corpo. Permite ondulação contínua de vento via *displacement map* sem deformar o rosto ou a armadura. |
| 5 | `aldric-fg-parapet-brazier.png` | `2560 × 1440` | PNG com alfa | Parapeito frontal, braseiro direito e folhas caídas no topo esquerdo (área de navegação à esquerda mantida limpa/escura). |

**Orçamento de peso alvo (Pacote 2 completo):** `<= 2,0 MB` (vs. `6,77 MB` em 720p do `home-human-aldric.mp4`).

---

## Checklist Técnico para Entrega de Arte (Photoshop / Krita)

1. Exportar **todos os arquivos com exatamente o mesmo canvas base** (para cenários: `2560 × 1440`, 16:9) para não exigir ajuste manual de coordenadas em código.
2. Evitar bordas serrilhadas ("halo branco") em recortes alfa — exportar com *straight alpha* / sem fundo branco escondido.
3. Não assar partículas genéricas (faíscas soltas, vagalumes, poeira) dentro da imagem estática: o motor em tempo real já gera partículas e varia por horário/raça.
4. Após validar o piloto do **Aldric** (Pacote 2), o mesmo template de 5 camadas será replicado para os outros 4 povos (Elfos, Vampiros, Lobisomens e Anões).
