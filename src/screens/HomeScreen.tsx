import { useSyncExternalStore } from "react";
import { FACTION_IDS } from "@factions/index";
import { editorialService } from "@editorial/service";
import { buildMissionBoard, summarizeMissionBoard } from "@services/missionBoard";
import { navigationService } from "@services/navigation";
import { progressionService } from "@services/progression";

const links = [
  ["modes","Jogar","M3 2l4 1 13 14-3 3L4 7zM15 20l5-5M18 18l4 4M14 9l6-6 2-1-1 5-5 5M9 14l-6 7M4 15l5 5"],
  ["missions","Missões","M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"],
  ["heroes","Heróis e povos","M4 17V10a8 8 0 0116 0v7l-5 4V11l5-2M4 9l5 2v10l-5-4M12 2v13"],
  ["decks","Decks","M8 3h12v16H8zM6 6L2 7l3 15 11-1M14 7l3 4-3 4-3-4z"],
  ["collection","Coleção","M3 3h7v8H3zM14 3h7v8h-7zM3 15h7v6H3zM14 15h7v6h-7z"],
  ["gacha","Invocações","M12 2l5 7-5 12-5-12zM12 2v19M6 11L2 8l2 9 8 4 8-4 2-9-4 3"],
  ["pass","Passe de batalha","M4 3h16v19l-8-5-8 5zM12 6l3 4-3 4-3-4z"],
  ["rules","Regras e Códice","M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9l4 1M15 10l4-1M5 13l4 1M15 14l4-1"],
] as const;
export function HomeScreen() {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const {selectedFaction} = useSyncExternalStore(navigationService.subscribe, navigationService.getSnapshot);
  const place = editorialService.getFactionNarrative(selectedFaction);
  const progSnap = useSyncExternalStore(progressionService.subscribe, progressionService.getSnapshot);
  const board = buildMissionBoard(progSnap.prog);
  const missionSummary = summarizeMissionBoard(board);
  const nextMission = board.flatMap((p) => p.missions).find((m) => m.period !== "story" && !m.done);
  const step = (d:number) => navigationService.selectFaction(FACTION_IDS[(FACTION_IDS.indexOf(selectedFaction)+d+FACTION_IDS.length)%FACTION_IDS.length]);
  return <section className="imperial-home" data-screen="home">
    <style>{styles}</style>
    <div className="imperial-menu">
      <h1><img src="/assets/logo-the-fall-of-asterian.png" alt="The Fall of Asterian"/></h1>
      <nav aria-label="Menu principal">{links.map(([id,name,path])=>
        <button key={id} data-nav={id} onClick={()=>navigationService.navigate(id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"><path d={path}/></svg>{name}
        </button>)}</nav>
    </div>
    <aside className="imperial-missions" aria-label="Resumo das missões">
      <button type="button" className="imperial-missions-card" data-testid="home-missions-summary" onClick={()=>navigationService.navigate("missions")}>
        <span className="imperial-missions-kicker">Missões em andamento</span>
        <span className="imperial-missions-tallies">
          <span>Diárias <strong>{missionSummary.dailyDone}/{missionSummary.dailyTotal}</strong></span>
          <span>Semanais <strong>{missionSummary.weeklyDone}/{missionSummary.weeklyTotal}</strong></span>
          <span>História <strong>{missionSummary.storyDone}/{missionSummary.storyTotal}</strong></span>
        </span>
        <span className="imperial-missions-next">
          {nextMission ? <>Próxima: {nextMission.title} <em>{nextMission.current}/{nextMission.goal}</em></> : "Diárias e semanais completas ✓"}
        </span>
        <span className="imperial-missions-cta">Abrir mapa de missões →</span>
      </button>
    </aside>
    <button className="imperial-settings" aria-label="Configurações" title="Configurações" data-nav="settings" onClick={()=>navigationService.navigate("settings")}>⚙︎</button>
    <div className="imperial-place" role="group" aria-label="Alternar povo em destaque">
      <button aria-label="Povo anterior" onClick={()=>step(-1)}>‹</button>
      <div aria-live="polite"><strong>{place.name==="Anões"?"Ferrolume":place.name}</strong>
        <em>{place.name==="Anões"?"Cidadelas das Nove Forjas":place.realm}</em>
        {FACTION_IDS.map(id=><button key={id} data-home-faction={id} aria-label={editorialService.getFactionLabel(id)} aria-pressed={selectedFaction===id} onClick={()=>navigationService.selectFaction(id)}/>)}
      </div>
      <button aria-label="Próximo povo" onClick={()=>step(1)}>›</button>
    </div>
  </section>
}

const styles = `
.g5c-shell:has(.imperial-home) .g5c-backdrop-vignette{background:linear-gradient(90deg,#040b16f5,#081325ba 22%,transparent 55%),linear-gradient(0deg,#030911bd,transparent 36%)}
.g5c-shell:has(.imperial-home) .g5c-backdrop-scenario{filter:saturate(1.17) brightness(1.09)}
.g5c-shell:has(.imperial-home) .g5c-topbar{position:absolute;right:0;justify-content:flex-end;padding:12px 66px 12px 12px;background:linear-gradient(270deg,#040b16dd,transparent);width:auto}
.g5c-shell:has(.imperial-home) .g5c-top-left{display:none}
.g5c-shell:has(.imperial-home) .g5c-top-right>*{background:none;border:0;border-radius:0;border-right:1px solid #dcb37270;color:#ffe6b5;text-shadow:0 2px 4px #000}
.g5c-stage:has(.imperial-home){padding:0;position:relative;z-index:var(--z-ui)}
.imperial-home{position:relative;display:flex;align-items:center;min-height:100dvh;padding:2vh 3vw;color:#ffe6b5}
.imperial-menu{width:clamp(300px,30vw,530px)}
.imperial-menu h1{margin:0 0 2vh}
.imperial-menu img{display:block;width:100%;height:clamp(85px,22dvh,240px);object-fit:contain;object-position:left;filter:drop-shadow(0 5px 12px #000)}
.imperial-home button{background:none;border:none;color:inherit;cursor:pointer}
.imperial-menu button{position:relative;display:flex;align-items:center;gap:1.2em;width:100%;min-height:clamp(42px,8.5dvh,96px);padding:0 4%;font:600 clamp(15px,min(1.52vw,3dvh),29px) var(--font-display);letter-spacing:.065em;text-transform:uppercase;text-shadow:0 2px 6px #000;transition:transform .25s,color .25s}
.imperial-menu button:after,.imperial-place strong:before{content:"";position:absolute;bottom:0;left:0;width:85%;height:1px;background:linear-gradient(90deg,transparent,#c49754ab,transparent)}
.imperial-menu svg{width:1.28em;color:#efbd6e;flex:none}
.imperial-menu button:first-child{font-size:clamp(26px,min(2.55vw,5dvh),50px);gap:.6em;min-height:clamp(52px,10dvh,116px)}
.imperial-menu button:is(:first-child,:hover,:focus-visible){background:radial-gradient(ellipse at 37% 100%,#e693244a,transparent 68%);color:#fff4d8}
.imperial-menu button:is(:first-child,:hover,:focus-visible):after{background:linear-gradient(90deg,transparent,#ffbc48,#fff4bd,#df8e28,transparent);box-shadow:0 1px 9px #fc9028}
.imperial-menu button:is(:hover,:focus-visible){transform:translateX(6px)}
.imperial-settings{position:absolute;right:13px;top:10px;font-size:26px;width:44px;height:44px;z-index:2}
.imperial-place{position:absolute;right:3vw;bottom:3vh;display:flex;align-items:center;text-align:center;text-shadow:0 2px 6px black;background:radial-gradient(ellipse,#030b17c9,transparent 72%);padding:10px}
.imperial-place strong{position:relative;display:block;font:600 20px var(--font-display);letter-spacing:.14em;text-transform:uppercase;padding-top:10px}
.imperial-place strong:before{top:0;width:100%}
.imperial-place em{display:block;font:italic 16px Georgia;margin:4px 0}
.imperial-place>button{font:32px Georgia;width:44px;height:50px}
.imperial-place [aria-pressed]{width:29px;height:32px}
.imperial-place [aria-pressed]:after{content:"";display:inline-block;width:8px;height:8px;border:1px solid #dbaf6f;transform:rotate(45deg)}
.imperial-place [aria-pressed=true]:after{background:#ffdc89;box-shadow:0 0 9px orange}
@media(max-width:850px),(max-height:550px){
.imperial-missions{display:none}
.g5c-shell:has(.imperial-home) .g5c-topbar{position:relative;padding:5px 48px 5px 4px;background:#070e1bc9}
.g5c-shell:has(.imperial-home) .g5c-top-right{gap:4px;justify-content:flex-end}
.g5c-shell:has(.imperial-home) .g5c-top-right>*{font-size:11px;padding:4px 7px}
.imperial-home{position:static;min-height:auto;flex:1;flex-direction:column;justify-content:space-around;align-items:flex-start}
.imperial-settings{top:0;right:2px}.g5c-shell:has(.imperial-home) .g5c-topbar{margin-right:46px;padding-right:0}.imperial-settings{top:-42px}
.imperial-menu{width:min(94vw,430px);background:linear-gradient(90deg,#030b1766,transparent)}
.imperial-menu h1{margin-bottom:8px}
.imperial-menu img{height:clamp(70px,12dvh,110px);min-height:0}
.imperial-menu nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 7px}
.imperial-menu button{min-height:44px;padding:0 8px;gap:.4em;font-size:clamp(10.5px,3.1vw,14px);letter-spacing:.02em;white-space:nowrap}
.imperial-menu button:first-child{grid-column:1/-1;min-height:52px;font-size:clamp(23px,7vw,31px);gap:.5em;padding:0 11px}
.imperial-menu button:last-child{grid-column:1/-1}
.imperial-menu button:after{width:100%}
.imperial-menu svg{width:1.15em}
.imperial-place{position:static;align-self:center;padding:12px 0 0}
.imperial-place strong{font-size:16px}
.imperial-place em{font-size:14px}
}
.imperial-missions{position:absolute;right:3vw;top:13vh;z-index:2;width:clamp(255px,23vw,340px)}
.imperial-home .imperial-missions-card{display:flex;flex-direction:column;align-items:flex-start;gap:5px;width:100%;padding:14px 16px;border:1px solid #c5a56266;border-radius:12px;background:linear-gradient(160deg,#081524e0,#08101c9c);color:#f4e8cc;text-align:left;font:inherit;box-shadow:0 10px 28px #0008;backdrop-filter:blur(5px);transition:border-color .2s,background .2s,transform .2s}
.imperial-home .imperial-missions-card:hover,.imperial-home .imperial-missions-card:focus-visible{border-color:#ead296;background:linear-gradient(160deg,#0d1f33f2,#0a1524bd);transform:translateY(-2px)}
.imperial-home .imperial-missions-card:focus-visible{outline:2px solid #fff0c2;outline-offset:3px}
.imperial-missions-kicker{font:700 10px var(--font-display);letter-spacing:.13em;text-transform:uppercase;color:#efbd6e}
.imperial-missions-tallies{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:#d9c9a8}
.imperial-missions-tallies strong{color:#ffe6b5;font-size:15px;font-variant-numeric:tabular-nums}
.imperial-missions-next{font-size:13px;line-height:1.35;color:#fff1d4}
.imperial-missions-next em{font-style:normal;color:#efbd6e;font-weight:700}
.imperial-missions-cta{margin-top:3px;padding-top:6px;border-top:1px solid #c5a56247;width:100%;font:700 12px var(--font-display);letter-spacing:.05em;color:#f6d99f}
@media(prefers-reduced-motion:reduce){.imperial-menu button{transition:none}}
`;
