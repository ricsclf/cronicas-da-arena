// A interface cinematográfica vive em um documento isolado para preservar o CSS do combate.
(function () {
  const menu = document.getElementById('tutMenu');
  const back = document.createElement('button');
  back.className = 'btn primary';
  back.textContent = '← Menu principal';
  menu.prepend(back);
  let frame;
  function openLobby(reselect) {
    if(menu.dataset.section === "pvp" && pvpRoomRef && !pvpInGame){
      if(!confirm("Sair da sala atual?")) return;
      pvpLeaveRoom();
    }
    if (frame || menu.classList.contains('hidden')) return;
    delete menu.dataset.section;
    audioStopMusic();
    frame = document.createElement('iframe');
    frame.id = 'cinematicLobby';
    frame.title = 'Guerra das Cinco Coroas — Menu principal';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#100f14;z-index:2147483646';
    frame.src = 'previa/code/lobby-showcase.html?v=5';
    frame.addEventListener("load", () => {
      const doc = frame.contentDocument;
      const next = doc.getElementById("startMatchBtn");
      doc.getElementById("modePvpNextBtn").addEventListener("click",()=>next.textContent="Continuar para a sala");
      doc.getElementById("modeAiNextBtn").addEventListener("click",()=>next.textContent="Começar partida");
      if(reselect === true){
        doc.getElementById("pvpRoomCode").value = input.value;
        doc.getElementById("modePvpNextBtn").click();
        doc.querySelector('[data-faction-btn="'+pvpRace+'"]').click();
        doc.querySelector('[data-hero-btn="'+selectedHero[pvpRace]+'"]').click();
      }
    },{once:true});
    document.body.append(frame);
    document.body.style.overflow = 'hidden';
    menu.inert = true;
    frame.focus();
  }
  function closeLobby() {
    frame.remove();
    frame = null;
    menu.inert = false;
    document.body.style.overflow = '';
    audioUnlock();
  }
  back.onclick = openLobby;
  window.openCrownLobby = openLobby;
  window.crownGame = {
    gold: () => prog.gold,
    enter(mode, race, hero, diff, phase, code) {
      if (!frame) return;
      if (mode === 'tutorial') {
        if (![1,2,3,4].includes(phase)) return 'Fase indisponível.';
        if (phase > 1 && !prog.tut['p'+(phase-1)]) return 'Conclua a fase '+(phase-1)+' primeiro.';
        closeLobby();
        startTutorial(phase);
        return;
      }
      if (mode === 'ai' || mode === 'pvp') {
        if (!RACE_HEROES[race]?.includes(hero)) return 'Escolha outro herói.';
        if (!raceUnlocked(race)) return raceLockText(race);
        if (!heroUnlocked(hero)) return heroLockText(race);
        selectedHero[race] = hero;
        closeLobby();
        if (mode === 'ai') { startFreeGame(race, diff); return; }
        pvpRace = race;
        buildPvpMenu();
        input.value = (code || "").trim().toUpperCase();
      } else closeLobby();
      const tab = document.querySelector('[data-lobby-tab="'+mode+'"]');
      if (tab) tab.click();

      back.focus();
    }
  };
  const room = document.getElementById('pvpPlay');
  const input = document.getElementById('pvpCodeInput');
  const controls = room.querySelector('.pvp-actions');
  const races = document.getElementById('pvpRaces');
  const status = document.getElementById('pvpStatus');
  const style = document.createElement('style');
  style.textContent = `
  #tutMenu[data-section=pvp]{--scene:var(--realm);background-position:center}
  #tutMenu[data-section=pvp] .lobby-tabs{display:none!important}
  #tutMenu[data-section=pvp] #pvpPlay{max-width:920px;margin:auto;padding-top:clamp(18px,6vh,78px)}
  #pvpPlay .duel-hero{display:flex;align-items:center;gap:16px;margin:20px 0;background:linear-gradient(90deg,#0a1528ed,#0a152895);padding:14px;border-block:1px solid #c79e59aa}
  .duel-hero img{height:76px;width:76px;object-fit:cover;object-position:50% 20%;border:2px solid #d6b573;border-radius:50%}
  .duel-hero strong{display:block;font:600 20px Cinzel,serif;color:#ffdfa3}
  .duel-hero button{margin-left:auto}
  #pvpPlay .pvp-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:stretch}
  .duel-option{display:flex;flex-direction:column;padding:clamp(16px,3vw,32px);gap:14px;background:linear-gradient(145deg,#192d46f5,#080f1ff7);border:1px solid #e1b77370;border-top:2px solid #d5ac69;border-radius:5px}
  #pvpPlay .duel-option h4{margin:0;color:#ffe4ac;font-size:22px}
  .duel-option p{margin:0;font-size:17px;color:#e2e8ef!important}
  .duel-option .btn{margin-top:auto;min-height:48px}
  #pvpCodeInput{width:100%;height:48px;color:#ffe3ad;background:#08111f;border-radius:4px;border:1px solid #cfac6e88;letter-spacing:.25em;font-size:18px}
  #pvpStatus{background:#0d1b30;color:#fff2d6;border:1px solid #c99d57;padding:16px;margin:14px 0;font-size:16px}
  #pvpStatus .pvp-bigcode{color:#ffe29c}
  @media(max-width:700px){
    #pvpPlay .pvp-actions{grid-template-columns:1fr;gap:12px}
    #pvpPlay .duel-hero{flex-wrap:wrap;gap:10px;padding:10px}
    .duel-hero img{width:54px;height:54px}
    .duel-hero div{flex:1;min-width:145px}
    .duel-hero strong{font-size:16px}
    .duel-hero button{width:100%}
    #tutMenu[data-section=pvp] .free-play>h3{margin-top:4px}
    #pvpPlay .duel-option{gap:8px}
  }
  #game.patio-marco .board{container-type:size;align-items:center;justify-content:safe center;min-width:0}
  #game.patio-marco .board .minion{
    --fig-w:clamp(46px,min(20cqw,calc(83cqh - 32px)),138px);
    --fig-h:calc(var(--fig-w)*1.16);
    width:calc(var(--fig-w) + 10px);padding:2px 5px 6px;display:flex;align-items:center;flex-direction:column
  }
  #game.patio-marco .board .minion .mstats{left:50%;transform:translateX(-50%);bottom:14px;align-items:center;gap:clamp(2px,.5vw,9px);padding:4px 1px}
  #game.patio-marco .board .mstats .st{font-size:clamp(11px,1.1vw,17px)}
  #game.patio-marco .board .mstats .st::before{font-size:.88em}
  #game.patio-marco .minion::after{height:5px;margin-top:7px}
  @media(min-width:1024px){
    #game.patio-marco:not(.hidden){grid-template-columns:clamp(306px,25vw,380px) minmax(0,1fr) clamp(180px,16vw,248px)}
    #game.patio-marco .battlefield{padding-top:100px;padding-bottom:14px}
    #game.patio-marco .battlefield::before{height:52px;top:5px;width:162px}
    #game.patio-marco .bf-phase-pill{top:63px;max-width:40%;text-align:center}
    #game.patio-marco #diffBadge:not(.hidden){left:auto;right:clamp(160px,13vw,228px);top:18px;max-width:20vw;text-align:center;line-height:1.3;white-space:normal;background:#091527ee;color:#ffe6b2;border-color:#d5a660}
    #game.patio-marco .struct-slot:not(.hidden){position:absolute;right:2%;width:min(20%,280px);margin:0;background:#0a162be8;border:1px solid #c7a56b;z-index:5}
    #game.patio-marco #enemyStruct{top:22%}
    #game.patio-marco #playerStruct{bottom:13%;left:2%;right:auto}
    #game.patio-marco .board{padding:5px 0;gap:clamp(12px,1.6vw,28px)}
    #game.patio-marco .board .minion{--fig-w:clamp(60px,min(11cqw,calc(82cqh - 31px)),138px)}
    #game.patio-marco #playerHeroRow{width:100%;min-width:0;grid-template-columns:minmax(0,1fr) 29%;grid-template-rows:auto auto;gap:9px 8px;align-items:center;justify-items:stretch;padding:8px 0}
    #game.patio-marco #playerHeroCard{width:100%;min-width:0;gap:9px;justify-content:flex-start}
    #game.patio-marco #playerHeroName{white-space:normal;line-height:1.18;font-size:clamp(12px,1vw,15px)}
    #game.patio-marco #playerElixirTray{width:100%;min-width:0;justify-content:center;gap:6px;padding:5px 4px}
    #game.patio-marco #playerPowerBox{display:flex;align-self:stretch;align-items:center;justify-content:center;gap:8px;border-left:1px solid #c9a46e55!important;border-radius:0;padding:8px 0 0 6px}
    #game.patio-marco #playerPowerName{white-space:normal;overflow-wrap:anywhere;font-size:12px;text-align:center}
    #game.patio-marco #playerHand{justify-content:safe center;overflow-x:auto;overflow-y:hidden;padding:12px 8px;scrollbar-width:thin;min-width:0}
    #game.patio-marco #playerHand>.card{flex:0 0 clamp(92px,8vw,144px);width:clamp(92px,8vw,144px)}
    #game.patio-marco .patio-actions #endTurnBtn{min-width:170px;width:100%}
  }
  @media (min-width:900px) and (max-height:560px) {
    #game.patio-marco .battlefield { padding-top:100px; padding-bottom:14px; }
    #game.patio-marco .board { min-height:0; flex:1 1 0; padding:2px 6px; }
    #game.patio-marco .board .minion { --fig-w:clamp(44px,9svh,58px); --fig-h:calc(var(--fig-w)*1.16); }
    #game.patio-marco #enemyBoard { transform:translateY(clamp(14px,4svh,22px)); }
  }
  @media(max-width:1023px){
    #game.patio-marco .battlefield:has(.bf-phase-pill:not(.hidden)){padding-top:32px}
    #game.patio-marco .bf-phase-pill{top:4px}
    #game.patio-marco .board{padding:2px;gap:4px}
    #game.patio-marco .struct-slot img{height:30px;width:30px}
    #game.patio-marco .empty-struct .struct-info span{display:none}
  }`;
  document.head.appendChild(style);
  // A descrição continua disponível ao tocar ou usar o teclado no celular.
  ['enemyStruct', 'playerStruct'].forEach(id => {
    const structure = document.getElementById(id);
    structure.tabIndex = 0;
    structure.setAttribute('role', 'button');
    structure.addEventListener('click', () => { if (structure.title) alert(structure.title); });
    structure.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (structure.title) alert(structure.title);
      }
    });
  });
  room.querySelectorAll('.diff-step,.sub').forEach(el=>el.remove());
  room.querySelector('h3').textContent='Duelo entre amigos';
  const chosen=document.createElement('div');
  chosen.className='duel-hero';
  chosen.innerHTML='<img alt=""><div><strong></strong><span></span></div><button class="btn" type="button">Trocar herói</button>';
  chosen.querySelector('button').onclick=()=>openLobby(true);
  races.hidden=true;
  races.style.display='none';
  races.before(chosen);
  const create=document.getElementById('pvpCreateBtn');
  const join=document.getElementById('pvpJoinBtn');
  controls.querySelector('.pvp-or').remove();
  function option(title,description,...elements){
    const panel=document.createElement('div');
    panel.className='duel-option';
    const h=document.createElement('h4'),p=document.createElement('p');
    h.textContent=title;p.textContent=description;
    panel.append(h,p,...elements);controls.append(panel);
  }
  option('Convidar um amigo','Crie a sala e compartilhe o código. Você joga primeiro.',create);
  option('Entrar com código','Use os 4 caracteres do convite. Para reconectar, escolha o mesmo povo.',input,join);
  join.textContent='Entrar ou reconectar';
  document.getElementById('tabBtnPvp').addEventListener('click',()=>{
    menu.dataset.section='pvp';
    menu.scrollTop=0;
    const hero=HERO_LIST[selectedHero[pvpRace]];
    chosen.querySelector('img').src=hero.img;
    chosen.querySelector('strong').textContent=hero.name;
    chosen.querySelector('span').textContent=raceName(pvpRace)+' · '+hero.powerName.split(' — ')[0];
    menu.style.setProperty('--realm','url("previa/scenarios/scenario-'+pvpRace+'.webp")');
  });
  new MutationObserver(()=>{
    if(menu.dataset.section==='pvp' && !status.classList.contains('hidden')) status.scrollIntoView({block:'nearest'});
  }).observe(status,{childList:true,attributes:true,attributeFilter:['class']});
  if(location.protocol!=='file:' && !location.search.includes('classic=1')) openLobby();
  else if(location.protocol==='file:') back.hidden=true;
})();
