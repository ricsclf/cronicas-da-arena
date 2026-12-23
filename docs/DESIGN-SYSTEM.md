# Design System — The Fall of Asterian

Referências centrais: `src/styles/tokens.css`, `src/styles/home-asterian.css` e `src/styles/arcane-card.css`.

## Paleta e Tipografia
- **Cores:** azul profundo (`#060D1A`, `#0B1422`), dourado envelhecido (`#C5A562`, `#EAD296`), marfim (`#E6D7B4`, `#F7EEDB`), carmesim de destaque (`#44141A` / `#A83B46`), azul XP (`#3A6DA8` → `#7CC4FF`), ametista de fragmentos (`#A679E6`).
- **Fontes:** `Cinzel` para marca, títulos e botões principais; `Alegreya Sans` para UI/números; `Alegreya` para subtítulos e narrativa.
- **Regra zero-emoji na Home/TopBar/Perfil:** usar sempre os ícones SVG de `src/components/AsterianIcons.tsx`.

## Componentes Reutilizáveis da Home
- `src/components/AsterianIcons.tsx` — ícones SVG lineares/metálicos temáticos (zero emoji).
- `src/components/AvatarBadge.tsx` — avatar circular com moldura ornamental parametrizada.
- `src/components/FactionCrest.tsx` — brasões dos 5 povos reutilizando `public/assets/imperial/{humanos,elfos,eterianos,orcs,anoes}.webp`.
- `src/components/ProfileModal.tsx` + `src/services/profile.ts` — personalização local (`g5c_profile_v1`): 10 avatares gratuitos (reaproveitando `public/assets/extracted/heroes/`), 6 molduras e 6 títulos desbloqueáveis por conquistas reais, brasão e estatísticas reais de `PlayerProgress`.
- `src/components/TopBar.tsx` — barra superior com avatar, nome real, nível/XP do Passe (`passLevel`/`passXpForLevel`), saldo real de Ouro e Fragmentos da facção ativa, sino de recompensas/notificações, áudio rápido e Configurações.

## Assets Opcionais para Próxima Iteração Visual
- Ícones ilustrados em PNG transparente (`128×128`) para os 7 botões secundários do menu (pergaminho lacrado, elmo, leque de cartas, grimório, cristal, estandarte, livro aberto) caso queira substituir os SVGs atuais por arte pintada.
- Molduras de avatar pintadas em PNG transparente (`256×256`) caso queira relevo metálico além do SVG atual.

## Invariantes
- Nunca inventar saldos, gemas, níveis ou monetização fora de `PlayerProgress`.
- Preservar áreas seguras (`env(safe-area-inset-*)`), alvos de toque confortáveis e ausência de rolagem horizontal em `360×800`, `390×844` e `430×932`.
