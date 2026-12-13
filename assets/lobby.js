// A interface cinematográfica vive em um documento isolado para preservar o CSS do combate.
(function () {
  const menu = document.getElementById('tutMenu');
  const back = document.createElement('button');
  back.className = 'btn primary';
  back.textContent = '← Menu principal';
  menu.prepend(back);
  let frame;
  function openLobby() {
    if (frame || menu.classList.contains('hidden')) return;
    delete menu.dataset.section;
    audioStopMusic();
    frame = document.createElement('iframe');
    frame.id = 'cinematicLobby';
    frame.title = 'Guerra das Cinco Coroas — Menu principal';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#100f14;z-index:2147483646';
    frame.src = 'previa/code/lobby-showcase.html?v=5';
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
        if (code) document.getElementById("pvpCodeInput").value = code.trim().toUpperCase();
      } else closeLobby();
      const tab = document.querySelector('[data-lobby-tab="'+mode+'"]');
      if (tab) tab.click();

      back.focus();
    }
  };
  if (location.protocol !== 'file:' && !location.search.includes('classic=1')) openLobby();
  else if (location.protocol === 'file:') back.hidden = true;
})();
