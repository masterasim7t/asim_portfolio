/* AeroShards — vanilla JS port of the React Bits component (no React needed).
   Usage:  import { mountAeroShards } from './aero-shards.js';
           const fx = mountAeroShards(document.getElementById('aeroShards'), { ...props });
           fx.update({ paused: true });  fx.destroy();                                   */
import { draw, frame, init, sampler, storage, surface, target, uniforms } from 'https://esm.sh/vgpu';
import {
  SHARD_SHADER,
  LAYER_BLUR_SHADER,
  SHADOW_SHADER,
  COMPOSITE_SHADER,
  MARKER_SHADER,
  PREFILTER_SHADER,
  DOWNSAMPLE_SHADER,
  BLUR_SHADER,
  FINISH_SHADER
} from './aero-shards-shaders.js';

const CANVAS = 'aero-shards-canvas';

const PLACEMENTS = ['full', 'left', 'right', 'center'];
const MATERIALS = {
  glass: [0, 0, 0, 0],
  chrome: [1, 0, 0, 0]
};
const FLOATS = 24;
const SAMPLES = 160;
const CAMERA = 4;
const FOCUS = 3.1;
const SHARD_FOCUS = 2.75;
const LAYER_SCALES = [1, 0.5];
const MAX_BANK = 1.0;
const DEPTHS = [2.7, 3.9, 5.6, 8.1, 11.6];
const SHARE = [0.26, 0.23, 0.2, 0.17, 0.14];
const GROWTH = [1, 1.3, 1.8, 2.6, 3.6];
const FADE = [1, 0.8, 0.52, 0.32, 0.2];
const LEVELS = DEPTHS.length;
const INTRO_SECONDS = 3.4;
const MARKER_STYLES = { plus: 0, dots: 1 };
const MARKER_FLOATS = 8;
const MARKER_PHASES = [
  [0.37, 0.61],
  [0.83, 0.12],
  [0.21, 0.88],
  [0.66, 0.44],
  [0.05, 0.27]
];
const MAX_RINGS = 4;
const RING_SECONDS = 2.6;
const BLOOM_LEVELS = 4;
const FULL_SLOPES = [
  [0.2, -0.78],
  [-0.72, 0.02],
  [0.58, -0.06],
  [-0.24, 0.62],
  [0.8, 0.3]
];
const SIDE_OFFSETS = [0.84, 0.62, 0.44, 0.28, 0.14];
const RING_SIZES = [
  [0.98, 0.78],
  [0.9, 0.7],
  [0.84, 0.64],
  [0.8, 0.6],
  [0.76, 0.56]
];
const TAU = Math.PI * 2;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const smoother = x => {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

let probe = null;

const parseColor = (value, fallback) => {
  if (value === 'transparent') return null;
  if (typeof document === 'undefined') return fallback;
  if (!probe) probe = document.createElement('canvas').getContext('2d');
  if (!probe) return fallback;
  probe.fillStyle = '#000000';
  probe.fillStyle = value;
  const text = probe.fillStyle;
  if (text.startsWith('#')) {
    const hex = parseInt(text.slice(1), 16);
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }
  const match = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(text);
  if (!match) return fallback;
  if (match[4] !== undefined && Number(match[4]) === 0) return null;
  return [Number(match[1]) / 255, Number(match[2]) / 255, Number(match[3]) / 255];
};

const prefersReduced = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

const latticeHash = (a, b, c, d) => {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= Math.imul(c + 0x27d4eb2f, 0x165667b1) ^ Math.imul(d + 0x7f4a7c15, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

const random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const ribbonPoint = (placement, level, s, aspect, out) => {
  let u;
  let v;
  let d;
  if (placement === 0) {
    u = -1.32 + 2.64 * s;
    const slope = FULL_SLOPES[level];
    v =
      slope[0] +
      (slope[1] - slope[0]) * s +
      0.1 * Math.sin(s * TAU * 0.7 + level * 2.3) +
      0.045 * Math.sin(s * TAU * 1.9 + level);
    d = DEPTHS[level] + 0.35 * Math.sin(s * Math.PI * 1.4 + level * 1.9);
  } else if (placement === 3) {
    const angle = s * TAU + level * 0.9 + Math.PI * 0.5;
    const size = RING_SIZES[level];
    u = Math.cos(angle) * size[0];
    v = Math.sin(angle) * size[1] - 0.02;
    d = DEPTHS[level] * 1.1 - Math.sin(angle) * (0.5 + level * 0.25);
  } else {
    const mirror = placement === 1 ? -1 : 1;
    v = 1.32 - 2.64 * s;
    u =
      mirror *
      (SIDE_OFFSETS[level] +
        0.1 * Math.sin(s * TAU * 0.6 + level * 1.3) +
        0.03 * Math.sin(s * TAU * 2.1 + level) -
        0.08 * (1 - s));
    d = DEPTHS[level] + 0.3 * Math.sin(s * Math.PI * 1.2 + level);
  }
  out[0] = (u * aspect * d) / CAMERA;
  out[1] = (v * d) / CAMERA;
  out[2] = CAMERA - d;
  return out;
};

const createShards = (count, seed) => {
  const next = random(seed);
  const shards = [];
  let made = 0;
  for (let level = 0; level < LEVELS; level += 1) {
    const amount = level === LEVELS - 1 ? count - made : Math.round(count * SHARE[level]);
    made += amount;
    for (let index = 0; index < amount; index += 1) {
      const flat = next() * 2 - 1;
      const family = next();
      const outline = [];
      if (family < 0.55) {
        const spread = 0.17 + next() * 0.15;
        outline.push([1, (next() - 0.5) * 0.08]);
        outline.push([-0.5 - next() * 0.25, spread * (0.8 + next() * 0.4)]);
        outline.push([-0.5 - next() * 0.25, -spread * (0.8 + next() * 0.4)]);
      } else if (family < 0.8) {
        const spread = 0.2 + next() * 0.14;
        outline.push([1, 0]);
        outline.push([(next() - 0.3) * 0.5, spread]);
        outline.push([-0.55 - next() * 0.2, (next() - 0.5) * 0.1]);
        outline.push([(next() - 0.3) * 0.5, -spread * (0.8 + next() * 0.4)]);
      } else {
        const sides = next() < 0.5 ? 4 : 5;
        const stretch = 0.4 + next() * 0.3;
        const turn = next() * TAU;
        for (let corner = 0; corner < sides; corner += 1) {
          const angle = turn + ((corner + (next() - 0.5) * 0.6) * TAU) / sides;
          outline.push([Math.cos(angle), Math.sin(angle) * stretch]);
        }
      }
      const sides = outline.length;
      let mx = 0;
      let my = 0;
      for (const point of outline) {
        mx += point[0] / sides;
        my += point[1] / sides;
      }
      const shape = [];
      for (let corner = 0; corner < 5; corner += 1) {
        const point = outline[Math.min(corner, sides - 1)];
        shape.push(point[0] - mx, point[1] - my);
      }
      shards.push({
        level,
        phase: (index + next()) / Math.max(amount, 1),
        lane: Math.sign(flat) * Math.pow(Math.abs(flat), 0.85),
        layer: Math.sqrt(-2 * Math.log(Math.max(next(), 1e-6))) * Math.cos(TAU * next()),
        size: 0.6 + next() * next() * 1.25,
        shape,
        sides,
        thickness: 0.06 + next() * 0.04,
        yaw: (next() - 0.5) * 0.36,
        bank: (next() - 0.5) * 0.5,
        pitch: (next() - 0.5) * 0.24,
        tint: next(),
        drift: [next() * TAU, next() * TAU, next() * TAU],
        rate: [0.3 + next() * 0.35, 0.25 + next() * 0.35, 0.3 + next() * 0.3],
        flutter: [next() * TAU, 0.5 + next() * 0.5],
        arrive: next(),
        sign: next() < 0.5 ? -1 : 1,
        slot: [next() * TAU, 0.06 + 0.3 * Math.sqrt(next()), next() - 0.5, next() < 0.85 ? 1 : -1],
        offset: [0, 0, 0],
        velocity: [0, 0, 0],
        tilt: 0,
        tiltVelocity: 0,
        flash: 0,
        gather: 0,
        joined: false,
        position: [0, 0, 0],
        s: 0
      });
    }
  }
  return shards;
};

const DEFAULTS = {
  shardColor: '#896ABD',
  accentColor: '#A855F7',
  backgroundColor: 'transparent',
  lightMode: false,
  placement: 'full',
  material: 'glass',
  count: 1300,
  shardSize: 1,
  spread: 1,
  twist: 1,
  billow: 1,
  speed: 1,
  scale: 1,
  depthOfField: 0.75,
  glow: 0.35,
  grain: 0.06,
  vignette: 0.3,
  intro: true,
  mouseInteraction: true,
  mouseStrength: 0.6,
  markers: 'plus',
  pulseOnClick: true,
  holdToGather: true,
  parallax: 0.5,
  paused: false,
  dpr: 2
};

const resolveSettings = raw => {
  const p = { ...DEFAULTS, ...raw };
  return {
    shard: parseColor(p.shardColor, [0.54, 0.42, 0.74]) ?? [0.54, 0.42, 0.74],
    accent: parseColor(p.accentColor, [0.66, 0.33, 0.97]) ?? [0.66, 0.33, 0.97],
    paper: parseColor(p.backgroundColor, null),
    lightMode: p.lightMode,
    placement: Math.max(0, PLACEMENTS.indexOf(p.placement)),
    material: MATERIALS[p.material] ?? MATERIALS.glass,
    count: Math.round(clamp(p.count, 100, 6000)),
    shardSize: clamp(p.shardSize, 0.2, 4),
    spread: clamp(p.spread, 0, 3),
    twist: clamp(p.twist, 0, 3),
    billow: clamp(p.billow, 0, 3),
    speed: clamp(p.speed, 0, 4),
    scale: clamp(p.scale, 0.4, 2.5),
    depthOfField: clamp(p.depthOfField, 0, 1),
    glow: clamp(p.glow, 0, 2),
    grain: clamp(p.grain, 0, 0.5),
    vignette: clamp(p.vignette, 0, 1),
    intro: p.intro,
    mouseInteraction: p.mouseInteraction,
    mouseStrength: clamp(p.mouseStrength, 0, 1),
    markers: MARKER_STYLES[p.markers] ?? -1,
    pulseOnClick: p.pulseOnClick,
    holdToGather: p.holdToGather,
    parallax: clamp(p.parallax, 0, 1),
    paused: p.paused,
    dpr: Math.max(0.5, p.dpr)
  };
};

export function mountAeroShards(container, props = {}) {
  if (!container) return { update() {}, destroy() {} };

  let currentProps = props;
  const settingsRef = { current: resolveSettings(props) };

  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.style.overflow = 'hidden';

  const canvas = document.createElement('canvas');
  canvas.className = CANVAS;
  canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;';
  container.appendChild(canvas);

  let disposed = false;
  let gpu = null;
  let raf = 0;
  const cleanups = [];

  const fail = error => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    gpu?.dispose();
    gpu = null;
    currentProps.onError?.(error instanceof Error ? error : new Error(String(error)));
  };

  const start = async () => {
    if (typeof navigator === 'undefined' || !('gpu' in navigator)) throw new Error('WebGPU is not available');
    const instance = await init({ powerPreference: 'high-performance' });
    gpu = instance;
    if (disposed) {
      instance.dispose();
      return;
    }
    cleanups.push(instance.onError(fail));
    const format = navigator.gpu.getPreferredCanvasFormat();
    const sizeFor = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, settingsRef.current.dpr);
      return [
        Math.max(1, Math.round(container.clientWidth * ratio)),
        Math.max(1, Math.round(container.clientHeight * ratio))
      ];
    };
    const output = surface(instance, canvas, {
      autoResize: false,
      size: sizeFor(),
      format,
      alphaMode: 'premultiplied'
    });
    const linear = sampler(instance, {
      minFilter: 'linear',
      magFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge'
    });
    const scene = target(instance, { size: output.size, format: 'rgba16float' });
    const levelSize = index => [
      Math.max(1, Math.round(output.size[0] / 2 ** (index + 1))),
      Math.max(1, Math.round(output.size[1] / 2 ** (index + 1)))
    ];
    const levels = Array.from({ length: BLOOM_LEVELS }, (_, index) => ({
      main: target(instance, { size: levelSize(index), format: 'rgba16float' }),
      spare: target(instance, { size: levelSize(index), format: 'rgba16float' })
    }));
    const frameParams = uniforms(instance, {
      view: [1, 1, 1, 0],
      eye: [0, 0, CAMERA, FOCUS],
      forward: [0, 0, -1, 0],
      right: [1, 0, 0, 0],
      up: [0, 1, 0, 0],
      shard: [0.54, 0.42, 0.74, 0.5],
      accent: [0.66, 0.33, 0.97, 0],
      marker: [0, 1, 4, CAMERA],
      surface: [7, 0, 0, 2.4]
    });
    const channel = new MessageChannel();
    cleanups.push(() => channel.port1.close());
    const breathe = () =>
      new Promise(resolve => {
        channel.port1.onmessage = resolve;
        channel.port2.postMessage(0);
      });
    const pending = [];
    const prepare = (item, signature) => {
      const ready = item.compile(signature);
      ready.catch(() => {});
      pending.push(ready);
      return item;
    };
    const groupSize = scale => [
      Math.max(1, Math.round(output.size[0] * scale)),
      Math.max(1, Math.round(output.size[1] * scale))
    ];
    const groups = LAYER_SCALES.map((scale, index) => ({
      scale,
      layer: target(instance, { size: groupSize(scale), format: 'rgba16float', depth: 'depth32float' }),
      shaded: target(instance, { size: groupSize(scale), format: 'rgba16float' }),
      temp: target(instance, { size: index === 0 ? [1, 1] : groupSize(scale), format: 'rgba16float' }),
      blurred: target(instance, { size: index === 0 ? [1, 1] : groupSize(scale), format: 'rgba16float' }),
      softReady: index !== 0
    }));
    const params = groups.map(() => uniforms(instance, { view: [1, 1, 1, 0], look: [0.7, 0, 0, 0] }));
    const shades = groups.map(() => uniforms(instance, { info: [0, 0, 0, 0], more: [0, 0, 0, 0] }));
    const solids = [];
    const edges = [];
    const shadows = [];
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index];
      solids.push(
        prepare(
          draw(instance, {
            shader: SHARD_SHADER,
            entry: { fragment: 'fs_solid' },
            vertices: 6,
            cull: 'none',
            depth: { write: true, compare: 'less' },
            label: `aero-shards-solid-${index}`
          }),
          group.layer
        )
      );
      await breathe();
      if (disposed) return;
      edges.push(
        prepare(
          draw(instance, {
            shader: SHARD_SHADER,
            entry: { fragment: 'fs_edge' },
            vertices: 6,
            cull: 'none',
            depth: { write: false, compare: 'less' },
            blend: 'premultiplied',
            label: `aero-shards-edge-${index}`
          }),
          group.layer
        )
      );
      await breathe();
      if (disposed) return;
      shadows.push(
        prepare(
          draw(instance, {
            shader: SHADOW_SHADER,
            label: `aero-shards-shadow-${index}`,
            set: { source: group.layer, depthMap: group.layer.depth, shadeInfo: shades[index] }
          }),
          group.shaded
        )
      );
    }
    let markerCapacity = 0;
    let markerBuffer = null;
    let markerData = new Float32Array(0);
    const markerDraw = prepare(
      draw(instance, {
        shader: MARKER_SHADER,
        vertices: 6,
        cull: 'none',
        depth: false,
        blend: 'premultiplied',
        label: 'aero-shards-markers'
      }),
      scene
    );
    const ensureMarkers = needed => {
      if (needed <= markerCapacity && markerBuffer) return;
      markerCapacity = Math.max(needed, 512);
      markerData = new Float32Array(markerCapacity * MARKER_FLOATS);
      markerBuffer = storage(instance, markerData.byteLength, 'read');
      markerDraw.set({ scene: frameParams, markers: markerBuffer });
    };
    ensureMarkers(512);
    let capacity = 0;
    let shardBuffer = null;
    let upload = new Float32Array(0);
    let staging = new Float32Array(0);
    let depths = new Float32Array(0);
    const ensureCapacity = needed => {
      if (needed <= capacity && shardBuffer) return;
      capacity = Math.max(needed, 256);
      upload = new Float32Array(capacity * FLOATS);
      staging = new Float32Array(capacity * FLOATS);
      depths = new Float32Array(capacity);
      shardBuffer = storage(instance, upload.byteLength, 'read');
      groups.forEach((_, index) => {
        solids[index].set({ scene: frameParams, shards: shardBuffer, layerInfo: params[index] });
        edges[index].set({ scene: frameParams, shards: shardBuffer, layerInfo: params[index] });
      });
    };
    ensureCapacity(settingsRef.current.count);

    const passes = levels.map((level, index) => {
      const source = index === 0 ? scene : levels[index - 1].main;
      const downParams = uniforms(instance, { texel: [0, 0, 0, 0] });
      const horizontalParams = uniforms(instance, { texel: [0, 0, 0, 0] });
      const verticalParams = uniforms(instance, { texel: [0, 0, 0, 0] });
      return {
        source,
        level,
        downParams,
        horizontalParams,
        verticalParams,
        down: prepare(
          draw(instance, {
            shader: index === 0 ? PREFILTER_SHADER : DOWNSAMPLE_SHADER,
            label: `aero-shards-down-${index}`,
            set: { source, linearSampler: linear, bloom: downParams }
          }),
          level.main
        ),
        horizontal: prepare(
          draw(instance, {
            shader: BLUR_SHADER,
            label: `aero-shards-blur-x-${index}`,
            set: { source: level.main, linearSampler: linear, bloom: horizontalParams }
          }),
          level.spare
        ),
        vertical: prepare(
          draw(instance, {
            shader: BLUR_SHADER,
            label: `aero-shards-blur-y-${index}`,
            set: { source: level.spare, linearSampler: linear, bloom: verticalParams }
          }),
          level.main
        )
      };
    });
    const finishParams = uniforms(instance, { info: [0, 0, 0, 1], paper: [0, 0, 0, 0], mode: [0, 0, 0, 0] });
    const finish = prepare(
      draw(instance, {
        shader: FINISH_SHADER,
        label: 'aero-shards-finish',
        set: {
          sceneTexture: scene,
          linearSampler: linear,
          bloom0: levels[0].main,
          bloom1: levels[1].main,
          bloom2: levels[2].main,
          bloom3: levels[3].main,
          finish: finishParams
        }
      }),
      { colors: [format] }
    );
    await breathe();
    if (disposed) return;
    const spreadX = DEPTHS.map(() => uniforms(instance, { texel: [0, 0, 0, 0] }));
    const spreadY = DEPTHS.map(() => uniforms(instance, { texel: [0, 0, 0, 0] }));
    const mixParams = DEPTHS.map(() => uniforms(instance, { info: [1, 0, 0, 0] }));
    const layerPasses = [];
    for (let level = 0; level < LEVELS; level += 1) {
      layerPasses.push(
        groups.map((group, index) => ({
          blurX: prepare(
            draw(instance, {
              shader: LAYER_BLUR_SHADER,
              label: `aero-shards-depth-x-${level}-${index}`,
              set: { source: group.shaded, linearSampler: linear, spreadInfo: spreadX[level] }
            }),
            group.temp
          ),
          blurY: prepare(
            draw(instance, {
              shader: LAYER_BLUR_SHADER,
              label: `aero-shards-depth-y-${level}-${index}`,
              set: { source: group.temp, linearSampler: linear, spreadInfo: spreadY[level] }
            }),
            group.blurred
          ),
          sharp: prepare(
            draw(instance, {
              shader: COMPOSITE_SHADER,
              label: `aero-shards-sharp-${level}-${index}`,
              blend: 'premultiplied',
              set: { source: group.shaded, linearSampler: linear, mixInfo: mixParams[level] }
            }),
            scene
          ),
          soft: prepare(
            draw(instance, {
              shader: COMPOSITE_SHADER,
              label: `aero-shards-soft-${level}-${index}`,
              blend: 'premultiplied',
              set: { source: group.blurred, linearSampler: linear, mixInfo: mixParams[level] }
            }),
            scene
          )
        }))
      );
      await breathe();
      if (disposed) return;
    }
    await Promise.all(pending);
    if (disposed) return;
    channel.port1.close();

    const paths = Array.from({ length: LEVELS }, () => ({
      position: new Float32Array(SAMPLES * 3),
      tangent: new Float32Array(SAMPLES * 3),
      across: new Float32Array(SAMPLES * 3),
      lift: new Float32Array(SAMPLES * 3),
      length: 1
    }));
    const markerCounts = [0, 0, 0, 0, 0];
    const markerStarts = [0, 0, 0, 0, 0];
    const raw = new Float32Array((SAMPLES + 1) * 3);
    const lengths = new Float32Array(SAMPLES + 1);
    const point = [0, 0, 0];
    let pathKey = '';

    const state = {
      visible: false,
      clock: 0,
      last: 0,
      travel: new Float64Array(LEVELS),
      roll: 0,
      twist: 0,
      drift: 0,
      introAt: -1,
      weights: PLACEMENTS.map((_, index) => (index === settingsRef.current.placement ? 1 : 0)),
      weightVelocity: [0, 0, 0, 0],
      shards: createShards(settingsRef.current.count, 1337),
      order: [],
      pointer: [0.5, 0.5],
      inside: false,
      presence: 0,
      yaw: 0,
      pitch: 0,
      yawVelocity: 0,
      pitchVelocity: 0,
      pressAt: -1,
      pressPoint: null,
      holding: false,
      hold: 0,
      reach: 0,
      gatherCenter: [0, 0, 0],
      rings: [],
      markerDrift: 0,
      markerTarget: '',
      markerTotal: 0,
      targets: new Map(),
      quiet: 0,
      seen: null
    };

    const buildPaths = aspect => {
      const closed = state.weights[3] > 0.999;
      const key = `${aspect.toFixed(4)}|${state.weights.map(w =>
