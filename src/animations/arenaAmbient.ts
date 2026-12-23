import type { FactionId } from "@factions/types";
import type { VisualQuality } from "@services/visualPrefs";

export type ArenaPlaceId = "humanos" | "verdemora" | "eterianos" | "cycle";

export const ARENA_HOURS = [0, 3, 6, 9, 12, 15, 18, 21] as const;

export function arenaPlaceForFaction(faction: FactionId): ArenaPlaceId {
  if (faction === "human") return "humanos";
  if (faction === "elf") return "verdemora";
  return "eterianos";
}

export function arenaImageSrc(hour: number, faction: FactionId): string {
  const h = (ARENA_HOURS as readonly number[]).includes(hour) ? hour : 12;
  const place = arenaPlaceForFaction(faction);
  return `/assets/arena/${place}-${String(h).padStart(2, "0")}h.webp`;
}

export function arenaPortraitSrc(src: string): string {
  return src.replace(/\.webp$/, "-portrait.webp");
}

interface ClothConfig {
  logicalW: number;
  logicalH: number;
  phaseRate: number;
  boxes: readonly (readonly [number, number, number, number])[];
}

const ARENA_LOGICAL_SIZE: Record<ArenaPlaceId, { w: number; h: number }> = {
  humanos: { w: 2048, h: 1130 },
  verdemora: { w: 1672, h: 941 },
  eterianos: { w: 1952, h: 1088 },
  cycle: { w: 720, h: 405 },
};

const CLOTH_CONFIGS: Record<Exclude<ArenaPlaceId, "cycle">, ClothConfig> = {
  humanos: {
    logicalW: 2048,
    logicalH: 1130,
    phaseRate: 1.65,
    boxes: [
      [146, 212, 136, 350],
      [1765, 212, 136, 350],
    ],
  },
  verdemora: {
    logicalW: 1672,
    logicalH: 941,
    phaseRate: 2.3,
    boxes: [
      [103, 246, 98, 278],
      [374, 355, 47, 142],
      [1254, 355, 48, 142],
      [1481, 246, 96, 278],
    ],
  },
  eterianos: {
    logicalW: 1952,
    logicalH: 1088,
    phaseRate: 1.72,
    boxes: [
      [141, 219, 127, 325],
      [1719, 221, 99, 323],
    ],
  },
};

const NIGHT_CURVES: Record<Exclude<ArenaPlaceId, "cycle">, Record<number, number>> = {
  humanos: { 0: 1, 3: 1, 6: 0.24, 9: 0, 12: 0, 15: 0, 18: 0.22, 21: 0.94 },
  verdemora: { 0: 1, 3: 1, 6: 0.24, 9: 0, 12: 0, 15: 0, 18: 0.22, 21: 0.94 },
  eterianos: { 0: 1, 3: 1, 6: 0.06, 9: 0, 12: 0, 15: 0.09, 18: 0.18, 21: 0.94 },
};

const VERDEMORA_LAMPS: readonly (readonly [number, number])[] = [
  [70, 447],
  [326, 449],
  [501, 449],
  [838, 474],
  [1157, 449],
  [1349, 449],
  [1616, 447],
];

const VERDEMORA_FALLS: readonly (readonly [number, number, number, number, number])[] = [
  [535, 372, 22, 50, 27],
  [558, 375, 14, 40, 18],
  [613, 360, 11, 53, 4],
  [732, 428, 11, 36, 9],
  [880, 355, 10, 45, -10],
  [1018, 301, 14, 56, -10],
  [1065, 303, 9, 40, -6],
  [1155, 354, 12, 51, -13],
  [1182, 354, 8, 40, -8],
];

const { sin, cos, PI } = Math;
const frac = (x: number) => x - Math.floor(x);
const rng = (i: number) => frac(sin(i * 78.233 + 2) * 43758.54);

function reducedMotion(): boolean {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
  h = r,
) {
  if (a <= 0.002) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, h);
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function createImperialClothBanner(): HTMLCanvasElement | null {
  const cloth = document.createElement("canvas");
  cloth.width = 96;
  cloth.height = 246;
  const g = cloth.getContext("2d");
  if (!g) return null;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(96, 0);
  g.lineTo(96, 192);
  g.lineTo(48, 246);
  g.lineTo(0, 192);
  g.closePath();
  g.clip();
  g.fillStyle = "#6b1922";
  g.fillRect(0, 0, 96, 246);
  g.strokeStyle = "#e3ba67";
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
  g.fillStyle = "#ffe396";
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
  return cloth;
}

interface ClothRenderer {
  setPlace(place: Exclude<ArenaPlaceId, "cycle">): void;
  resize(width: number, height: number): void;
  render(
    t: number,
    baseImg: HTMLImageElement | null,
    baseKey: string,
    incomingImg: HTMLImageElement | null,
    incomingKey: string,
    k: number,
  ): void;
  clear(): void;
  destroy(): void;
}

function createClothRenderer(canvas: HTMLCanvasElement): ClothRenderer | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
  };
  const onRestored = () => {
    lost = false;
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const compile = (type: number, source: string) => {
    const shader = gl!.createShader(type);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
      gl!.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vsSrc = `
attribute vec2 pos;
uniform float t;
uniform float rate;
uniform vec2 dim;
uniform vec4 box;
varying vec2 uv;
varying float shade;
void main(){
  float u = pos.x, v = pos.y;
  float gust = 0.65 + 0.23 * sin(0.81 * t) + 0.12 * sin(1.35 * t);
  float phase = rate * t - 6.0 * v + box.x * 0.002;
  float taper = 1.0 - smoothstep(0.68, 1.0, v);
  float edge = sin(3.14159 * u) * smoothstep(0.0, 0.27, v) * taper;
  float fold = sin(phase + 7.0 * u) + 0.35 * sin(2.0 * phase + 12.0 * u);
  float depth = fold * edge * gust;
  vec2 p = box.xy + box.zw * pos;
  uv = p / dim;
  p += vec2((sin(phase) * 3.1 + fold * 1.1) * edge * gust, depth * 1.6) * box.z / 100.0;
  shade = 1.0 + 0.12 * edge * gust * cos(phase + 7.0 * u);
  gl_Position = vec4(p.x / (dim.x * 0.5) - 1.0, 1.0 - p.y / (dim.y * 0.5), depth * 0.01, 1.0);
}`;

  const fsSrc = `
precision highp float;
varying vec2 uv;
varying float shade;
uniform sampler2D a, b;
uniform float k;
void main(){
  gl_FragColor = vec4(mix(texture2D(a, uv), texture2D(b, uv), k).rgb * shade, 1.0);
}`;

  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const mesh: number[] = [];
  for (let j = 0; j < 48; j++) {
    for (let i = 0; i < 16; i++) {
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        mesh.push((i + x) / 16, (j + y) / 48);
      }
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uK = gl.getUniformLocation(program, "k");
  const uT = gl.getUniformLocation(program, "t");
  const uRate = gl.getUniformLocation(program, "rate");
  const uDim = gl.getUniformLocation(program, "dim");
  const uBox = gl.getUniformLocation(program, "box");
  gl.uniform1i(gl.getUniformLocation(program, "a"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "b"), 1);
  gl.clearColor(0, 0, 0, 0);

  const textures = new Map<string, WebGLTexture>();
  let currentPlace: Exclude<ArenaPlaceId, "cycle"> = "humanos";

  function ensureTexture(key: string, img: HTMLImageElement): WebGLTexture | null {
    if (!gl || lost || !img.complete || img.naturalWidth <= 0) return null;
    const existing = textures.get(key);
    if (existing) return existing;
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      gl.deleteTexture(tex);
      return null;
    }
    textures.set(key, tex);
    return tex;
  }

  function clear() {
    if (!gl || lost) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  return {
    setPlace(place) {
      currentPlace = place;
    },
    resize(width, height) {
      if (!gl || lost) return;
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    render(t, baseImg, baseKey, incomingImg, incomingKey, k) {
      if (!gl || lost || !baseImg || !baseImg.complete || baseImg.naturalWidth <= 0) return;

      const useIncoming =
        incomingImg !== null &&
        incomingImg.complete &&
        incomingImg.naturalWidth > 0 &&
        k > 0.001;
      const keyA = baseKey;
      const keyB = useIncoming ? incomingKey : baseKey;
      const texA = ensureTexture(keyA, baseImg);
      const texB = useIncoming ? ensureTexture(keyB, incomingImg!) : texA;
      if (!texA || !texB) return;

      // Evict stale textures (keep only active pair)
      for (const [key, tex] of textures) {
        if (key !== keyA && key !== keyB) {
          gl.deleteTexture(tex);
          textures.delete(key);
        }
      }

      const cfg = CLOTH_CONFIGS[currentPlace];
      gl.useProgram(program);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);

      gl.uniform1f(uK, useIncoming ? Math.max(0, Math.min(1, k)) : 0);
      gl.uniform1f(uT, t);
      gl.uniform1f(uRate, cfg.phaseRate);
      gl.uniform2f(uDim, cfg.logicalW, cfg.logicalH);

      const count = mesh.length / 2;
      for (const box of cfg.boxes) {
        gl.uniform4f(uBox, box[0], box[1], box[2], box[3]);
        gl.drawArrays(gl.TRIANGLES, 0, count);
      }
    },
    clear,
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (gl && !lost) {
        for (const tex of textures.values()) gl.deleteTexture(tex);
        textures.clear();
        if (buffer) gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      }
      gl = null;
    },
  };
}

export interface ArenaAmbientState {
  place: ArenaPlaceId;
  hour: number;
  quality: VisualQuality;
  baseSrc: string;
  incomingSrc: string | null;
  transitionStartedAt?: number;
  transitionDurationMs?: number;
}

export interface ArenaAmbientController {
  init(
    ambientCanvas: HTMLCanvasElement,
    clothCanvas: HTMLCanvasElement,
    getImages: () => { base: HTMLImageElement | null; incoming: HTMLImageElement | null },
  ): void;
  update(state: ArenaAmbientState): void;
  setTimeBlend(hourA: number, hourB: number, k: number): void;
  destroy(): void;
}

function drawSolaria2D(
  ctx: CanvasRenderingContext2D,
  t: number,
  night: number,
  isLow: boolean,
  leafImg: HTMLImageElement | null,
) {
  const day = 1 - night;
  ctx.globalCompositeOperation = "screen";
  const sparkCount = isLow ? 19 : 38;
  for (const x of [55, 1994]) {
    const pulse = 0.62 + 0.18 * sin(7 * t + x) + 0.12 * sin(13 * t + x) + 0.08 * sin(24 * t);
    drawGlow(ctx, x, 497, 113, "#ff730c", pulse * (0.17 + 0.33 * night));
    drawGlow(ctx, x < 100 ? 160 : 1830, 766, 71, "#ff8b24", 0.13 * night * pulse, 128);
    for (let i = 0; i < sparkCount; i++) {
      const u = frac(t * (0.63 + 0.65 * rng(i)) + rng(i + x));
      const w = sin(6 * t + i + x) * u * 8 + sin(3 * t) * 6 * u;
      const px = x + (rng(i + 52) - 0.5) * 53 * (1 - 0.58 * u) + w;
      const py = 512 - u * (48 + 70 * rng(i + 94));
      if (i < sparkCount * 0.58) {
        drawGlow(ctx, px, py, 10 * (1 - u) + 2, "#ffad21", 0.65 * (1 - u), 20 * (1 - u) + 4);
      } else {
        drawGlow(ctx, px + u * 14, py, 1.9, "#ffbe59", sin(u * PI), 3);
      }
    }
  }

  const starCount = isLow ? 45 : 90;
  for (let i = 0; i < starCount; i++) {
    const a = Math.pow(0.5 + 0.5 * sin(i + 1.9 * t), 4);
    drawGlow(ctx, 434 + (rng(i) - 0.5) * 154, 416 + rng(i + 22) * 46, 2 + rng(i + 72) * 7, "#fff4db", a * 0.52, 0.98);
    drawGlow(ctx, 370 + rng(i + 94) * 800, 5 + 233 * rng(i + 51), 2, "#daeaff", a * night * 0.74);
    const u = frac(0.57 * t + rng(i + 8));
    drawGlow(ctx, 1364 + 20 * rng(i) - 30 * u, 374 + 122 * u * u, 1.5, "#d7efff", 0.22 * sin(u * PI), 5 + 8 * u);
  }
  drawGlow(ctx, 1334 + 6 * sin(t), 496, 42, "#cfebff", 0.12 + 0.03 * sin(2 * t), 22);

  ctx.globalCompositeOperation = "source-over";
  const birds = isLow ? 3 : 5;
  for (let i = 0; i < birds; i++) {
    const u = frac(t / 29);
    const x = 320 + 855 * u + 19 * i;
    const y = 246 - 108 * u + 9 * i + 12 * sin(8 * u + i);
    const v = 4 * sin(9 * t + i);
    ctx.globalAlpha = 0.65 * day * sin(PI * u);
    ctx.strokeStyle = "#453a36";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - v);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 6, y - v);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  const leafCount = isLow ? 6 : 12;
  const hasLeafTex = Boolean(leafImg && leafImg.complete && leafImg.naturalWidth > 0);
  for (let i = 0; i < leafCount; i++) {
    const u = frac(t * (0.054 + 0.03 * rng(i)) + rng(i + 45));
    const x =
      (i % 2 ? 1590 : 15) +
      204 * rng(i + 28) +
      170 * u +
      58 * sin(14 * u + i) +
      Math.max(0, u - 0.8) * 630;
    const y = -30 + Math.min(1, u / 0.8) * (730 + 310 * rng(i + 32)) + 14 * sin(21 * u + i);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6 + sin(15 * u + i));
    ctx.scale(1, 0.23 + 0.77 * Math.abs(cos(i + u * 14)));
    ctx.globalAlpha = (0.39 + 0.53 * day) * Math.min(1, 7 * u, 7 * (1 - u));
    if (hasLeafTex && leafImg) {
      ctx.drawImage(leafImg, -13, -13, 26, 26);
    } else {
      ctx.fillStyle = i % 3 ? "#8b7234" : "#c89a42";
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.quadraticCurveTo(0, -8, 11, 0);
      ctx.quadraticCurveTo(0, 8, -11, 0);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawVerdemora2D(
  ctx: CanvasRenderingContext2D,
  t: number,
  night: number,
  isLow: boolean,
) {
  const day = 1 - night;
  ctx.globalCompositeOperation = "screen";
  for (const [x, y] of VERDEMORA_LAMPS) {
    drawGlow(ctx, x, y, x === 70 || x === 1616 ? 70 : 40, "#47fff0", (0.12 + 0.25 * night) * (0.7 + 0.3 * sin(t * 1.9 + x)));
  }
  drawGlow(ctx, 1215, 165, 190, "#93fddd", night * (0.09 + 0.06 * sin(t * 0.94)), 71);

  const starCount = isLow ? 45 : 90;
  for (let i = 0; i < starCount; i++) {
    const x = 500 + rng(i) * 600;
    const y = 15 + rng(i + 210) * 145;
    drawGlow(ctx, x, y, 1.4 + 2 * rng(i + 70), "#dcfaff", night * Math.pow(0.5 + 0.5 * sin(t * (1 + rng(i)) + i), 4));
    if (i < starCount * 0.42) {
      const a = frac(t * 0.053 + rng(i));
      drawGlow(ctx, 1070 + 285 * rng(i + 88) + 12 * sin(t + i), 203 - 107 * a, 3, "#ffe69a", (0.3 + 0.5 * night) * Math.pow(sin(PI * a), 2));
    }
  }

  const dropCount = isLow ? 12 : 24;
  for (const [x, y, w, h, dx] of VERDEMORA_FALLS) {
    for (let i = 0; i < dropCount; i++) {
      const u = frac(t * (0.75 + rng(i) * 0.4) + rng(i + x));
      const v = u * (0.48 + 0.52 * u);
      ctx.fillStyle = "#cdeaff";
      ctx.globalAlpha = 0.19 * sin(PI * u);
      ctx.fillRect(x + (rng(i + 1) - 0.5) * w + dx * u, y + h * v, 1, 2 + v * 6);
    }
    ctx.globalAlpha = 1;
    drawGlow(ctx, x + dx + 6 * sin(t + x), y + h, w * 1.8, "#d9faff", 0.14, 9);
  }

  const mistCount = isLow ? 10 : 19;
  for (let i = 0; i < mistCount; i++) {
    drawGlow(ctx, 537 + 31 * (i * (19 / mistCount)) + 37 * sin(0.25 * t + i * 0.1), 413 + 22 * sin(i * 34 + t * 0.19), 98, "#bedaf1", 0.052 + 0.022 * sin(t * 0.44 + i), 22);
  }

  const fireflyCount = isLow ? 25 : 50;
  for (let i = 0; i < fireflyCount; i++) {
    const x = (i % 2 ? 1390 : 265) + 230 * sin(i * 9) + 32 * sin(0.6 * t + i);
    const y = 410 + rng(i + 17) * 425 + 24 * cos(0.69 * t + i);
    const f = night * Math.pow(0.5 + 0.5 * sin(1.7 * t + i), 3);
    drawGlow(ctx, x, y, 12, "#90ff91", 0.48 * f);
    drawGlow(ctx, x, y, 2.4, "#ffffa6", f);
  }

  ctx.globalCompositeOperation = "source-over";
  const birds = isLow ? 4 : 7;
  for (let i = 0; i < birds; i++) {
    const u = frac(t / 33 + 0.06);
    const x = 130 + u * 1490 - i * 24;
    const y = 209 + 29 * sin(5 * u) + i * 7 + 16 * sin(i * 14);
    const flap = 6 * sin(t * 7.6 + i * 3);
    ctx.globalAlpha = 0.69 * day * Math.max(0, Math.min(1, (x - 390) / 140, (1080 - x) / 90));
    ctx.strokeStyle = "#283a40";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + flap);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y + flap);
    ctx.stroke();
  }

  const leafCount = isLow ? 15 : 30;
  for (let i = 0; i < leafCount; i++) {
    const u = frac(t * (0.057 + 0.018 * rng(i)) + rng(i + 134));
    const s = 4 + 6 * rng(i + 300);
    const side = i % 2;
    const x = (side ? 1260 : 0) + 230 * rng(i + 34) + 155 * u + 38 * sin(12 * u + i) + 85 * Math.max(0, u - 0.76) * 6;
    const y = -25 + (604 + 310 * rng(i + 70)) * Math.min(1, u / 0.76) + 13 * sin(17 * u + i);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.65 * sin(16 * u + i) + 0.6);
    ctx.scale(s, s * (0.14 + 0.34 * Math.abs(cos(i + u * 15))));
    ctx.globalAlpha = 0.84 * Math.min(1, 8 * u, 7 * (1 - u));
    ctx.fillStyle = night > 0.5 ? "#507560" : i % 3 ? "#8b9d36" : "#e2b254";
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.quadraticCurveTo(0, -1.5, 1, 0);
    ctx.quadraticCurveTo(0, 1.4, -1, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawEterianos2D(
  ctx: CanvasRenderingContext2D,
  t: number,
  night: number,
  isLow: boolean,
) {
  const day = 1 - night;
  ctx.globalCompositeOperation = "screen";
  const pulse = 0.55 + 0.26 * sin(t * 1.5) + 0.18 * sin(t * 0.72);
  drawGlow(ctx, 575, 272, 98, "#237dff", (0.18 + 0.38 * night) * pulse);
  drawGlow(ctx, 575, 272, 36, "#b3edff", 0.56 * pulse);
  drawGlow(ctx, 575, 272, 116, "#82dfff", 0.34 * pulse, 2);
  drawGlow(ctx, 552, 680, 110, "#539aff", night * 0.08 * pulse, 152);

  for (let i = 0; i < 3; i++) {
    const a = t * (0.41 + 0.11 * i) + i * 2.1;
    const x = 117 * cos(a);
    const y = 27 * sin(a);
    const ox = 575 + x * 0.976 + y * 0.216;
    const oy = 272 + y * 0.976 - x * 0.216;
    drawGlow(ctx, ox, oy, 6, "#9fdfff", 0.6, 5);
    drawGlow(ctx, ox, oy, 2, "#ffffff", 0.88);
  }

  const starCount = isLow ? 52 : 105;
  for (let i = 0; i < starCount; i++) {
    const x = 800 + 870 * rng(i);
    const y = 240 * rng(i + 89);
    const s = Math.pow(0.5 + 0.5 * sin(t * (0.7 + rng(i)) + i * 2), 5) * night;
    drawGlow(ctx, x, y, 3, "#9eccff", s * 0.46);
    drawGlow(ctx, x, y, 1.4, "#ffffff", s);
  }

  const z = frac((t + 10) / 16) * 19;
  if (z < 1) {
    const x = 1360 - 317 * z;
    const y = 36 + 147 * z;
    ctx.save();
    ctx.globalAlpha = night * sin(z * PI) * 0.82;
    const g = ctx.createLinearGradient(x, y, x + 119, y - 55);
    g.addColorStop(0, "#efffff");
    g.addColorStop(1, "#70afff00");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 119, y - 55);
    ctx.stroke();
    ctx.restore();
    drawGlow(ctx, x, y, 5, "#ffffff", night * sin(z * PI));
  }

  const fallCount = isLow ? 20 : 40;
  for (let i = 0; i < fallCount; i++) {
    const u = frac(t * (0.45 + rng(i) * 0.45) + rng(i + 36));
    const x = 1598 + 30 * rng(i) - 6 * u;
    drawGlow(ctx, x, 319 + 84 * u * u, 1.3, "#c8eeff", 0.32 * sin(PI * u), 4 + 11 * u);
  }

  const mistCount = isLow ? 9 : 17;
  for (let i = 0; i < mistCount; i++) {
    const x = 340 + 1260 * frac(rng(i + 88) + t * 0.009);
    drawGlow(ctx, x, 473 + 32 * sin(i + 0.18 * t), 146, night > 0.5 ? "#7899d6" : "#fff2db", 0.095 * sin((PI * (x - 340)) / 1260), 34);
  }

  ctx.globalCompositeOperation = "source-over";
  const leafCount = isLow ? 5 : 10;
  for (let i = 0; i < leafCount; i++) {
    const u = frac(t * (0.065 + 0.025 * rng(i)) + rng(i + 53));
    const x = (i % 2 ? 1600 : 20) + 170 * rng(i + 21) + 143 * u + 45 * sin(i + 13 * u);
    const y = -22 + 795 * u + 15 * sin(17 * u + i);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6 + sin(15 * u + i));
    ctx.scale(9, 1 + 3 * Math.abs(cos(i + u * 17)));
    ctx.globalAlpha = (0.36 + 0.49 * day) * Math.min(1, 7 * u, 7 * (1 - u));
    ctx.fillStyle = i % 3 ? "#69763b" : "#c59a4a";
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.quadraticCurveTo(0, -1.5, 1, 0);
    ctx.quadraticCurveTo(0, 1.4, -1, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawCycle2D(
  c: CanvasRenderingContext2D,
  t: number,
  wind: number,
  dark: number,
  cloth: HTMLCanvasElement | null,
  leaves: readonly number[][],
) {
  const S = sin;
  const gust = Math.pow(0.5 + 0.5 * S(t * 1.03 + 0.7 * S(t * 0.49)), 4);

  // Air (birds + ground leaves)
  c.save();
  c.globalCompositeOperation = "source-over";
  for (let i = 0; i < 7; i++) {
    const p = (((t + 5) % 22) - i * 0.37) / 15;
    if (p < 0 || p > 1) continue;
    const x = 208 + 352 * p;
    const y = 28 - 12 * S(p * 3.14) + (i % 2 ? 1 : -1) * i * 1.45 + 2 * S(t + i);
    const f = S(t * 8 + i * 4);
    c.globalAlpha = (1 - dark) * 0.85 * Math.min(1, p * 9, (1 - p) * 9);
    c.strokeStyle = "#30242a";
    c.lineWidth = 0.72;
    c.beginPath();
    c.moveTo(x - 3, y - 1.8 * f);
    c.quadraticCurveTo(x - 1, y - 1, x, y);
    c.quadraticCurveTo(x + 1, y - 1, x + 3, y - 1.8 * f);
    c.stroke();
  }
  for (let i = 0; i < 37; i++) {
    const d = (i * 0.618) % 1;
    const x = ((wind * (0.55 + d) + i * 137) % 790) - 35;
    const y = 102 + d * d * 294 + 5 * S(x * 0.04 + i);
    const z = 0.5 + d * 0.9;
    const lift = gust * 8 * Math.max(0, S(x * 0.13 + i));
    c.save();
    c.translate(x, y);
    c.globalAlpha = 0.3;
    c.fillStyle = "#231525";
    c.beginPath();
    c.ellipse(1, 1, 3 * z, z * 0.7, 0, 0, 7);
    c.fill();
    c.translate(0, -lift);
    c.rotate(0.4 * S(x * 0.07 + i) + lift * 0.32);
    c.scale(z, z * (0.42 + 0.25 * S(i + x * 0.18)));
    c.globalAlpha = 0.92;
    c.fillStyle =
      dark > 0.65
        ? ["#835432", "#aa7d42", "#787245"][i % 3]
        : ["#a54a18", "#db9428", "#77601c"][i % 3];
    c.beginPath();
    c.moveTo(-4, 0);
    c.quadraticCurveTo(-1, -4, 4, 0);
    c.quadraticCurveTo(0, 3, -4, 0);
    c.fill();
    c.restore();
  }
  c.restore();

  // Heavens
  c.save();
  c.globalCompositeOperation = "screen";
  const halo = (x: number, y: number, r: number, rgb: string, a: number) => {
    const h = c.createRadialGradient(x, y, 0, x, y, r);
    for (const [p, f] of [
      [0, 1],
      [0.23, 0.5],
      [0.6, 0.14],
      [1, 0],
    ]) {
      h.addColorStop(p, `rgba(${rgb},${a * f})`);
    }
    c.fillStyle = h;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const day = (1 - dark) * (0.84 + 0.1 * S(t * 0.86) + 0.06 * S(t * 1.65));
  halo(73, 21, 70 + 5 * S(t * 0.74), "255,187,77", day * 0.54);
  c.save();
  c.translate(73, 21);
  for (let j = 0; j < 7; j++) {
    c.save();
    c.rotate(0.35 + j * 0.185 + 0.031 * S(0.39 * t + j));
    const l = 75 + 23 * S(j * 2);
    const beam = c.createLinearGradient(0, 0, l, 0);
    beam.addColorStop(0, `rgba(255,230,155,${day * (0.085 + 0.04 * S(t * 0.87 + j))})`);
    beam.addColorStop(1, "rgba(255,204,110,0)");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(l, -5);
    c.lineTo(l, 6);
    c.fill();
    c.restore();
  }
  c.restore();
  const m = dark * (0.81 + 0.13 * S(0.67 * t) + 0.06 * S(1.12 * t));
  halo(239, 16, 32 + 3 * S(0.62 * t), "156,199,255", m * 0.53);
  halo(239, 16, 10, "232,245,255", m * 0.4);
  for (let j = 0; j < 22; j++) {
    halo(257 + j * 11.7, 3 + ((j * 17) % 23), 1.1, "189,216,255", dark * (0.31 + 0.28 * S(t * (0.8 + j * 0.03) + j * 7)));
  }
  c.restore();

  // Banners
  if (cloth) {
    const drawBanner = (x: number, y: number, k: number) => {
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      const phase = t - x * 0.0012;
      for (let i = 0; i < 123; i++) {
        const p = i / 123;
        const u = phase - 1.18 * p;
        const windTime = u + 0.7 * S(phase * 0.49);
        const gLocal = Math.pow(0.5 + 0.5 * S(windTime), 4);
        const dx = p * p * (1.05 + 1.55 * gLocal + 1.06 * S(1.58 * u) + 0.32 * S(2.47 * u + x * 0.032)) + 0.22 * p * S(4 * u - 2 * p);
        const w = 16 - p * (0.25 + 0.19 * S(2 * u));
        const v = 1 - 0.005 * gLocal;
        c.drawImage(cloth, 0, i * 2, 96, 2, dx - w / 2, (i * v) / 3, w, v / 3 + 0.055);
      }
      c.fillStyle = "#432d1b";
      c.fillRect(-11, -1, 22, 2);
      c.fillStyle = "#f5cf77";
      c.fillRect(-11, -1, 22, 0.55);
      c.restore();
    };
    drawBanner(44, 31, 1);
    drawBanner(677, 31, 1);
    drawBanner(137, 34, 0.7);
    drawBanner(625, 34, 0.7);
  }

  // Braziers
  const fireGlow = (x: number, y: number, r: number, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,177,64,${a})`);
    g.addColorStop(1, "rgba(255,118,22,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  c.globalCompositeOperation = "lighter";
  for (const [x, y, k] of [
    [21, 88, 1],
    [699, 88, 1],
    [94, 76, 0.65],
    [586, 72, 0.65],
  ]) {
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
    const w = S(t * 9 + x) + 0.55 * S(t * 19 + x);
    fireGlow(x, y - 4, (22 + dark * 10) * k, 0.24 + dark * 0.17 + 0.055 * w);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    for (let j = -1; j <= 1; j++) {
      const h = 9 + 2 * w - 3 * Math.abs(j);
      c.fillStyle = "rgba(255,142,29,.56)";
      c.beginPath();
      c.moveTo(j * 2 - 2, 0);
      c.quadraticCurveTo(j * 2 - 3, -4, j * 2 + w, -h);
      c.quadraticCurveTo(j * 2 + 3, -4, j * 2 + 2, 0);
      c.fill();
    }
    for (let j = 0; j < 6; j++) {
      const p = (t * 0.6 + j * 0.167 + x) % 1;
      fireGlow(5 * p * S(j * 8 + t * 3) + p * 5, -24 * p, 1.2, 1 - p);
    }
    c.restore();
  }

  // Falling leaves
  c.globalCompositeOperation = "source-over";
  for (const [a, d, e, f] of leaves) {
    const p = (t * (0.055 + 0.05 * d) + a) % 1;
    const y = -12 + p * (114 + 205 * d);
    const x =
      (e < 0.5 ? e * 295 : 532 + (e - 0.5) * 345) +
      p * 79 +
      18 * S(t * 1.3 + f * 22) +
      5 * S(t * 2.7 + a * 9);
    c.save();
    c.translate(x, y);
    c.rotate(f * 9 + t * 1.4 + S(t * 3 + a * 44));
    const z = 0.45 + d * 0.95;
    c.scale(z, z * (0.25 + 0.75 * Math.abs(S(t * 3 + e * 12))));
    c.globalAlpha = Math.min(1, (1 - p) * 12, p * 16) * 0.92;
    c.fillStyle = f < 0.5 ? "#77651d" : "#c89936";
    c.beginPath();
    c.moveTo(-3, 0);
    c.quadraticCurveTo(0, -2.7, 3, 0);
    c.quadraticCurveTo(-0.5, 2, -3, 0);
    c.fill();
    c.restore();
  }
}

export function createArenaAmbientController(): ArenaAmbientController {
  let ambientCanvas: HTMLCanvasElement | null = null;
  let clothCanvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let clothGl: ClothRenderer | null = null;
  let getImagesRef: (() => { base: HTMLImageElement | null; incoming: HTMLImageElement | null }) | null = null;
  let observer: ResizeObserver | null = null;
  let rafId = 0;
  let t = 0;
  let wind = 0;
  let lastNow = 0;
  let viewW = 1;
  let viewH = 1;
  let blendHourA = 12;
  let blendHourB = 12;
  let blendK = 0;
  let state: ArenaAmbientState = {
    place: "cycle",
    hour: 12,
    quality: "high",
    baseSrc: "",
    incomingSrc: null,
    transitionStartedAt: 0,
    transitionDurationMs: 650,
  };
  let imperialCloth: HTMLCanvasElement | null = null;
  let solariaLeaf: HTMLImageElement | null = null;
  const imperialLeaves = Array.from({ length: 24 }, (_, i) => [
    rng(i + 11),
    rng(i + 37),
    rng(i + 71),
    rng(i + 113),
  ]);

  function ensureSolariaLeaf() {
    if (solariaLeaf || typeof Image === "undefined") return;
    const img = new Image();
    img.src = "/assets/arena/solaria-leaf.webp";
    solariaLeaf = img;
  }

  function parseObjectPosY(img: HTMLImageElement | null): number {
    if (!img || typeof getComputedStyle !== "function") return 0.5;
    const raw = getComputedStyle(img).objectPosition || "";
    const parts = raw.trim().split(/\s+/);
    const yToken = parts[1] ?? parts[0] ?? "";
    if (!yToken) return 0.5;
    if (yToken === "top") return 0;
    if (yToken === "center") return 0.5;
    if (yToken === "bottom") return 1;
    if (yToken.endsWith("%")) {
      const val = parseFloat(yToken);
      return Number.isFinite(val) ? val / 100 : 0.5;
    }
    return 0.5;
  }

  function computeProjection(place: ArenaPlaceId, img: HTMLImageElement | null) {
    const dim = ARENA_LOGICAL_SIZE[place];
    const natW = img && img.complete && img.naturalWidth > 0 ? img.naturalWidth : dim.w;
    const natH = img && img.complete && img.naturalHeight > 0 ? img.naturalHeight : dim.h;
    const renderedH = Math.max(viewH, viewW * (natH / natW));
    const scale = renderedH / dim.h;
    const offsetX = (viewW - dim.w * scale) / 2;
    const posY = parseObjectPosY(img);
    const offsetY = (viewH - renderedH) * posY;
    const isLandscape = natW > natH;
    return { dim, scale, offsetX, offsetY, isLandscape };
  }

  function resize() {
    if (!ambientCanvas || !ctx) return;
    const parent = ambientCanvas.parentElement;
    viewW = Math.max(1, parent?.clientWidth || ambientCanvas.clientWidth || 1280);
    viewH = Math.max(1, parent?.clientHeight || ambientCanvas.clientHeight || 720);
    const ratio = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, state.quality === "reduced" ? 1 : 1.5);
    ambientCanvas.width = Math.round(viewW * ratio);
    ambientCanvas.height = Math.round(viewH * ratio);

    if (clothCanvas && clothGl && state.place !== "cycle") {
      const cfg = CLOTH_CONFIGS[state.place];
      const glScale = state.quality === "reduced" ? 0.5 : 0.75;
      clothGl.resize(Math.round(cfg.logicalW * glScale), Math.round(cfg.logicalH * glScale));
    }
  }

  function clearAll() {
    if (ambientCanvas && ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    }
    if (clothGl) clothGl.clear();
    if (clothCanvas) clothCanvas.style.display = "none";
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function paint(now: number) {
    if (!ambientCanvas || !ctx) return;
    const minInterval = state.quality === "reduced" ? 49 : 32;
    if (lastNow > 0 && now - lastNow < minInterval) {
      rafId = requestAnimationFrame(paint);
      return;
    }
    const dt = lastNow > 0 ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    t += dt;

    const isLow = state.quality === "reduced";
    const imgs = getImagesRef ? getImagesRef() : { base: null, incoming: null };
    const { dim, scale, offsetX, offsetY, isLandscape } = computeProjection(state.place, imgs.base);
    const ratio = ambientCanvas.width / Math.max(1, viewW);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, offsetX * ratio, offsetY * ratio);

    if (state.place === "cycle") {
      if (clothCanvas) clothCanvas.style.display = "none";
      if (!imperialCloth) imperialCloth = createImperialClothBanner();
      const darkA = blendHourA >= 18 || blendHourA < 6 ? 1 : 0;
      const darkB = blendHourB >= 18 || blendHourB < 6 ? 1 : 0;
      const dark = darkA * (1 - blendK) + darkB * blendK;
      const gust = Math.pow(0.5 + 0.5 * sin(t * 1.03 + 0.7 * sin(t * 0.49)), 4);
      wind += dt * (5 + 52 * gust);
      drawCycle2D(ctx, t, wind, dark, imperialCloth, imperialLeaves);
    } else {
      const curve = NIGHT_CURVES[state.place];
      const nightA = curve[blendHourA] ?? 0;
      const nightB = curve[blendHourB] ?? nightA;
      const night = nightA * (1 - blendK) + nightB * blendK;

      // Cloth WebGL layer (landscape only — portrait crops exclude the side banners)
      if (clothCanvas && clothGl && isLandscape) {
        clothCanvas.style.display = "block";
        clothCanvas.style.left = `${offsetX}px`;
        clothCanvas.style.top = `${offsetY}px`;
        clothCanvas.style.width = `${dim.w * scale}px`;
        clothCanvas.style.height = `${dim.h * scale}px`;
        clothGl.setPlace(state.place);
        clothGl.render(
          t,
          imgs.base,
          state.baseSrc,
          imgs.incoming,
          state.incomingSrc ?? state.baseSrc,
          state.incomingSrc ? blendK : 0,
        );
      } else if (clothCanvas) {
        clothGl?.clear();
        clothCanvas.style.display = "none";
      }

      if (state.place === "humanos") {
        ensureSolariaLeaf();
        drawSolaria2D(ctx, t, night, isLow, solariaLeaf);
      } else if (state.place === "verdemora") {
        drawVerdemora2D(ctx, t, night, isLow);
      } else {
        drawEterianos2D(ctx, t, night, isLow);
      }
    }

    rafId = requestAnimationFrame(paint);
  }

  function onVisibilityChange() {
    if (typeof document !== "undefined" && document.hidden) {
      stopLoop();
    } else {
      syncLoop();
    }
  }

  function syncLoop() {
    if (!ambientCanvas || !ctx) return;
    if (state.quality === "off" || reducedMotion()) {
      stopLoop();
      clearAll();
      return;
    }
    if (typeof document !== "undefined" && document.hidden) {
      stopLoop();
      return;
    }
    resize();
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(paint);
    }
  }

  return {
    init(ambCanvas, clCanvas, getImages) {
      ambientCanvas = ambCanvas;
      clothCanvas = clCanvas;
      getImagesRef = getImages;
      ctx = ambientCanvas.getContext("2d");
      clothGl = createClothRenderer(clothCanvas);
      observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
      if (ambientCanvas.parentElement) observer?.observe(ambientCanvas.parentElement);
      else observer?.observe(ambientCanvas);
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", onVisibilityChange);
      }
      syncLoop();
    },
    update(nextState) {
      const prevPlace = state.place;
      const prevQuality = state.quality;
      state = nextState;
      if (!nextState.incomingSrc) {
        blendHourA = nextState.hour;
        blendHourB = nextState.hour;
        blendK = 0;
      }
      if (state.place === "humanos") ensureSolariaLeaf();
      if (prevPlace !== state.place && clothGl && state.place !== "cycle") {
        clothGl.setPlace(state.place);
        clothGl.clear();
      }
      if (prevPlace !== state.place || prevQuality !== state.quality) {
        syncLoop();
      }
    },
    setTimeBlend(hourA, hourB, k) {
      blendHourA = hourA;
      blendHourB = hourB;
      blendK = Math.max(0, Math.min(1, k));
    },
    destroy() {
      stopLoop();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      observer?.disconnect();
      observer = null;
      clothGl?.destroy();
      clothGl = null;
      ambientCanvas = null;
      clothCanvas = null;
      ctx = null;
      getImagesRef = null;
    },
  };
}

/** Mantido por compatibilidade externa. */
export function animateImperial(canvas: HTMLCanvasElement, hour: number, quality: string) {
  if (quality === "off" || reducedMotion()) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const cloth = createImperialClothBanner();
  const leaves = Array.from({ length: 24 }, (_, i) => [rng(i + 11), rng(i + 37), rng(i + 71), rng(i + 113)]);
  const dark = hour >= 18 || hour < 6 ? 1 : 0;
  let raf = 0;
  let t = 0;
  let wind = 0;
  let last = 0;
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, quality === "low" ? 1 : 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const scale = Math.max(canvas.width / 720, canvas.height / 405);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - 720 * scale) / 2, 0);
  };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  resize();
  const tick = (now: number) => {
    if (now - last < (quality === "low" ? 49 : 32)) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const dt = last > 0 ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    t += dt;
    const gust = Math.pow(0.5 + 0.5 * sin(t * 1.03 + 0.7 * sin(t * 0.49)), 4);
    wind += dt * (5 + 52 * gust);
    ctx.clearRect(0, 0, 720, 405);
    drawCycle2D(ctx, t, wind, dark, cloth, leaves);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    observer?.disconnect();
  };
}
