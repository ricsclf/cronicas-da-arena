import { useEffect, useRef } from "react";

export function Ferrolume() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = root.current!;
    const [a,b] = Array.from(box.querySelectorAll("video"));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let front = a, back = b, mixing = false, stopped = false, rafId = 0, revealed = false;
    const start = 2.1, blend = 0.85;
    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
    function scheduleRaf() {
      if (stopped || document.hidden || motion.matches || rafId) return;
      rafId = requestAnimationFrame(stepBlend);
    }
    function play(v: HTMLVideoElement) {
      v.muted = true;
      void v.play().catch(() => { if (!stopped && !document.hidden && !motion.matches) box.style.opacity = "0"; });
    }
    function checkReveal() {
      if (!revealed && front.readyState >= 2 && front.currentTime >= start) {
        revealed = true;
        box.style.opacity = "1";
      }
    }
    function stepBlend() {
      rafId = 0;
      if (stopped || document.hidden || motion.matches) return;
      checkReveal();
      if (!mixing) {
        if (!revealed) scheduleRaf();
        return;
      }
      if (back.readyState < 2 || back.seeking) {
        scheduleRaf();
        return;
      }
      const p = Math.min(1, Math.max(0, (back.currentTime - start) / blend));
      back.style.opacity = String(p * p * (3 - 2 * p));
      if (p >= 1) {
        front.pause();
        front.style.opacity = "0";
        front.style.zIndex = "0";
        back.style.zIndex = "1";
        [front, back] = [back, front];
        mixing = false;
      } else {
        scheduleRaf();
      }
    }
    function onTimeUpdate(ev: Event) {
      if (stopped || document.hidden || motion.matches) return;
      if (ev.currentTarget !== front) return;
      checkReveal();
      if (!mixing && Number.isFinite(front.duration) && front.currentTime >= front.duration - blend) {
        mixing = true;
        back.style.zIndex = "2";
        back.currentTime = start;
        play(back);
        scheduleRaf();
      }
    }
    function sync() {
      if (document.hidden || motion.matches) {
        stopRaf();
        a.pause(); b.pause();
        if (motion.matches) box.style.opacity = "0";
        return;
      }
      for (const v of [a, b]) if (!v.hasAttribute("src")) v.src = "/assets/lobby/ferrolume.mp4";
      play(front);
      if (mixing) play(back);
      if (!revealed || mixing) scheduleRaf();
    }
    a.addEventListener("timeupdate", onTimeUpdate);
    b.addEventListener("timeupdate", onTimeUpdate);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    sync();
    return () => {
      stopped = true;
      stopRaf();
      a.removeEventListener("timeupdate", onTimeUpdate);
      b.removeEventListener("timeupdate", onTimeUpdate);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      for (const v of [a, b]) {
        v.pause();
        v.removeAttribute("src");
      }
    };
  }, []);
  return <div ref={root} aria-hidden="true" style={{position:"absolute",inset:0,zIndex:0,isolation:"isolate",opacity:0,transition:"opacity .55s",pointerEvents:"none"}}>
    {[0,1].map(i=><video key={i} muted playsInline preload="none" onLoadedMetadata={e=>{e.currentTarget.currentTime=2.1}}
      style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",opacity:1-i,zIndex:1-i}} />)}
  </div>;
}
