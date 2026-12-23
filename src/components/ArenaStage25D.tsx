import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FactionId } from "@factions/types";
import { createCanvasArenaVfx, type ArenaVfxBurstKind } from "@animations/arenaVfx";
function portrait(src: string) {
  return src.replace(/\.webp$/, "-portrait.webp");
}
const ARENA_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];
function arenaSrc(hour: number, faction: FactionId) {
  const h = ARENA_HOURS.includes(hour) ? hour : 12;
  const place = faction === "elf" ? "verdemora" : faction === "human" ? "humanos" : "cycle";
  return `/assets/arena/${place}-${String(h).padStart(2, "0")}h.webp`;
}
import { visualPrefsService } from "@services/visualPrefs";

export interface ArenaStage25DProps {
  hour: number;
  faction: FactionId;
  burstNonce?: number;
  burstKind?: ArenaVfxBurstKind;
}

export function ArenaStage25D({
  hour,
  faction,
  burstNonce = 0,
  burstKind = "clock",
}: ArenaStage25DProps) {
  const quality = useSyncExternalStore(visualPrefsService.subscribe, visualPrefsService.getSnapshot);
  const nextSrc = arenaSrc(hour, faction);

  const [baseSrc, setBaseSrc] = useState(nextSrc);
  const [incomingSrc, setIncomingSrc] = useState<string | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  const ambient = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ambient.current) return animateImperial(ambient.current, hour, quality);
  }, [hour, quality]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const adapterRef = useRef<ReturnType<typeof createCanvasArenaVfx> | null>(null);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    if (nextSrc === baseSrc) { setIncomingSrc(null); setIncomingVisible(false); return; }
    if (quality === "off") {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
      return;
    }

    setIncomingSrc(nextSrc);
    setIncomingVisible(false);

    const raf = window.requestAnimationFrame(() => {
      setIncomingVisible(true);
    });
    const timer = window.setTimeout(() => {
      setBaseSrc(nextSrc);
      setIncomingSrc(null);
      setIncomingVisible(false);
    }, 680);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [nextSrc, baseSrc, quality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const adapter = createCanvasArenaVfx();
    adapterRef.current = adapter;
    adapter.init(canvas);
    return () => {
      adapter.destroy();
      adapterRef.current = null;
    };
  }, []);

  useEffect(() => {
    adapterRef.current?.setMood({ hour, faction, quality });
  }, [hour, faction, quality]);

  useEffect(() => {
    if (burstNonce > 0 && burstNonce !== lastBurstRef.current) {
      lastBurstRef.current = burstNonce;
      adapterRef.current?.triggerBurst(burstKind);
    }
  }, [burstNonce, burstKind]);

  return (
    <div className="g5c-arena-stage25d" data-hour={hour} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={portrait(baseSrc)} />
        <img className="g5c-arena-bg is-base" src={baseSrc} alt="" />
      </picture>
      {incomingSrc && (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={portrait(incomingSrc)} />
        <img
          className={`g5c-arena-bg is-incoming ${incomingVisible ? "is-visible" : ""}`.trim()}
          src={incomingSrc}
          alt=""
        />
        </picture>
      )}
      <canvas ref={ambient} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 2 }} />
      <canvas ref={canvasRef} className="g5c-arena-vfx-canvas" data-arena-vfx={quality} />
      <div className="g5c-arena-veil" />
    </div>
  );
}

export function animateImperial(canvas: HTMLCanvasElement, hour: number, quality: string) {
    if (
        quality === "off" ||
        (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    )
        return;
    const c = canvas.getContext("2d")!, S = Math.sin, R = Math.random;
    if (!c)
        return;
    const dark = hour >= 18 || hour < 6 ? 1 : 0;
    let wind = 0;
    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const ratio = Math.min(devicePixelRatio, quality === "low" ? 1 : 1.5);
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        const scale = Math.max(canvas.width / 720, canvas.height / 405);
        c.setTransform(scale, 0, 0, scale, (canvas.width - 720 * scale) / 2, 0);
    }
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    resize();
    const cloth = document.createElement('canvas');
    cloth.width = 96;
    cloth.height = 246;
    let g = cloth.getContext('2d');
    if (!g) return;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(96, 0);
    g.lineTo(96, 192);
    g.lineTo(48, 246);
    g.lineTo(0, 192);
    g.closePath();
    g.clip();
    g.fillStyle = '#6b1922';
    g.fillRect(0, 0, 96, 246);
    g.strokeStyle = '#e3ba67';
    g.lineWidth = 12;
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(11, 188);
    g.lineTo(48, 228);
    g.lineTo(85, 188);
    g.lineTo(85, 0);
    g.stroke();
    g.translate(48, 119);
    g.fillStyle = '#ffe396';
    for (let i = 0; i < 16; i++) {
        g.rotate(Math.PI / 8);
        g.beginPath();
        g.moveTo(-3, 14);
        g.lineTo(0, i % 4 ? 25 : 36);
        g.lineTo(3, 14);
        g.fill();
    }
    g.beginPath();
    g.arc(0, 0, 11, 0, 7);
    g.fill();
    function banner(x: number, y: number, k: number) {
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        let phase = t - x * .0012;
        for (let i = 0; i < 123; i++) {
            let p = i / 123, u = phase - 1.18 * p, windTime = u + .7 * S(phase * .49), gust = (.5 + .5 * S(windTime)) ** 4;
            let dx = p * p * (1.05 + 1.55 * gust + 1.06 * S(1.58 * u) + .32 * S(2.47 * u + x * .032)) + .22 * p * S(4 * u - 2 * p);
            let w = 16 - p * (.25 + .19 * S(2 * u)), v = 1 - .005 * gust;
            c.drawImage(cloth, 0, i * 2, 96, 2, dx - w / 2, i * v / 3, w, v / 3 + .055);
        }
        c.fillStyle = '#432d1b';
        c.fillRect(-11, -1, 22, 2);
        c.fillStyle = '#f5cf77';
        c.fillRect(-11, -1, 22, .55);
        c.restore();
    }
    function heavens() {
        c.save();
        c.globalCompositeOperation = 'screen';
        function halo(x: number, y: number, r: number, rgb: string, a: number) {
            let h = c.createRadialGradient(x, y, 0, x, y, r);
            for (let [p, f] of [[0, 1], [.23, .5], [.6, .14], [1, 0]])
                h.addColorStop(p, 'rgba(' + rgb + ',' + a * f + ')');
            c.fillStyle = h;
            c.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
        let day = (1 - dark) * (.84 + .1 * S(t * .86) + .06 * S(t * 1.65));
        halo(73, 21, 70 + 5 * S(t * .74), '255,187,77', day * .54);
        c.save();
        c.translate(73, 21);
        for (let j = 0; j < 7; j++) {
            c.save();
            c.rotate(.35 + j * .185 + .031 * S(.39 * t + j));
            let l = 75 + 23 * S(j * 2);
            let beam = c.createLinearGradient(0, 0, l, 0);
            beam.addColorStop(0, 'rgba(255,230,155,' + day * (.085 + .04 * S(t * .87 + j)) + ')');
            beam.addColorStop(1, 'rgba(255,204,110,0)');
            c.fillStyle = beam;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(l, -5);
            c.lineTo(l, 6);
            c.fill();
            c.restore();
        }
        c.restore();
        let m = dark * (.81 + .13 * S(.67 * t) + .06 * S(1.12 * t));
        halo(239, 16, 32 + 3 * S(.62 * t), '156,199,255', m * .53);
        halo(239, 16, 10, '232,245,255', m * .4);
        for (let j = 0; j < 22; j++)
            halo(257 + j * 11.7, 3 + (j * 17) % 23, 1.1, '189,216,255', dark * (.31 + .28 * S(t * (.8 + j * .03) + j * 7)));
        c.restore();
    }
    function glow(x: number, y: number, r: number, a: number) { let g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,177,64,' + a + ')'); g.addColorStop(1, 'rgba(255,118,22,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    let leaves = Array.from({ length: 24 }, () => [R(), R(), R(), R()]), t = 0, last = 0;
    function air(dt: number) {
        let gust = (.5 + .5 * S(t * 1.03 + .7 * S(t * .49))) ** 4;
        wind += dt * (5 + 52 * gust);
        c.save();
        c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 7; i++) {
            let p = ((t + 5) % 22 - i * .37) / 15;
            if (p < 0 || p > 1)
                continue;
            let x = 208 + 352 * p, y = 28 - 12 * S(p * 3.14) + (i % 2 ? 1 : -1) * i * 1.45 + 2 * S(t + i), f = S(t * 8 + i * 4);
            c.globalAlpha = (1 - dark) * .85 * Math.min(1, p * 9, (1 - p) * 9);
            c.strokeStyle = '#30242a';
            c.lineWidth = .72;
            c.beginPath();
            c.moveTo(x - 3, y - 1.8 * f);
            c.quadraticCurveTo(x - 1, y - 1, x, y);
            c.quadraticCurveTo(x + 1, y - 1, x + 3, y - 1.8 * f);
            c.stroke();
        }
        for (let i = 0; i < 37; i++) {
            let d = (i * .618) % 1, x = (wind * (.55 + d) + i * 137) % 790 - 35, y = 102 + d * d * 294 + 5 * S(x * .04 + i), z = .5 + d * .9, lift = gust * 8 * Math.max(0, S(x * .13 + i));
            c.save();
            c.translate(x, y);
            c.globalAlpha = .3;
            c.fillStyle = '#231525';
            c.beginPath();
            c.ellipse(1, 1, 3 * z, z * .7, 0, 0, 7);
            c.fill();
            c.translate(0, -lift);
            c.rotate(.4 * S(x * .07 + i) + lift * .32);
            c.scale(z, z * (.42 + .25 * S(i + x * .18)));
            c.globalAlpha = .92;
            c.fillStyle = dark > .65 ? ['#835432', '#aa7d42', '#787245'][i % 3] : ['#a54a18', '#db9428', '#77601c'][i % 3];
            c.beginPath();
            c.moveTo(-4, 0);
            c.quadraticCurveTo(-1, -4, 4, 0);
            c.quadraticCurveTo(0, 3, -4, 0);
            c.fill();
            c.restore();
        }
        c.restore();
    }
    let raf = 0;
    function paint(now: number) {
        if (now - last < (quality === "low" ? 49 : 32)) {
            raf = requestAnimationFrame(paint);
            return;
        }
        let dt = Math.min(.05, (now - last) / 1000);
        t += dt;
        last = now;
        c.clearRect(0, 0, 720, 405);
        air(dt);
        heavens();
        banner(44, 31, 1);
        banner(677, 31, 1);
        banner(137, 34, .7);
        banner(625, 34, .7);
        c.globalCompositeOperation = "lighter";
        for (let [x, y, k] of [[21, 88, 1], [699, 88, 1], [94, 76, .65], [586, 72, .65]]) {
            c.save();
            c.globalCompositeOperation = "source-over";
            c.translate(x, y);
            c.scale(k, k);
            c.fillStyle = "#493125";
            c.fillRect(-2, 3, 4, 12);
            c.fillRect(-5, 14, 10, 2);
            c.beginPath();
            c.arc(0, 0, 6, 0, Math.PI);
            c.fill();
            c.fillStyle = "#c49453";
            c.fillRect(-7, 0, 14, 1.4);
            c.fillRect(-3, 6, 6, 1);
            c.fillRect(-4, 13, 8, 1);
            c.restore();
            let w = S(t * 9 + x) + .55 * S(t * 19 + x);
            glow(x, y - 4, (22 + dark * 10) * k, .24 + dark * .17 + .055 * w);
            c.save();
            c.translate(x, y);
            c.scale(k, k);
            for (let j = -1; j <= 1; j++) {
                let h = 9 + 2 * w - 3 * Math.abs(j);
                c.fillStyle = 'rgba(255,142,29,.56)';
                c.beginPath();
                c.moveTo(j * 2 - 2, 0);
                c.quadraticCurveTo(j * 2 - 3, -4, j * 2 + w, -h);
                c.quadraticCurveTo(j * 2 + 3, -4, j * 2 + 2, 0);
                c.fill();
            }
            for (let j = 0; j < 6; j++) {
                let p = (t * .6 + j * .167 + x) % 1;
                glow(5 * p * S(j * 8 + t * 3) + p * 5, -24 * p, 1.2, 1 - p);
            }
            c.restore();
        }
        c.globalCompositeOperation = 'source-over';
        for (let [a, d, e, f] of leaves) {
            let p = (t * (.055 + .05 * d) + a) % 1, y = -12 + p * (114 + 205 * d), x = (e < .5 ? e * 295 : 532 + (e - .5) * 345) + p * 79 + 18 * S(t * 1.3 + f * 22) + 5 * S(t * 2.7 + a * 9);
            c.save();
            c.translate(x, y);
            c.rotate(f * 9 + t * 1.4 + S(t * 3 + a * 44));
            let z = .45 + d * .95;
            c.scale(z, z * (.25 + .75 * Math.abs(S(t * 3 + e * 12))));
            c.globalAlpha = Math.min(1, (1 - p) * 12, p * 16) * .92;
            c.fillStyle = f < .5 ? '#77651d' : '#c89936';
            c.beginPath();
            c.moveTo(-3, 0);
            c.quadraticCurveTo(0, -2.7, 3, 0);
            c.quadraticCurveTo(-.5, 2, -3, 0);
            c.fill();
            c.restore();
        }
        raf = requestAnimationFrame(paint);
    }
    raf = requestAnimationFrame(paint);
    return () => { cancelAnimationFrame(raf); observer?.disconnect(); canvas.width = canvas.width; };
}
