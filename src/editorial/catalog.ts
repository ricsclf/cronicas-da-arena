import type { FactionId } from "@factions/types";
import type { AmbiencePeriod } from "@services/audio";
import migracao54Raw from "./migracao-54.json";
import type {
  CardAuditEntry,
  CardEditorialMeta,
  EditorialTimelineEvent,
  EditorialTraditionEntry,
  EncyclopediaRef,
  FactionEditorialMeta,
  HeroEditorialMeta,
  Migracao54File,
  Migracao54Record,
} from "./types";
import inventory135Raw from "./inventory-135.json";

const migData = migracao54Raw as Migracao54File;

export function toPublicAssetUrl(rawPath: string): string {
  const clean = rawPath.replace(/^\/+/, "");
  if (clean.startsWith("public/")) {
    return "/" + clean.slice("public/".length);
  }
  return "/" + clean;
}

export const MIGRACAO_54_RECORDS: readonly Migracao54Record[] = migData.cards;

const CARD_DETAIL_OVERRIDES: Record<string, string> = {
  v4: "Sacrifique seu aliado mais fraco: o ATK dele vai para um aliado sorteado e a DEF para outro sorteado.",
  v5: "Elimine um capanga inimigo de custo 3 ou menos e cure seu herói pelo custo dele.",
  v7: "Sacrifique seus outros aliados e traga-os de volta como Ecos com os atributos atuais.",
  v9: "Roube um capanga inimigo para o seu lado; com o campo cheio, ele morre e cura seu herói pelo custo dele.",
  v11: "Sacrifique seus outros aliados e herde o ATK, a DEF e a Vida atuais de cada um.",
  v12: "Passiva: todo dano que seu herói sofrer, o herói inimigo sofre igual.",
  v14: "Passiva: sempre que um aliado morrer, ganhe +1 de ATK.",
  v15: "Destrua um capanga inimigo de ATK 3 ou menos; à noite, compre 1 carta.",
  v17: "Roube 5 de vida do herói inimigo.",
  v18: "Ao morrer, invoque um Servo do Véu 3/1/1 no lugar dele.",
  vs2: "Cause 3 de dano a todos os capangas e aos dois heróis.",
  vs3: "Seu herói ganha 6 de escudo.",
  vs4: "Destrua todos os capangas; o custo total dos seus aliados vira dano ao herói inimigo.",
  vs6: "Cause 4 de dano a todos os capangas inimigos e cure até 5 pelo dano causado.",
  vs7: "Cause 1 de dano a um capanga inimigo e cure seu herói em 3.",
  vs8: "Sacrifique um aliado e compre 2 cartas.",
  vs9: "O próximo round será às 18h, noite.",
  w3: "À meia-noite, ganhe +2/+2/+2 — dura das 00h às 06h.",
  w5: "Sacrifique um orc aliado para herdar seu ATK e DEF; à meia-noite, herde o dobro.",
  w6: "Cause 4 de dano a todos os capangas inimigos; à meia-noite, 6.",
  w7: "À meia-noite, seus aliados ganham ataque duplo.",
  w8: "À meia-noite, dobre ATK, DEF e Vida dos seus aliados.",
  w9: "Infiltra-se no lado inimigo por 2 rodadas; ao fim, mata todos os capangas daquele lado e a si mesmo.",
  w10: "Elimine um capanga inimigo.",
  w11: "Passiva: no começo do seu turno, invoque um Vigia; à meia-noite, um Bruto.",
  w14: "O capanga inimigo com maior DEF perde 2 de DEF.",
  w15: "Todos os orcs aliados ganham +2 de ATK permanentes.",
  w16: "Cause 6 de dano a um capanga inimigo; à meia-noite, 8.",
  w17: "Outros orcs aliados ganham +2 de DEF; à meia-noite, +4.",
  ws4: "Avance o relógio em 6h.",
  ws6: "Nesta rodada, capangas inimigos não contra-atacam.",
  ws8: "Cause 3 de dano a um capanga inimigo; à meia-noite, 5.",
  ws9: "Cause 8 de dano a um capanga inimigo; à meia-noite, 11.",
};

export const BASE_FACTION_ENCYCLOPEDIA: Record<FactionId, EncyclopediaRef> = {
  human: {
    canonId: "civ-velaria-coroa-humana",
    repoPath: "lore/civilizacoes/civ-velaria-coroa-humana.md",
    status: "canonico",
    people: "Humanos",
    affinity: "Solar",
    institution: "Legião da Coroa",
    era: "Pós-Queda (Ano 137)",
  },
  elf: {
    canonId: "civ-verdemora-elfos",
    repoPath: "lore/civilizacoes/civ-verdemora-elfos.md",
    status: "canonico",
    people: "Elfos",
    affinity: "Alquímica · Diurna",
    institution: "Sentinelas de Verdemora",
    era: "Pós-Queda (Ano 137)",
  },
  vampire: {
    canonId: "civ-eterianos",
    repoPath: "lore/civilizacoes/civ-eterianos.md",
    status: "canonico",
    people: "Eterianos",
    affinity: "Lunar",
    institution: "Culto Lunar",
    era: "Pós-Queda (Ano 137)",
  },
  werewolf: {
    canonId: "civ-orcs",
    repoPath: "lore/civilizacoes/civ-orcs.md",
    status: "canonico",
    people: "Orcs",
    affinity: "Noite profunda",
    institution: "Clãs da Noite Profunda",
    era: "Pós-Queda (Ano 137)",
  },
  dwarf: {
    canonId: "civ-cidadelas-de-ferrolume",
    repoPath: "lore/civilizacoes/civ-cidadelas-de-ferrolume.md",
    status: "canonico",
    people: "Anões",
    affinity: "Rúnica",
    institution: "Guilda das Nove Forjas",
    era: "Pós-Queda (Ano 137)",
  },
};

export const CARD_EDITORIAL_BY_ID: Record<string, CardEditorialMeta> = Object.fromEntries(
  migData.cards.map((rec) => {
    const meta: CardEditorialMeta = {
      id: rec.id,
      legacyName: rec.old,
      name: rec.name,
      role: rec.role,
      text: rec.text,
      detail: CARD_DETAIL_OVERRIDES[rec.id],
      artCode: rec.art,
      artPath: toPublicAssetUrl(rec.path),
      artStatus: rec.status,
      encyclopedia: {
        canonId: rec.lore,
        repoPath: `lore/civilizacoes/${rec.lore}.md`,
        status: "provisorio",
        people: rec.people,
        affinity: rec.affinity,
        institution: rec.institution,
        era: rec.era ?? "Pós-Queda (Ano 137)",
      },
    };
    return [rec.id, meta];
  }),
);

const inv135Data = inventory135Raw as { cards: CardAuditEntry[] };

export const INVENTORY_135_CARDS: readonly CardAuditEntry[] = inv135Data.cards;
export const INVENTORY_135_BY_ID: Readonly<Record<string, CardAuditEntry>> = Object.fromEntries(
  inv135Data.cards.map((c) => [c.id, c]),
);

export const FACTION_EDITORIAL: Record<FactionId, FactionEditorialMeta> = {
  human: {
    id: "human",
    legacyName: "Humanos",
    name: "Humanos",
    realm: "Reino de Solária (capital Velária)",
    militaryOrg: "Legião da Coroa",
    civilOrg: "Conselho Solar · Culto Solar",
    dissidentOrg: "Os Esquecidos · Irmandade dos Sem-Coroa",
    visualFamily: "Linho marfim, aço escovado, bronze de latão e arcos de Asterian",
    conflict: "A estabilidade prometida sobre a Calamidade exige mobilização contínua e controle das barreiras.",
    quote: "Do Reino de Solária, sediado em Velária, o Conselho Solar e a Legião sustentam as antigas Estradas Reais de Asterian.",
    accent: "#D4B25A",
    scenarioSrc: "/previa/scenarios/scenario-human.webp",
    crownArtSrc: "/previa/art/race-human.webp",
    badgeSrc: "/previa/art/race-human.webp",
    passiveTitle: "Disciplina da Legião",
    passiveText: "Gritos de Guerra numéricos ganham +3 de dia; à noite, sem bônus.",
    fragName: "Fragmentos Humanos",
    unlockPhase: 1,
    artStatus: "Aprovada",
    artNote: "Identidade visual em transição para o Renascimento Arcano do Reino de Solária.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.human,
  },
  elf: {
    id: "elf",
    legacyName: "Elfos",
    name: "Elfos",
    realm: "Florestas de Verdemora",
    militaryOrg: "Sentinelas de Verdemora",
    civilOrg: "Círculo Alquímico",
    dissidentOrg: "Ordem da Raiz Partida",
    visualFamily: "Vidro soprado, fibras vegetais, pedra purificada e água luminosa",
    conflict: "Quem protege o Elixir e os ecossistemas contra os excessos do éter decide a quem eles chegam.",
    quote: "Sob o Círculo Alquímico, Verdemora refina o Elixir e lê os ciclos da Ressonância Cósmica para conter o desgaste do mundo.",
    accent: "#3D8A58",
    scenarioSrc: "/previa/scenarios/scenario-elf.webp",
    crownArtSrc: "/previa/art/coroa-elf.webp",
    badgeSrc: "/previa/art/race-elf.webp",
    passiveTitle: "Seiva Alquímica",
    passiveText: "+1 de elixir extra por rodada, só de dia.",
    fragName: "Fragmentos Élficos",
    unlockPhase: 0,
    artStatus: "Aprovada",
    artNote: "Identidade visual alinhada a Verdemora e ao Círculo Alquímico.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.elf,
  },
  vampire: {
    id: "vampire",
    legacyName: "Vampiros",
    name: "Eterianos",
    realm: "Santuários do Culto Lunar",
    militaryOrg: "Ordem da Brecha (ala expansionista)",
    civilOrg: "Culto Lunar",
    dissidentOrg: "Observadores Éticos · Dissidentes do Véu",
    visualFamily: "Lápis-lazúli, observatórios astrais, prata fosca e marcas do éter",
    conflict: "A moralidade é individual: apenas uma organização expansionista defende propagar a Calamidade, em tensão com correntes eterianas distintas.",
    quote: "Originados de humanos transformados pelo éter desestabilizado, os Eterianos vivem o Culto Lunar com escolhas morais individuais.",
    accent: "#8A2E3F",
    scenarioSrc: "/previa/scenarios/scenario-vampire.webp",
    crownArtSrc: "/previa/scenarios/scenario-vampire.webp",
    badgeSrc: "/previa/scenarios/scenario-vampire.webp",
    passiveTitle: "Ressonância Lunar & Desgaste Solar",
    passiveText:
      "Aliado morto cura você pelo custo dele; de dia (06h–17:59), o desgaste solar causa 6 de dano por rodada; à noite, recupera 2 de vida por rodada.",
    fragName: "Fragmentos Eterianos",
    unlockPhase: 2,
    artStatus: "Cenário provisório",
    artNote:
      "Cenário lunar reaproveitado provisoriamente; brasão (race-vampire.webp) e relicário (coroa-vampire.webp) antigos possuem iconografia de morcego e aguardam substituição definitiva.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.vampire,
  },
  werewolf: {
    id: "werewolf",
    legacyName: "Lobisomens",
    name: "Orcs",
    realm: "Terras Livres e Fronteiras",
    militaryOrg: "Clãs da Noite Profunda",
    civilOrg: "Conselho dos Clãs Orcs",
    dissidentOrg: "Sentinelas Independentes",
    visualFamily: "Cantaria reaproveitada, estacadas de fronteira, couro tratado e bronze tribal",
    conflict: "Comunidades diversas mantêm autonomia fora das capitais e valores próprios sem qualquer determinismo moral.",
    quote: "Descendentes de populações élficas transformadas pelo éter na Era Imperial, os clãs Orcs preservam autonomia e despertam vigor sob a Meia-Noite.",
    accent: "#4A7AA6",
    scenarioSrc: "/previa/scenarios/scenario-werewolf.webp",
    crownArtSrc: "/previa/scenarios/scenario-werewolf.webp",
    badgeSrc: "/previa/scenarios/scenario-werewolf.webp",
    passiveTitle: "Vigor da Noite Profunda",
    passiveText: "À meia-noite, orcs aliados em campo ganham +3/+3/+3 temporário — dura das 00h às 06h.",
    fragName: "Fragmentos Orcs",
    unlockPhase: 3,
    artStatus: "Cenário provisório",
    artNote:
      "Fortaleza orc (scenario-werewolf.webp) reaproveitada provisoriamente; artes antigas de lobo foram isoladas e aguardam produção final pós-élfica.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.werewolf,
  },
  dwarf: {
    id: "dwarf",
    legacyName: "Anões",
    name: "Anões",
    realm: "Cidadelas de Ferrolume",
    militaryOrg: "Guarda de Ferrolume",
    civilOrg: "Guilda das Nove Forjas",
    dissidentOrg: "Irmandade das Correntes Quebradas",
    visualFamily: "Bronze polido, pedra rúnica, astrolábios matemáticos e arquivos de Asterian",
    conflict: "O zelo pela reconstrução técnica e astronomia aplicada convive com uma economia sustentada por ofícios de guerra.",
    quote: "Nos arquivos e forjas sob Ferrolume, a Guilda das Nove Forjas preserva a Cosmognosia matemática e engenhos rúnicos herdados de Asterian.",
    accent: "#B66B2E",
    scenarioSrc: "/previa/scenarios/scenario-dwarf.webp",
    crownArtSrc: "/previa/art/coroa-dwarf.webp",
    badgeSrc: "/previa/art/race-dwarf.webp",
    passiveTitle: "Engenharia Ancestral",
    passiveText:
      "Espaço exclusivo em campo para uma estrutura (durabilidade 3), invocada pelo poder de herói e ativada ao passar o turno.",
    fragName: "Fragmentos Anões",
    unlockPhase: 4,
    artStatus: "Aprovada",
    artNote: "Identidade visual alinhada às Cidadelas de Ferrolume e à herança astronômica de Asterian.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.dwarf,
  },
};

const ETERIAN_PASSIVE_CANON =
  "Aliado morto cura você pelo custo dele; de dia (06h–17:59), perde 6 de vida pelo desgaste solar por rodada; à noite, recupera 2 de vida por rodada.";
const ORC_PASSIVE_CANON =
  "À meia-noite, orcs aliados em campo ganham +3/+3/+3 temporário — dura das 00h às 06h.";

export const HERO_EDITORIAL: Record<string, HeroEditorialMeta> = {
  aldric: {
    id: "aldric",
    race: "human",
    tier: "base",
    legacyName: "Comandante Aldric",
    name: "Comandante Aldric",
    org: "Legião da Coroa",
    passive: "Gritos de Guerra numéricos ganham +3 de dia; à noite, sem bônus.",
    powerName: "Eco de Guerra — 3 de elixir",
    powerText: "Reativa os Gritos de Guerra de todos os seus aliados em campo.",
    fullBodySrc: "/previa/heroes-full/aldric.webp",
    thumbSrc: "/previa/art/race-human.webp",
    portraitSrc: "/assets/extracted/heroes/aldric.webp",
    artStatus: "Aprovada",
    artNote: "Arte canônica aprovada.",
    encyclopedia: {
      canonId: "char-aldric",
      repoPath: "lore/personagens/char-aldric.md",
      status: "canonico",
      people: "Humanos",
      affinity: "Solar",
      institution: "Legião da Coroa",
      era: "Pós-Queda (Ano 137)",
    },
  },
  helena: {
    id: "helena",
    race: "human",
    tier: "heroic",
    legacyName: "Inquisidora Helena",
    name: "Inquisidora Helena",
    org: "Conselho Solar",
    passive: "Gritos de Guerra numéricos ganham +3 de dia; à noite, sem bônus.",
    powerName: "Veto de Guerra — 2 de elixir",
    powerText:
      "Bloqueia os Gritos de Guerra do oponente no próximo turno dele: os capangas dele entram em campo, mas os Gritos de Guerra não disparam.",
    fullBodySrc: "/previa/heroes-full/helena.webp",
    thumbSrc: "/previa/art/hero-helena.webp",
    portraitSrc: "/assets/extracted/heroes/helena.webp",
    artStatus: "Aprovada",
    artNote: "Arte canônica aprovada.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.human,
  },
  sylvaris: {
    id: "sylvaris",
    race: "elf",
    tier: "base",
    legacyName: "Regente Sylvaris",
    name: "Regente Sylvaris",
    org: "Sentinelas de Verdemora",
    passive: "+1 de elixir extra por rodada, só de dia.",
    powerName: "Visão da Floresta — 3 de elixir",
    powerText: "Compre 2 cartas aleatórias do seu deck.",
    fullBodySrc: "/previa/heroes-full/sylvaris.webp",
    thumbSrc: "/previa/art/race-elf.webp",
    portraitSrc: "/assets/extracted/heroes/sylvaris.webp",
    artStatus: "Aprovada",
    artNote: "Arte canônica aprovada.",
    encyclopedia: {
      canonId: "char-sylvaris",
      repoPath: "lore/personagens/char-sylvaris.md",
      status: "provisorio",
      people: "Elfos",
      affinity: "Alquímica · Diurna",
      institution: "Sentinelas de Verdemora · Círculo Alquímico",
      era: "Pós-Queda (Ano 137)",
    },
  },
  kaelith: {
    id: "kaelith",
    race: "elf",
    tier: "heroic",
    legacyName: "Sentinela Kaelith",
    name: "Sentinela Kaelith",
    org: "Círculo Alquímico",
    passive: "+1 de elixir extra por rodada, só de dia.",
    powerName: "Rajada da Reserva — mínimo 3 de elixir",
    powerText:
      "Gasta todo o seu elixir (mínimo 3) e causa dano igual ao elixir gasto a todos os capangas inimigos. Exemplo: gastou 5 de elixir → 5 de dano em cada um.",
    fullBodySrc: "/previa/heroes-full/kaelith.webp",
    thumbSrc: "/previa/art/hero-kaelith.webp",
    portraitSrc: "/assets/extracted/heroes/kaelith.webp",
    artStatus: "Aprovada",
    artNote: "Arte canônica aprovada.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.elf,
  },
  noctis: {
    id: "noctis",
    race: "vampire",
    tier: "base",
    legacyName: "Conde Noctis",
    name: "Arconte Noctis",
    org: "Culto Lunar",
    passive: ETERIAN_PASSIVE_CANON,
    powerName: "Ruptura de Essência — 0 de elixir",
    powerText: "Sacrifique um aliado e cause o custo dele em dano direto ao herói inimigo.",
    fullBodySrc: "/assets/editorial/hero-noctis.webp",
    thumbSrc: "/assets/editorial/hero-noctis.webp",
    portraitSrc: "/assets/editorial/hero-noctis.webp",
    artStatus: "Aprovada",
    artNote: "Retrato Eteriano aprovado para Arconte Noctis.",
    encyclopedia: {
      canonId: "civ-eterianos",
      repoPath: "lore/civilizacoes/civ-eterianos.md",
      status: "provisorio",
      people: "Eterianos",
      affinity: "Lunar",
      institution: "Culto Lunar",
      era: "Pós-Queda (Ano 137)",
    },
  },
  dracula: {
    id: "dracula",
    race: "vampire",
    tier: "heroic",
    legacyName: "Drácula",
    name: "Vesperion, Portador da Brecha",
    org: "Ordem da Brecha · Culto Lunar",
    passive: ETERIAN_PASSIVE_CANON,
    powerName: "Dominação — 9 de elixir",
    powerText: "Elimina um capanga inimigo e recupera vida igual ao custo dele.",
    fullBodySrc: "/assets/editorial/hero-dracula.webp",
    thumbSrc: "/assets/editorial/hero-dracula.webp",
    portraitSrc: "/assets/editorial/hero-dracula.webp",
    artStatus: "Aprovada",
    artNote: "Retrato Eteriano aprovado para Vesperion, Portador da Brecha.",
    encyclopedia: {
      canonId: "civ-eterianos",
      repoPath: "lore/civilizacoes/civ-eterianos.md",
      status: "provisorio",
      people: "Eterianos",
      affinity: "Lunar",
      institution: "Ordem da Brecha",
      era: "Pós-Queda (Ano 137)",
    },
  },
  fenris: {
    id: "fenris",
    race: "werewolf",
    tier: "base",
    legacyName: "Fenris, o Alfa",
    name: "Korgath, Arauto da Noite",
    org: "Clãs da Noite Profunda",
    passive: ORC_PASSIVE_CANON,
    powerName: "Apressar a Noite — 1 de elixir",
    powerText: "Avança o relógio em +3h imediatamente.",
    fullBodySrc: "/assets/editorial/hero-fenris.webp",
    thumbSrc: "/assets/editorial/hero-fenris.webp",
    portraitSrc: "/assets/editorial/hero-fenris.webp",
    artStatus: "Temporária (teste)",
    artNote:
      "Arte temporária gerada para teste interno (/assets/editorial/hero-fenris.webp); substituir quando a identidade visual definitiva for produzida.",
    encyclopedia: {
      canonId: "civ-orcs",
      repoPath: "lore/civilizacoes/civ-orcs.md",
      status: "provisorio",
      people: "Orcs",
      affinity: "Noite profunda",
      institution: "Clãs da Noite Profunda",
      era: "Pós-Queda (Ano 137)",
    },
  },
  luna: {
    id: "luna",
    race: "werewolf",
    tier: "heroic",
    legacyName: "Luna, a Vigia",
    name: "Zara, Sentinela do Eclipse",
    org: "Sentinelas do Eclipse",
    passive: ORC_PASSIVE_CANON,
    powerName: "Emboscada da Noite — 2 de elixir",
    powerText:
      "Dá Investida a um capanga aliado à escolha, sem limite de custo. À meia-noite, ele também ganha +3 de ATK — dura das 00h às 06h.",
    fullBodySrc: "/assets/editorial/hero-luna.webp",
    thumbSrc: "/assets/editorial/hero-luna.webp",
    portraitSrc: "/assets/editorial/hero-luna.webp",
    artStatus: "Temporária (teste)",
    artNote:
      "Arte temporária gerada para teste interno (/assets/editorial/hero-luna.webp); substituir quando a identidade visual definitiva for produzida.",
    encyclopedia: {
      canonId: "civ-orcs",
      repoPath: "lore/civilizacoes/civ-orcs.md",
      status: "provisorio",
      people: "Orcs",
      affinity: "Noite profunda",
      institution: "Sentinelas do Eclipse",
      era: "Pós-Queda (Ano 137)",
    },
  },
  thorgar: {
    id: "thorgar",
    race: "dwarf",
    tier: "base",
    legacyName: "Thorgar, o Engenheiro Real",
    name: "Thorgar, Guardião das Runas",
    org: "Guilda das Nove Forjas · Cidadelas de Ferrolume",
    passive:
      "Engenharia Ancestral: você tem um espaço exclusivo em campo para uma estrutura, invocada pelo poder de herói. Ela ativa ao apertar Passar turno consumindo 1 de durabilidade — sempre antes de qualquer capanga atacar.",
    powerName: "Torre Rúnica — 3 de elixir",
    powerText:
      "Invoca a Torre Rúnica (durabilidade 3): ao apertar Passar turno, antes de qualquer capanga atacar, ela causa 2 de dano a todos os capangas inimigos, consumindo 1 de durabilidade. Nova estrutura substitui a anterior.",
    fullBodySrc: "/previa/heroes-full/thorgar.webp",
    thumbSrc: "/previa/art/race-dwarf.webp",
    portraitSrc: "/assets/extracted/heroes/thorgar.webp",
    artStatus: "Aprovada",
    artNote: "Título padronizado provisoriamente com o Codex de Asterian ('Thorgar, Guardião das Runas'); ID 'thorgar' preservado.",
    encyclopedia: {
      canonId: "char-thorgar",
      repoPath: "lore/personagens/char-thorgar.md",
      status: "provisorio",
      people: "Anões",
      affinity: "Rúnica · Cosmognosia",
      institution: "Guilda das Nove Forjas",
      era: "Pós-Queda (Ano 137)",
    },
  },
  brunhilda: {
    id: "brunhilda",
    race: "dwarf",
    tier: "heroic",
    legacyName: "Brunhilda, a Mestra da Forja",
    name: "Brunhilda, a Mestra da Forja",
    org: "Guilda das Nove Forjas",
    passive:
      "Engenharia Ancestral: você tem um espaço exclusivo em campo para uma estrutura, invocada pelo poder de herói. Ela ativa ao apertar Passar turno consumindo 1 de durabilidade — sempre antes de qualquer capanga atacar.",
    powerName: "Forja Ancestral — 3 de elixir",
    powerText:
      "Invoca a Forja Ancestral (durabilidade 3): ao apertar Passar turno, antes de qualquer capanga atacar, sua heroína ganha +2 de escudo e os capangas inimigos perdem 1 de ATK permanente (mínimo 0), consumindo 1 de durabilidade. Nova estrutura substitui a anterior.",
    fullBodySrc: "/previa/heroes-full/brunhilda.webp",
    thumbSrc: "/previa/art/hero-brunhilda.webp",
    portraitSrc: "/assets/extracted/heroes/brunhilda.webp",
    artStatus: "Aprovada",
    artNote: "Arte canônica aprovada.",
    encyclopedia: BASE_FACTION_ENCYCLOPEDIA.dwarf,
  },
};

export interface EditorialClockPeriod {
  id: AmbiencePeriod;
  hour: number;
  label: string;
  shortLabel: string;
  phase: string;
  isDay: boolean;
  ruleNote: string;
}

export const EDITORIAL_CLOCK_PERIODS: readonly EditorialClockPeriod[] = [
  {
    id: "dawn",
    hour: 6,
    label: "06H · ALVORADA",
    shortLabel: "06h Alvorada",
    phase: "Dia (06h–17:59)",
    isDay: true,
    ruleNote:
      "A Ressonância Cósmica diurna desperta na alvorada: bônus de Verdemora (+1 elixir/rodada) e da Legião de Solária (+2 em Gritos numéricos) entram em vigor; Eterianos sofrem 5 de desgaste solar no início do turno.",
  },
  {
    id: "day",
    hour: 12,
    label: "12H · DIA",
    shortLabel: "12h Dia",
    phase: "Dia (06h–17:59)",
    isDay: true,
    ruleNote:
      "Pleno sol sobre as ruínas: Elfos refinam o Elixir (+1/rodada) e Solária sustenta disciplina máxima em Gritos de Guerra, sob o olhar do Culto Solar.",
  },
  {
    id: "dusk",
    hour: 18,
    label: "18H · CREPÚSCULO",
    shortLabel: "18h Crepúsculo",
    phase: "Noite (18h–05:59)",
    isDay: false,
    ruleNote:
      "A virada noturna das 18h encerra o desgaste solar nos Eterianos do Culto Lunar, enquanto Gritos numéricos de Solária recuam para +1.",
  },
  {
    id: "night",
    hour: 21,
    label: "21H · NOITE",
    shortLabel: "21h Noite",
    phase: "Noite (18h–05:59)",
    isDay: false,
    ruleNote:
      "Vigília astronômica: às 21h os sinais da fronteira anunciam a proximidade da meia-noite na Ressonância Cósmica. Um único Apressar a Noite traz as 00h.",
  },
  {
    id: "midnight",
    hour: 0,
    label: "00H · MEIA-NOITE",
    shortLabel: "00h Meia-Noite",
    phase: "Janela da Meia-Noite (00h–06h)",
    isDay: false,
    ruleNote:
      "Noite Profunda (00h–06h): a resposta física etérica dos clãs Orcs em campo desperta (+3/+3/+3 temporário, dura das 00h às 06h).",
  },
];

export interface EditorialTutorialPhase {
  n: 1 | 2 | 3 | 4 | 5;
  race: FactionId;
  org: string;
  title: string;
  focus: string;
  statusLabel: string;
  rewardSummary: string;
}

export const EDITORIAL_TUTORIAL_PHASES: readonly EditorialTutorialPhase[] = [
  {
    n: 1,
    race: "elf",
    org: "Sentinelas de Verdemora · Círculo Alquímico",
    title: "Elfos — Elixir e cartas",
    focus: "Gestão de Elixir, invocação de capangas, feitiços imediatos e fase de ataque.",
    statusLabel: "Fase 1 · Fundamentos",
    rewardSummary: "Desbloqueia Solária (Humanos) + 10 invocações grátis humanas",
  },
  {
    n: 2,
    race: "human",
    org: "Reino de Solária · Legião da Coroa",
    title: "Humanos — Grito de Guerra",
    focus: "Efeitos de entrada ao jogar capangas e disciplina tática de Solária.",
    statusLabel: "Fase 2 · Sinergia",
    rewardSummary: "Desbloqueia Eterianos + 10 invocações grátis eterianas",
  },
  {
    n: 3,
    race: "vampire",
    org: "Culto Lunar · Ordem da Brecha",
    title: "Eterianos — O relógio e a noite",
    focus: "Avanço de 3h por rodada, desgaste solar diurno, cura por aliado caído e Ruptura de Essência.",
    statusLabel: "Fase 3 · Culto Lunar",
    rewardSummary: "Desbloqueia Orcs + 10 invocações grátis orcs",
  },
  {
    n: 4,
    race: "werewolf",
    org: "Clãs da Noite Profunda · Terras Livres",
    title: "Orcs — A meia-noite",
    focus: "Às 21h na fronteira: uso de Apressar a Noite e preparação para a janela da meia-noite (00h–06h).",
    statusLabel: "Fase 4 · Noite Profunda",
    rewardSummary: "Desbloqueia Ferrolume (Anões) + 10 invocações grátis anãs + 100 ouro",
  },
  {
    n: 5,
    race: "dwarf",
    org: "Ferrolume · Engenharia Ancestral",
    title: "Anões — Estruturas",
    focus: "Estrutura no campo junto dos capangas, cristais de durabilidade e habilidade do herói que a invoca.",
    statusLabel: "Fase 5 · Engenharia",
    rewardSummary: "+100 ouro",
  },
];

export const EDITORIAL_KEYWORDS_PATCH: Record<string, string> = {
  "DEF (escudo)":
    "Nos capangas, a DEF absorve o dano antes da Vida e se consome ao absorver — não regenera sozinha. Exemplo: capanga com DEF 2 e Vida 4 que sofre 5 de dano fica com DEF 0 e Vida 1.",
  Escudo:
    "Absorve dano de capangas e feitiços antes da vida do herói — inclusive o dano auto-infligido da Ruptura de Contenção.",
  "Meia-Noite": "A meia-noite dos Orcs dura das 00h às 06h, dois turnos, sem acumular.",
  Sacrifício: "Elimina um aliado em campo; em Eterianos, cura seu herói pelo custo dele.",
};

export const EDITORIAL_TIMELINE_EVENTS: readonly EditorialTimelineEvent[] = [
  {
    period: "Era Imperial · Império de Asterian",
    canonId: "evt-imperio-asterion",
    fact: "Monarquia institucional cosmopolita nascida de um reino humano; unia soberania comum, circulação por mérito, bibliotecas, observatórios e o Culto aos Astros.",
    tension: "Liberdade administrativa local coexistia com veto estrito à oposição política contra a unidade imperial.",
  },
  {
    period: "Revolução Etérica",
    canonId: "evt-revolucao-eterica",
    fact: "A exploração em larga escala do Éter primordial multiplicou a prosperidade, mas gerou quatro crises interdependentes: ambiental, biológica (originando Eterianos e Orcs), econômica e política.",
    tension: "Os métodos e escalas exatos da exploração imperial do éter permanecem em aberto no cânone.",
  },
  {
    period: "A Grande Calamidade",
    canonId: "evt-grande-calamidade",
    fact: "Processo contínuo de desgaste ecológico, biológico e arcano ligado ao éter desestabilizado, parcialmente contido por barreiras e ainda ativo no Ano 137.",
    tension: "Cada potência interpreta o fenômeno conforme seus interesses políticos e religiosos.",
  },
  {
    period: "A Queda · Ano 0",
    canonId: "evt-queda-da-coroa",
    fact: "Desintegração multicausal do Império de Asterian após o agravamento das quatro crises, movimentos separatistas e pressões nas fronteiras.",
    tension: "O acontecimento específico do Ano 0 e os tratados contraditórios de fronteira seguem em disputa.",
  },
  {
    period: "Regressão Tecnológica",
    canonId: "evt-regressao-tecnologica",
    fact: "Queda desigual do domínio técnico e astronômico após o Ano 0: poucas instituições (como Ferrolume e Verdemora) preservaram instrumentos e tratados de Asterian.",
    tension: "Muitos povos operam ruínas e engenhos imperiais que já não sabem fabricar do zero.",
  },
  {
    period: "Ano 137 · Presente",
    canonId: "loc-vale-disputado",
    fact: "Três potências herdeiras (Reino de Solária, Verdemora e Ferrolume) e dois povos transformados pelo éter (Eterianos e Orcs) disputam rotas, recursos e a Ressonância Cósmica.",
    tension: "Nenhuma espécie é moralmente uniforme: a moralidade é sempre individual.",
  },
];

export const EDITORIAL_TRADITIONS: readonly EditorialTraditionEntry[] = [
  {
    id: "culto-aos-astros",
    canonId: "rel-culto-aos-astros",
    title: "Culto aos Astros",
    category: "Tradição Imperial",
    summary: "Contemplação astronômica e filosófica de Asterian que via os astros como expressão da unidade primordial e inteligível do cosmos.",
  },
  {
    id: "culto-solar",
    canonId: "rel-culto-solar",
    title: "Culto Solar",
    category: "Reino de Solária",
    summary: "Associado ao Sol, à vitalidade e à preservação da vida em Velária e nas cidades de Solária — sem determinismo nem dualismo simplista.",
  },
  {
    id: "culto-lunar",
    canonId: "rel-culto-lunar",
    title: "Culto Lunar",
    category: "Sociedade Eteriana",
    summary: "Interpreta a mutação etérica como transcendência além dos limites biológicos originais; convive com diversidade moral entre Eterianos.",
  },
  {
    id: "eter-primordial",
    canonId: "mag-eter-primordial",
    title: "Éter Primordial",
    category: "Cosmologia",
    summary: "Fundamento da realidade do qual matéria, energia e consciência derivam — também referido como energia ancestral.",
  },
  {
    id: "ressonancia-cosmica",
    canonId: "mag-ressonancia-cosmica",
    title: "Ressonância Cósmica",
    category: "Ciclo & Relógio 24h",
    summary: "Base editorial para a alternância entre Dia (06h–17:59), Noite (18h–05:59) e Meia-Noite (00h–06h) compartilhada na Arena.",
  },
  {
    id: "cosmognosia",
    canonId: "fil-cosmognosia",
    title: "Cosmognosia",
    category: "Saber Unificado",
    summary: "Tradição de Asterian que integrava filosofia, matemática celeste, alquimia e engenharia rúnica em bibliotecas e observatórios.",
  },
];

export const EDITORIAL_OPEN_QUESTIONS: readonly string[] = [
  "Os métodos técnicos e dispositivos exatos pelos quais o Império de Asterian explorava o éter permanecem em aberto.",
  "A forma como ocorre a reprodução dos Eterianos e a eventual transmissão de traços etéricos segue sem definição fechada.",
  "O funcionamento completo das barreiras de contenção pós-imperiais permanece em aberto na esfera pública.",
];

export const EDITORIAL_WORLD_META = {
  title: "The Fall of Asterian",
  tagline: "Sobre os vestígios de Asterian, a disputa pelo éter e pelo tempo continua.",
  era: "Ano 137 após a Queda",
  kicker: "Codex de Asterian · Ano 137 pós-Queda",
  summary:
    "Após a Revolução Etérica e a desintegração multicausal do Império de Asterian em meio à Grande Calamidade, três grandes potências (Reino de Solária, Verdemora e Ferrolume) e dois povos transformados pelo éter (Eterianos e Orcs) disputam estradas, saber e o pulso da Ressonância Cósmica.",
} as const;
