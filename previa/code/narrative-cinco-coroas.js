/* ==========================================================================
   Guerra das Cinco Coroas — Adaptacao Narrativa & Canon do Universo (v0.2)
   Sincronizado com:
   - biblia-do-universo.md (Ano 137, organizacoes dos 5 povos, piloto Vau da Lua)
   - ricsclf/cronicas-da-arena main (45d9a27c): Heroico (#54e0ff), Helena 2 elx,
     Kaelith Rajada da Reserva, Luna Emboscada Lunar, Anoes no Passar turno,
     Passe de Batalha (7 semanas, 50 niveis) e Login Diario (30d + Novato 7d)
   Exporta: window.NARRATIVE_C5C
   ========================================================================== */
(function (global) {
  "use strict";

  var NARRATIVE_C5C = {
    meta: {
      title: "Guerra das Cinco Coroas",
      tagline: "A coroa caiu. A guerra permaneceu.",
      era: "Ano 137 após a Queda",
      kicker: "A coroa caiu. A guerra permaneceu. · Ano 137",
      summary:
        "A Coroa Primordial unificou o mundo conhecido antes de ruir sem sucessor. " +
        "Hoje, cinco povos disputam suas estradas, fortalezas e o pulso do relógio compartilhado.",
      version: "0.2"
    },

    rarities: {
      base: { id: "base", label: "Herói Base", color: "#EAD296" },
      heroic: { id: "heroic", label: "Heroico", color: "#54e0ff" }
    },

    timeline: [
      {
        period: "Antes da Queda",
        fact: "A Coroa Primordial unificou boa parte do mundo conhecido; os cinco povos compartilhavam cidades, rotas e instituições.",
        tension: "Cada corte ensina uma versão da unificação, mas tratados preservados na fronteira contradizem todas."
      },
      {
        period: "Ano 0 após a Queda",
        fact: "O último soberano morreu sem sucessão reconhecida e cinco potências reivindicaram seu legado.",
        tension: "A causa da morte e a intenção final do soberano permanecem em aberto."
      },
      {
        period: "Ano 137 · Presente",
        fact: "A guerra organiza a economia, o ensino e a vida cívica; os reinos seguem dependendo dos povos que combatem.",
        tension: "Quem perderia poder se a paz durasse uma geração?"
      }
    ],

    deckRules: {
      totalCards: 12,
      minions: 8,
      spells: 4,
      racePoolSize: 27,
      startingHp: 30,
      maxBoardMinions: 4,
      maxCardsRescued: 30,
      clockStepHours: 3,
      summary:
        "Decks de 12 cartas (8 capangas + 4 feitiços) dentre 27 cartas do povo. " +
        "Herói inicia com 30 de vida, limite de 4 capangas em campo e até 30 cartas resgatadas antes da fadiga."
    },

    clockPeriods: [
      {
        id: "dawn",
        hour: 6,
        label: "06H · ALVORADA",
        shortLabel: "06h Alvorada",
        phase: "Dia (06h–17:59)",
        icon: "#icon-dawn",
        isDay: true,
        ruleNote: "Alvorada inicia o dia: bônus diurnos dos Elfos (+1 elixir/rodada) e da Legião (+2 em Gritos numéricos) despertam; Vampiros sofrem 5 de dano do sol no início do turno."
      },
      {
        id: "day",
        hour: 12,
        label: "12H · DIA",
        shortLabel: "12h Dia",
        phase: "Dia (06h–17:59)",
        icon: "#icon-sun",
        isDay: true,
        ruleNote: "Pleno sol na arena: Elfos mantêm +1 de elixir por rodada e a Legião da Coroa conserva força máxima em Gritos de Guerra."
      },
      {
        id: "dusk",
        hour: 18,
        label: "18H · CREPÚSCULO",
        shortLabel: "18h Crepúsculo",
        phase: "Noite (18h–05:59)",
        icon: "#icon-dusk",
        isDay: false,
        ruleNote: "A noite cai às 18h: o sol cessa de queimar os Vampiros da Casa Véspera, enquanto Gritos numéricos Humanos recuam para +1."
      },
      {
        id: "night",
        hour: 21,
        label: "21H · NOITE",
        shortLabel: "21h Noite",
        phase: "Noite (18h–05:59)",
        icon: "#icon-moon",
        isDay: false,
        ruleNote: "Vigília noturna: às 21h os sinos do Vau anunciam a proximidade da meia-noite. Um único Apressar a Lua traz as 00h."
      },
      {
        id: "midnight",
        hour: 0,
        label: "00H · MEIA-NOITE",
        shortLabel: "00h Meia-Noite",
        phase: "Janela da Meia-Noite (00h–05:59)",
        icon: "#icon-moon",
        isDay: false,
        ruleNote: "Vigília da Lua (00h–05:59): lobos aliados da Vigília do Vau recebem +3/+3/+3 temporário nas rodadas das 00h e das 03h até às 06h."
      }
    ],

    factions: [
      {
        id: "human",
        name: "Humanos",
        realm: "Velária e Estradas Reais",
        militaryOrg: "Legião da Coroa",
        civilOrg: "Conselho Solar",
        dissidentOrg: "Irmandade dos Sem-Coroa",
        visualFamily: "Aço uniforme, bronze e heráldica imperial",
        conflict: "A paz prometida exige mobilização permanente.",
        quote: "Sob o Conselho Solar, a Legião sustenta as estradas que restaram da Coroa Primordial.",
        accent: "#D4B25A",
        passiveTitle: "Disciplina da Legião",
        passiveText: "Gritos de Guerra numéricos ganham +2 de dia e +1 à noite.",
        defaultHeroId: "aldric",
        heroIds: ["aldric", "helena"]
      },
      {
        id: "elf",
        name: "Elfos",
        realm: "Florestas de Verdemora",
        militaryOrg: "Sentinelas de Verdemora",
        civilOrg: "Círculo Alquímico",
        dissidentOrg: "Ordem da Raiz Partida",
        visualFamily: "Vidro soprado, fibras vegetais e selos botânicos",
        conflict: "Quem protege os recursos naturais decide a quem eles chegam.",
        quote: "O Elixir de Verdemora sustenta pactos e cercos em toda a fronteira conhecida.",
        accent: "#3D8A58",
        passiveTitle: "Seiva Alquímica",
        passiveText: "+1 de elixir extra por rodada, só de dia.",
        defaultHeroId: "sylvaris",
        heroIds: ["sylvaris", "kaelith"]
      },
      {
        id: "vampire",
        name: "Vampiros",
        realm: "Domínios da Casa Véspera",
        militaryOrg: "Guarda Carmesim",
        civilOrg: "Casa Véspera",
        dissidentOrg: "Filhos do Crepúsculo",
        visualFamily: "Prata envelhecida e tecido carmesim",
        conflict: "As mesmas famílias que guardam a memória controlam a sucessão.",
        quote: "A Guarda Carmesim cobra o tributo de sangue quando o crepúsculo encerra a marcha solar.",
        accent: "#8A2E3F",
        passiveTitle: "Pacto de Sangue & Sol",
        passiveText: "Aliado morto cura você pelo custo dele; de dia (06h–17:59), perde 5 de vida no início do turno; à noite, o sol não queima, mas não há cura.",
        defaultHeroId: "noctis",
        heroIds: ["noctis", "dracula"]
      },
      {
        id: "werewolf",
        name: "Lobisomens",
        realm: "Vau da Lua",
        militaryOrg: "Vigília do Vau",
        civilOrg: "Conselho das Alcateias",
        dissidentOrg: "Lobos sem Lua",
        visualFamily: "Couro oleado, lã escura e fivela com meia-lua",
        conflict: "A defesa da autonomia exige obediência de quem guarda o vau.",
        quote: "Na travessia entre Verdemora e Velária, o sino dita quem passa antes da meia-noite.",
        accent: "#4A7AA6",
        passiveTitle: "Vigília da Meia-Noite",
        passiveText: "À meia-noite, lobos aliados em campo ganham +3/+3/+3 temporário — o bônus dura pelas rodadas das 00h e das 03h, até às 06h.",
        defaultHeroId: "fenris",
        heroIds: ["fenris", "luna"]
      },
      {
        id: "dwarf",
        name: "Anões",
        realm: "Cidadelas de Ferrolume",
        militaryOrg: "Guarda de Ferrolume",
        civilOrg: "Guilda das Nove Forjas",
        dissidentOrg: "Irmandade das Correntes Quebradas",
        visualFamily: "Bronze, pedra e mecanismos rúnicos",
        conflict: "A reconstrução das cidades financia oficinas que vivem da guerra.",
        quote: "A Guilda das Nove Forjas ergue bastiões rúnicos que disparam ao passar o turno antes dos ataques.",
        accent: "#B66B2E",
        passiveTitle: "Engenharia Ancestral",
        passiveText: "Espaço exclusivo em campo para uma estrutura (durabilidade 3), invocada pelo poder de herói. Ativa ao apertar Passar turno, antes de qualquer capanga atacar, consumindo 1 de durabilidade.",
        defaultHeroId: "thorgar",
        heroIds: ["thorgar", "brunhilda"]
      }
    ],

    heroes: {
      aldric: {
        id: "aldric",
        race: "human",
        tier: "base",
        tierLabel: "Herói Base · Legião da Coroa",
        name: "Comandante Aldric",
        org: "Legião da Coroa",
        img: "../heroes-full/aldric.webp",
        thumb: "../art/race-human.webp",
        passive: "Gritos de Guerra numéricos ganham +2 de dia e +1 à noite.",
        powerName: "Eco de Guerra — 3 de elixir",
        power: "echo",
        powerCost: 3,
        powerText: "Reativa os Gritos de Guerra de todos os seus aliados em campo."
      },
      helena: {
        id: "helena",
        race: "human",
        tier: "heroic",
        tierLabel: "Heroico · Conselho Solar",
        name: "Inquisidora Helena",
        org: "Conselho Solar",
        img: "../heroes-full/helena.webp",
        thumb: "../art/hero-helena.webp",
        passive: "Gritos de Guerra numéricos ganham +2 de dia e +1 à noite.",
        powerName: "Veto de Guerra — 2 de elixir",
        power: "vetoBC",
        powerCost: 2,
        powerText: "Bloqueia os Gritos de Guerra do oponente no próximo turno dele: os capangas dele entram em campo, mas os Gritos de Guerra não disparam."
      },
      sylvaris: {
        id: "sylvaris",
        race: "elf",
        tier: "base",
        tierLabel: "Herói Base · Sentinelas de Verdemora",
        name: "Regente Sylvaris",
        org: "Sentinelas de Verdemora",
        img: "../heroes-full/sylvaris.webp",
        thumb: "../art/race-elf.webp",
        passive: "+1 de elixir extra por rodada, só de dia.",
        powerName: "Visão da Floresta — 3 de elixir",
        power: "draw2",
        powerCost: 3,
        powerText: "Compre 2 cartas aleatórias do seu deck."
      },
      kaelith: {
        id: "kaelith",
        race: "elf",
        tier: "heroic",
        tierLabel: "Heroico · Círculo Alquímico",
        name: "Sentinela Kaelith",
        org: "Círculo Alquímico",
        img: "../heroes-full/kaelith.webp",
        thumb: "../art/hero-kaelith.webp",
        passive: "+1 de elixir extra por rodada, só de dia.",
        powerName: "Rajada da Reserva — mínimo 3 de elixir",
        power: "elfBlast",
        powerCost: 3,
        powerText: "Gasta todo o seu elixir (mínimo 3) e causa a mesma quantidade de dano a todos os capangas inimigos, reduzido pela DEF de cada um."
      },
      noctis: {
        id: "noctis",
        race: "vampire",
        tier: "base",
        tierLabel: "Herói Base · Casa Véspera",
        name: "Conde Noctis",
        org: "Casa Véspera",
        img: "../heroes-full/noctis.webp",
        thumb: "../art/race-vampire.webp",
        passive: "Aliado morto cura você pelo custo dele; de dia (06h–17:59), perde 5 de vida no início do turno; à noite, o sol não queima, mas não há cura.",
        powerName: "Sacrifício Sanguinário — 0 de elixir",
        power: "sacrifice",
        powerCost: 0,
        powerText: "Sacrifique um aliado e cause o custo dele em dano direto ao herói inimigo."
      },
      dracula: {
        id: "dracula",
        race: "vampire",
        tier: "heroic",
        tierLabel: "Heroico · Guarda Carmesim",
        name: "Drácula",
        org: "Guarda Carmesim",
        img: "../heroes-full/dracula.webp",
        thumb: "../art/hero-dracula.webp",
        passive: "Aliado morto cura você pelo custo dele; de dia (06h–17:59), perde 5 de vida no início do turno; à noite, o sol não queima, mas não há cura.",
        powerName: "Dominação — 9 de elixir",
        power: "draculaDrain",
        powerCost: 9,
        powerText: "Elimina um capanga inimigo e recupera vida igual ao custo dele."
      },
      fenris: {
        id: "fenris",
        race: "werewolf",
        tier: "base",
        tierLabel: "Herói Base · Conselho das Alcateias",
        name: "Fenris, o Alfa",
        org: "Conselho das Alcateias",
        img: "../heroes-full/fenris.webp",
        thumb: "../art/race-werewolf.webp",
        passive: "À meia-noite, lobos aliados em campo ganham +3/+3/+3 temporário — o bônus dura pelas rodadas das 00h e das 03h, até às 06h.",
        powerName: "Apressar a Lua — 1 de elixir",
        power: "advanceMoon",
        powerCost: 1,
        powerText: "Avança o relógio em +3h imediatamente."
      },
      luna: {
        id: "luna",
        race: "werewolf",
        tier: "heroic",
        tierLabel: "Heroico · Vigília do Vau",
        name: "Luna, a Vigia",
        org: "Vigília do Vau",
        img: "../heroes-full/luna.webp",
        thumb: "../art/hero-luna.webp",
        passive: "À meia-noite, lobos aliados em campo ganham +3/+3/+3 temporário — o bônus dura pelas rodadas das 00h e das 03h, até às 06h.",
        powerName: "Emboscada Lunar — 3 de elixir",
        power: "lunaAmbush",
        powerCost: 3,
        powerText: "Dá Investida a um capanga aliado à escolha, sem limite de custo. Às 00h e 03h, os ataques dele também ignoram DEF até às 06h."
      },
      thorgar: {
        id: "thorgar",
        race: "dwarf",
        tier: "base",
        tierLabel: "Herói Base · Guarda de Ferrolume",
        name: "Thorgar, o Engenheiro Real",
        org: "Guarda de Ferrolume",
        img: "../heroes-full/thorgar.webp",
        thumb: "../art/race-dwarf.webp",
        passive: "Engenharia Ancestral: espaço exclusivo em campo para uma estrutura, invocada pelo poder de herói. Ativa ao apertar Passar turno, antes dos ataques, consumindo 1 de durabilidade.",
        powerName: "Torre Rúnica — 3 de elixir",
        power: "summonTower",
        powerCost: 3,
        powerText: "Invoca a Torre Rúnica (durabilidade 3): ao apertar Passar turno, antes de qualquer capanga atacar, causa 1 de dano a todos os capangas inimigos ignorando a DEF, consumindo 1 de durabilidade."
      },
      brunhilda: {
        id: "brunhilda",
        race: "dwarf",
        tier: "heroic",
        tierLabel: "Heroico · Guilda das Nove Forjas",
        name: "Brunhilda, a Mestra da Forja",
        org: "Guilda das Nove Forjas",
        img: "../heroes-full/brunhilda.webp",
        thumb: "../art/hero-brunhilda.webp",
        passive: "Engenharia Ancestral: espaço exclusivo em campo para uma estrutura, invocada pelo poder de herói. Ativa ao apertar Passar turno, antes dos ataques, consumindo 1 de durabilidade.",
        powerName: "Forja Ancestral — 4 de elixir",
        power: "summonForge",
        powerCost: 4,
        powerText: "Invoca a Forja Ancestral (durabilidade 3): ao apertar Passar turno, antes de qualquer capanga atacar, concede +2 de escudo à heroína e aplica -1 de DEF permanente aos capangas inimigos, consumindo 1 de durabilidade."
      }
    },

    tutorialPhases: [
      {
        n: 1,
        race: "elf",
        org: "Sentinelas de Verdemora · Círculo Alquímico",
        title: "Elfos — Elixir e cartas",
        focus: "Gestão de elixir, invocação de capangas, feitiços imediatos e fase de ataques.",
        statusLabel: "Fase 1 · Fundamentos",
        highlight: false
      },
      {
        n: 2,
        race: "human",
        org: "Legião da Coroa · Conselho Solar",
        title: "Humanos — Grito de Guerra",
        focus: "Efeitos de entrada ao jogar capangas e sinergias da Legião da Coroa.",
        statusLabel: "Fase 2 · Sinergia",
        highlight: false
      },
      {
        n: 3,
        race: "vampire",
        org: "Guarda Carmesim · Casa Véspera",
        title: "Vampiros — O relógio e a noite",
        focus: "Avanço de 3h por rodada, sol diurno, cura por aliado caído e Sacrifício Sanguinário.",
        statusLabel: "Fase 3 · Ciclo Solar",
        highlight: false
      },
      {
        n: 4,
        race: "werewolf",
        org: "Vigília do Vau · Vau da Lua",
        title: "Lobisomens — A meia-noite",
        focus: "Às 21h no Vau da Lua: Maera aciona Apressar a Lua enquanto Iven cobra o salvo-conduto antes do comboio da meia-noite (00h–05:59).",
        statusLabel: "Fase 4 · Vau da Lua",
        highlight: true
      }
    ],

    battlePass: {
      seasonTitle: "Temporada I · Sinos do Vau da Lua",
      duration: "7 semanas",
      maxLevel: 50,
      currentLevel: 14,
      xpCurrent: 340,
      xpNeeded: 500,
      tracks: ["Trilha Gratuita", "Trilha Coroada"],
      missions: [
        { id: "m1", kind: "Diária", title: "Vigília do Vau", desc: "Ative um poder de herói após as 21h ou vença 1 duelo.", reward: "+250 XP · +20 ouro" },
        { id: "m2", kind: "Diária", title: "Forjas de Ferrolume", desc: "Invoque 8 capangas com baralho de 12 cartas.", reward: "+250 XP · +20 ouro" },
        { id: "m3", kind: "Semanal", title: "Mestre do Relógio", desc: "Vença partidas em 3 povos distintos durante a semana.", reward: "+1.000 XP · +60 ouro" }
      ],
      achievements: [
        { title: "Sem Coroa, Sem Recuo", progress: "12 / 20 vitórias vs IA", reward: "+500 XP" },
        { title: "Colecionador Heroico", progress: "2 / 5 heróis heroicos", reward: "1 Giro Garantido" }
      ]
    },

    dailyLogin: {
      cycleTitle: "Ciclo Mensal · 30 Dias",
      cycleDay: 6,
      noviceTitle: "Trilha do Novato · 7 Dias",
      noviceDay: 3,
      noviceRewards: [
        { day: 1, label: "+30 Ouro", claimed: true },
        { day: 2, label: "1 Giro", claimed: true },
        { day: 3, label: "+50 Ouro", claimed: false, today: true },
        { day: 4, label: "25 Frag.", claimed: false },
        { day: 5, label: "1 Giro", claimed: false },
        { day: 6, label: "+75 Ouro", claimed: false },
        { day: 7, label: "Herói Heroico", claimed: false }
      ],
      monthlyMilestones: [
        { day: 5, label: "50 Ouro", claimed: true },
        { day: 10, label: "2 Giros", claimed: false },
        { day: 15, label: "100 Frag.", claimed: false },
        { day: 20, label: "3 Giros", claimed: false },
        { day: 25, label: "150 Ouro", claimed: false },
        { day: 30, label: "Selo Heroico", claimed: false }
      ]
    },

    pauseContexts: {
      ai: {
        id: "ai",
        label: "Batalha vs IA",
        badge: "IA pausada",
        statusText: "Processamento da inteligência artificial pausado. O relógio da partida aguarda seu retorno.",
        abandonTitle: "Abandonar batalha?",
        abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
        abandonDetail: "Contexto Batalha vs IA: a partida atual será encerrada e não contará progresso no Passe de Batalha."
      },
      pvp: {
        id: "pvp",
        label: "PvP Online",
        badge: "Tempo real · Sem pausa externa",
        statusText: "Atenção: o menu de pausa local não interrompe o turno nem o cronômetro do adversário no PvP Online.",
        abandonTitle: "Abandonar batalha?",
        abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
        abandonDetail: "Contexto PvP Online: deixar a sala agora encerra o duelo imediatamente e concede a vitória ao oponente."
      },
      tutorial: {
        id: "tutorial",
        label: "Tutorial",
        badge: "Treinamento pausado",
        statusText: "Lição guiada pausada. Retome para continuar os passos ou abandone para voltar ao menu principal.",
        abandonTitle: "Abandonar batalha?",
        abandonBody: "Você está prestes a deixar o campo de batalha. O progresso desta partida será perdido.",
        abandonDetail: "Contexto Tutorial: o progresso desta fase não será salvo e você retornará ao menu principal."
      }
    },

    gameFeelCues: [
      { id: "cardDraw", label: "Compra", hint: "Carta sacada" },
      { id: "summon", label: "Invocação", hint: "Capanga em campo" },
      { id: "attack", label: "Ataque", hint: "Golpe em alvo" },
      { id: "spell", label: "Feitiço", hint: "Efeito imediato" },
      { id: "elixir", label: "Elixir", hint: "Ganho de mana" },
      { id: "power", label: "Poder", hint: "Poder de herói" },
      { id: "turnPass", label: "Turno", hint: "Passar a vez" },
      { id: "timeShift", label: "Horário", hint: "Avanço +3h" },
      { id: "victory", label: "Vitória", hint: "Triunfo da coroa" },
      { id: "defeat", label: "Derrota", hint: "Queda do herói" }
    ]
  };

  global.NARRATIVE_C5C = NARRATIVE_C5C;
})(window);
