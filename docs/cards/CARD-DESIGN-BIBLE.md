# Card Design Bible — Implementação no Card Game (`ArcaneCard`)

**Fonte canônica normativa:** `cinco-coroas-universe/docs/card-design-bible.md` (`v1.0`) e `cinco-coroas-universe/docs/direcao-artistica.md`.  
**Direção artística geral:** **Renascimento Arcano Pós-Apocalíptico** (*Post-Apocalyptic Arcane Renaissance*).  
**Linguagem visual das cartas:** **Iconografia Arcana Imperial** (lâminas de tarô clássico-imperial em ouro fosco, marfim, lápis-lazúli `#0E1726` / `#132238` e acentos minerais por povo).

---

## 1. Arquitetura Escalável em 5 Camadas (`src/components/ArcaneCard.tsx`)

Nenhuma carta é gerada ou armazenada como imagem estática composta. O componente centralizado `ArcaneCard` separa estritamente a apresentação em cinco camadas independentes (`visibleLayers` opcional para inspeção e depuração):

| Camada | Identificador | Responsabilidade | Fonte de dados |
|---|---|---|---|
| **1. Ilustração Pura** | `illustration` | Pintura limpa em `object-fit: cover` com disco celeste opcional e vinheta suave — zero texto ou moldura na imagem | `card.artPath` (`EditorialCardDef`) |
| **2. Moldura Imperial** | `frame` | SVG vetorial com filete duplo dourado, estrelas cardinais (`✦`), cor do povo e gradação por raridade | `factionId` + `rarity` |
| **3. Medalhão de Custo** | `cost` | Medalhão circular superior em latão/ouro com custo em Elixir | `card.cost` |
| **4. Metadados & Cartela** | `metadata` | Cartela translúcida inferior com nome completo em `Cinzel` caixa alta, instituição/tipo e selo de raridade | `card.name` + `inventory-135.json` |
| **5. Atributos & Efeitos** | `attributes` | Emblemas modulares (`ATK`, `DEF`, `VIDA` ou `FEITIÇO`) + bloco de efeito em `inspect`/`showcase` | `card.atk / def / hp / text` |

## 2. Taxonomia & Integridade Editorial

- O inventário estruturado em [inventory-135.json](./inventory-135.json) e espelhado em [AUDIT-135-REPORT.md](./AUDIT-135-REPORT.md) cobre **todas as 135 cartas** (`27` por povo) sem alterar `src/engine/`, `src/server/`, `src/factions/*.json` ou o balanceamento (`PR #13`).
- Todos os vínculos com o Codex são validados contra `src/editorial/codex-public-ids.json` (zero referências privadas do RPG).
- Questões em aberto preservadas sem invenção canônica: mecanismos da exploração do éter, reprodução dos Eterianos e funcionamento completo das barreiras.
