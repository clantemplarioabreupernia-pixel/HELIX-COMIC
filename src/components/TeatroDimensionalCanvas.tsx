import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Camera, RotateCcw } from 'lucide-react';
import { Beat, Cue, Layer, Recipe } from '../comic.schema';
import { XorShift32 } from '../engine/deterministic';
import { evaluatePsiHelixForRecipe, PsiHelixFrameState } from '../engine/psiHelixMaster';
import { renderUnifiedArtworkFrame } from '../engine/unifiedMediaSynthesizer';
import { resolveSceneForRecipeBeat, STORYBOOK_ASSETS } from '../motor/storybookAssets';

interface TeatroDimensionalCanvasProps {
  recipe: Recipe;
  currentTime: number;
  tension: number;
  activeCues: Cue[];
  isPlaying: boolean;
  psiState?: PsiHelixFrameState;
  onSnapshot?: (dataUrl: string) => void;
}

const ATMOSPHERE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FRAGMENT = `
  uniform float uTime;
  uniform float uTension;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uRayColor;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float grad = smoothstep(0.0, 0.92, uv.y);
    vec3 col = mix(uSkyHorizon, uSkyTop, grad);

    // Rayos crepusculares volumétricos desde el vértice superior izquierdo-central
    vec2 lightOrigin = vec2(0.35 + sin(uTime * 0.17) * 0.12, 1.15);
    vec2 dir = uv - lightOrigin;
    float angle = atan(dir.y, dir.x);
    float dist = length(dir);

    float beam1 = sin(angle * 16.0 + uTime * 0.45) * 0.5 + 0.5;
    float beam2 = sin(angle * 9.0 - uTime * 0.31) * 0.5 + 0.5;
    float rays = pow(beam1 * 0.65 + beam2 * 0.35, 2.4);
    float radialFade = exp(-dist * 1.45);
    float mist = noise(uv * vec2(4.0, 2.5) + vec2(uTime * 0.04, -uTime * 0.02));

    col += uRayColor * rays * radialFade * (0.35 + uTension * 0.45) * (0.65 + 0.35 * mist);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const LAYER_VERTEX = `
  uniform float uTime;
  uniform float uTension;
  uniform float uViscoelastic;
  uniform float uDepth;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = 0.0;
    if (uViscoelastic > 0.5) {
      float amp = 0.055 + uTension * 0.11;
      wave = sin(pos.x * 1.45 + uTime * 1.35 + uDepth * 4.0) *
             cos(pos.y * 1.25 - uTime * 0.95) * amp;
      pos.z += wave;
      pos.x += sin(pos.y * 0.9 + uTime * 0.7) * amp * 0.25;
    }
    vWave = wave;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normalize(vec3(-wave * 1.8, wave * 1.4, 1.0)));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LAYER_FRAGMENT = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uTension;
  uniform float uMode; // 0 = matte, 1 = cauchy-glass, 2 = emissive
  uniform float uOpacity;
  uniform vec3 uTint;
  uniform vec2 uParallax;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vWave;

  void main() {
    vec2 uv = clamp(vUv + uParallax, 0.002, 0.998);
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(0.0, dot(normalize(vNormalView), viewDir)), 2.6);

    vec3 color;
    if (uMode > 0.5 && uMode < 1.5) {
      // Dispersión cromática de Cauchy n(λ) = A + B / λ²
      float B_cauchy = 0.0042 + uTension * 0.011;
      vec2 dispDir = normalize(uv - 0.5 + vec2(0.0001));
      float rShift = B_cauchy / (0.65 * 0.65);
      float gShift = B_cauchy / (0.53 * 0.53);
      float bShift = B_cauchy / (0.44 * 0.44);

      float r = texture2D(uMap, clamp(uv + dispDir * rShift * 0.45 + vec2(vWave * 0.08, 0.0), 0.0, 1.0)).r;
      float g = texture2D(uMap, clamp(uv + dispDir * gShift * 0.45, 0.0, 1.0)).g;
      float b = texture2D(uMap, clamp(uv + dispDir * bShift * 0.45 - vec2(vWave * 0.08, 0.0), 0.0, 1.0)).b;
      color = vec3(r, g, b);

      // Caústica y brillo Fresnel vítreo
      float caustic = pow(max(0.0, sin(uv.x * 18.0 + uTime * 1.4 + uv.y * 12.0)), 6.0);
      color += vec3(0.45, 0.78, 1.0) * fresnel * (0.42 + uTension * 0.35);
      color += uTint * caustic * (0.14 + uTension * 0.16);
    } else if (uMode >= 1.5) {
      // Capa emisiva con realce de bordes cálidos y respiración orgánica
      color = texture2D(uMap, uv).rgb;
      float lum = dot(color, vec3(0.299, 0.587, 0.114));
      float pulse = 0.85 + 0.25 * sin(uTime * 2.2);
      color += uTint * (fresnel * 0.5 + smoothstep(0.45, 0.95, lum) * 0.24 * pulse);
    } else {
      // Capa mate con relieve sutil y niebla atmosférica
      color = texture2D(uMap, uv).rgb;
      color = mix(color, color * uTint * 1.15, 0.18 + uTension * 0.14);
      color += vec3(0.95, 0.82, 0.62) * fresnel * 0.12;
    }

    // Viñeta suave en bordes para integrar planos en el espacio 3D sin cortes duros
    vec2 edge = smoothstep(0.0, 0.075, vUv) * smoothstep(1.0, 0.925, vUv);
    float mask = edge.x * edge.y;
    gl_FragColor = vec4(color, uOpacity * mask);
  }
`;

const CRYSTAL_VERTEX = `
  uniform float uTime;
  uniform float uTension;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec3 displaced = position * (1.0 + 0.05 * sin(uTime * 2.4 + position.y * 3.0) * (0.3 + uTension));
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CRYSTAL_FRAGMENT = `
  uniform float uTime;
  uniform float uTension;
  uniform vec3 uCoreColor;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.2);

    // Dispersión espectral Cauchy simulada en las aristas del prisma
    float angle = atan(N.y, N.x) + uTime * 0.6;
    vec3 prism = vec3(
      0.55 + 0.45 * sin(angle + 0.0),
      0.55 + 0.45 * sin(angle + 2.094),
      0.55 + 0.45 * sin(angle + 4.188)
    );

    float spec = pow(max(0.0, dot(reflect(-normalize(vec3(0.4, 0.8, 0.5)), N), V)), 28.0);
    vec3 col = mix(uCoreColor * 0.35, prism, 0.45 + uTension * 0.35);
    col += prism * fresnel * 0.85 + vec3(1.0, 0.96, 0.88) * spec * 1.1;

    float alpha = clamp(0.28 + fresnel * 0.64 + spec * 0.2, 0.25, 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

const PARTICLE_VERTEX = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uTension;
  uniform float uPixelRatio;
  varying float vPhase;
  varying float vEnergy;

  void main() {
    vPhase = aPhase;
    vec3 p = position;
    float drift = uTime * (0.28 + uTension * 0.42) + aPhase;
    p.x += sin(drift * 1.1 + p.y * 0.8) * 0.35;
    p.y += cos(drift * 0.85 + p.z * 0.7) * 0.28 + mod(uTime * 0.08 + aPhase, 1.4) - 0.7;
    p.z += sin(drift * 0.65) * 0.25;

    vEnergy = 0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 3.0);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = (aScale * (14.0 + uTension * 10.0) * uPixelRatio) / max(1.0, -mvPos.z);
  }
`;

const PARTICLE_FRAGMENT = `
  uniform vec3 uColorCool;
  uniform vec3 uColorWarm;
  uniform float uTension;
  varying float vPhase;
  varying float vEnergy;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = exp(-d * d * 14.0);
    vec3 col = mix(uColorCool, uColorWarm, clamp(uTension * 0.75 + sin(vPhase) * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col, glow * (0.45 + 0.55 * vEnergy));
  }
`;

function interpolateCameraTrack(recipe: Recipe, tSec: number): [number, number, number] {
  const camTrack = recipe.causeEffect.tracks.find((tr) => tr.type === 'camera' || tr.id === 'cam');
  if (!camTrack || camTrack.keyframes.length === 0) return [0, 0, 7.2];
  const kfs = camTrack.keyframes;
  const toVec = (v: unknown): [number, number, number] => {
    if (Array.isArray(v) && v.length >= 3) {
      return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 7];
    }
    return [0, 0, 7];
  };
  if (tSec <= kfs[0].t) return toVec(kfs[0].v);
  if (tSec >= kfs[kfs.length - 1].t) return toVec(kfs[kfs.length - 1].v);
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (tSec >= a.t && tSec <= b.t) {
      const u = (tSec - a.t) / Math.max(1e-5, b.t - a.t);
      const smoothU = u * u * (3 - 2 * u);
      const va = toVec(a.v);
      const vb = toVec(b.v);
      return [
        va[0] + (vb[0] - va[0]) * smoothU,
        va[1] + (vb[1] - va[1]) * smoothU,
        va[2] + (vb[2] - va[2]) * smoothU,
      ];
    }
  }
  return toVec(kfs[0].v);
}

function findActiveBeat(beats: Beat[], tSec: number): Beat {
  let active = beats[0];
  for (const b of beats) {
    if (tSec >= b.t) active = b;
  }
  return active ?? { t: 0, tension: 0.1, act: 1, label: 'Inicio de escena' };
}

export const TeatroDimensionalCanvas: React.FC<TeatroDimensionalCanvasProps> = ({
  recipe,
  currentTime,
  tension,
  activeCues,
  isPlaying,
  psiState,
  onSnapshot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const userOrbitRef = useRef({ yaw: 0, pitch: 0, zoom: 0, dragging: false, lastX: 0, lastY: 0 });
  const [contextLost, setContextLost] = useState(false);

  const resolvedPsi = useMemo(
    () => psiState ?? evaluatePsiHelixForRecipe(recipe, currentTime),
    [psiState, recipe, currentTime],
  );

  // Refs de estado vivo para leer a 60fps sin recrear la escena ni disparar setState en rAF
  const liveStateRef = useRef({
    recipe,
    currentTime,
    tension,
    isPlaying,
    psi: resolvedPsi,
  });
  liveStateRef.current = { recipe, currentTime, tension, isPlaying, psi: resolvedPsi };

  const activeBeat = useMemo(
    () => findActiveBeat(recipe.vibration.beats, currentTime),
    [recipe.vibration.beats, currentTime],
  );
  const activeAsset = useMemo(
    () => resolveSceneForRecipeBeat(recipe.id, recipe.universo, activeBeat.label, activeBeat.act),
    [recipe.id, recipe.universo, activeBeat.label, activeBeat.act],
  );

  const activeAssetUrlRef = useRef<string>(activeAsset.imageUrl);
  activeAssetUrlRef.current = activeAsset.imageUrl;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      renderer = null;
    }

    // Respaldo procedural 2D si WebGL no está disponible en el navegador/contenedor
    if (!renderer) {
      const fbCanvas = document.createElement('canvas');
      fbCanvas.width = container.clientWidth || 960;
      fbCanvas.height = container.clientHeight || 540;
      fbCanvas.className = 'block h-full w-full';
      container.innerHTML = '';
      container.appendChild(fbCanvas);
      fallbackCanvasRef.current = fbCanvas;

      const fbImgs: Record<string, HTMLImageElement> = {};
      Object.values(STORYBOOK_ASSETS).forEach((entry) => {
        const img = new Image();
        img.src = entry.imageUrl;
        fbImgs[entry.imageUrl] = img;
      });

      const handleFbResize = () => {
        if (!container) return;
        fbCanvas.width = Math.max(320, container.clientWidth || 960);
        fbCanvas.height = Math.max(180, container.clientHeight || 540);
      };
      const fbRo = new ResizeObserver(handleFbResize);
      fbRo.observe(container);

      let fbRaf = 0;
      const startFb = performance.now();
      const renderFb = (nowMs: number) => {
        fbRaf = requestAnimationFrame(renderFb);
        const ctx = fbCanvas.getContext('2d');
        if (!ctx) return;
        const { recipe: curRecipe, currentTime: curT, isPlaying: playing, psi } =
          liveStateRef.current;
        const ambientSec = prefersReducedMotion ? 0 : (nowMs - startFb) * 0.001;
        const animTime = curT * 0.25 + ambientSec * (playing ? 1.0 : 0.42);
        const bgImg = fbImgs[activeAssetUrlRef.current] ?? null;
        renderUnifiedArtworkFrame(
          ctx,
          fbCanvas.width,
          fbCanvas.height,
          psi,
          curRecipe,
          animTime,
          bgImg,
          false,
          'fusion',
          fbImgs,
        );
      };
      fbRaf = requestAnimationFrame(renderFb);
      return () => {
        cancelAnimationFrame(fbRaf);
        fbRo.disconnect();
        fallbackCanvasRef.current = null;
      };
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 960, container.clientHeight || 540);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    const canvas = renderer.domElement;
    canvas.className = 'block h-full w-full';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 960) / (container.clientHeight || 540),
      0.1,
      80,
    );
    camera.position.set(0, 0.2, 7.6);

    // Preload all 4 storybook textures once so scene switches are seamless and zero-flicker
    const loader = new THREE.TextureLoader();
    const loadedTextures: Record<string, THREE.Texture> = {};
    Object.values(STORYBOOK_ASSETS).forEach((entry) => {
      const tex = loader.load(entry.imageUrl, (loaded) => {
        loaded.needsUpdate = true;
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      loadedTextures[entry.imageUrl] = tex;
    });

    // 1. Atmósfera volumétrica con rayos crepusculares GLSL
    const skyUniforms = {
      uTime: { value: 0 },
      uTension: { value: 0.2 },
      uSkyTop: { value: new THREE.Color('#060913') },
      uSkyHorizon: { value: new THREE.Color('#13223b') },
      uRayColor: { value: new THREE.Color('#f59e0b') },
    };
    const skyPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 26),
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        uniforms: skyUniforms,
        depthWrite: false,
      }),
    );
    skyPlane.position.set(0, 0, -10.5);
    scene.add(skyPlane);

    // 2. Planos dimensionales 2.5D desde recipe.dimensioning.layers
    const layerGroup = new THREE.Group();
    scene.add(layerGroup);

    const layerItems: Array<{
      mesh: THREE.Mesh;
      uniforms: Record<string, THREE.IUniform>;
      layer: Layer;
      index: number;
    }> = [];

    const rebuildLayers = (currentRecipe: Recipe) => {
      while (layerGroup.children.length > 0) {
        const child = layerGroup.children[0] as THREE.Mesh;
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
        layerGroup.remove(child);
      }
      layerItems.length = 0;

      const layers = currentRecipe.dimensioning.layers;
      layers.forEach((layer, idx) => {
        const segs = layer.physics === 'viscoelastic' ? 40 : 8;
        const scale = 1.15 - layer.depth * 0.22;
        const geo = new THREE.PlaneGeometry(8.8 * scale, 4.95 * scale, segs, Math.round(segs * 0.6));
        const modeVal = layer.material === 'cauchy-glass' ? 1.0 : layer.material === 'emissive' ? 2.0 : 0.0;
        const tint =
          layer.material === 'emissive'
            ? new THREE.Color('#fbbf24')
            : layer.material === 'cauchy-glass'
              ? new THREE.Color('#38bdf8')
              : new THREE.Color('#94a3b8');

        const uniforms: Record<string, THREE.IUniform> = {
          uMap: { value: loadedTextures[activeAssetUrlRef.current] ?? loadedTextures[STORYBOOK_ASSETS.yggdrasil_aurora.imageUrl] },
          uTime: { value: 0 },
          uTension: { value: 0.2 },
          uViscoelastic: { value: layer.physics === 'viscoelastic' ? 1.0 : 0.0 },
          uDepth: { value: layer.depth },
          uMode: { value: modeVal },
          uOpacity: { value: idx === 0 ? 0.98 : Math.max(0.38, 0.78 - idx * 0.08) },
          uTint: { value: tint },
          uParallax: { value: new THREE.Vector2(0, 0) },
        };

        const mat = new THREE.ShaderMaterial({
          vertexShader: LAYER_VERTEX,
          fragmentShader: LAYER_FRAGMENT,
          uniforms,
          transparent: true,
          depthWrite: idx === 0,
          blending: layer.material === 'emissive' ? THREE.AdditiveBlending : THREE.NormalBlending,
        });

        const mesh = new THREE.Mesh(geo, mat);
        const zPos = -5.4 + layer.depth * 4.6;
        mesh.position.set(0, 0, zPos);
        layerGroup.add(mesh);
        layerItems.push({ mesh, uniforms, layer, index: idx });
      });
    };

    rebuildLayers(liveStateRef.current.recipe);
    let lastRecipeId = liveStateRef.current.recipe.id;
    let lastLayerCount = liveStateRef.current.recipe.dimensioning.layers.length;

    // 3. Prisma Cristal Cauchy central interactivo
    const crystalUniforms = {
      uTime: { value: 0 },
      uTension: { value: 0.2 },
      uCoreColor: { value: new THREE.Color('#38bdf8') },
    };
    const crystalMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      new THREE.ShaderMaterial({
        vertexShader: CRYSTAL_VERTEX,
        fragmentShader: CRYSTAL_FRAGMENT,
        uniforms: crystalUniforms,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    );
    crystalMesh.position.set(0, -0.15, 0.55);
    scene.add(crystalMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.015, 16, 96),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.45,
      }),
    );
    ringMesh.rotation.x = Math.PI * 0.38;
    scene.add(ringMesh);

    // 4. Ecosistema GPU de partículas vivas deterministas (XorShift32)
    const particleCount = 1200;
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const rng = new XorShift32(liveStateRef.current.recipe.mentalism.seed);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3 + 0] = (rng.nextFloat01() - 0.5) * 14.0;
      positions[i * 3 + 1] = (rng.nextFloat01() - 0.5) * 8.0;
      positions[i * 3 + 2] = (rng.nextFloat01() - 0.3) * 6.5;
      scales[i] = 0.6 + rng.nextFloat01() * 1.9;
      phases[i] = rng.nextFloat01() * Math.PI * 2;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const particleUniforms = {
      uTime: { value: 0 },
      uTension: { value: 0.2 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColorCool: { value: new THREE.Color('#38bdf8') },
      uColorWarm: { value: new THREE.Color('#fbbf24') },
    };
    const particles = new THREE.Points(
      particleGeo,
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX,
        fragmentShader: PARTICLE_FRAGMENT,
        uniforms: particleUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(particles);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation loop (siempre vivo de forma orgánica; nunca dispara setState)
    let rafId = 0;
    const startClock = performance.now();
    const renderLoop = (nowMs: number) => {
      rafId = requestAnimationFrame(renderLoop);
      const { recipe: curRecipe, currentTime: curT, tension: curTension, isPlaying: playing, psi } =
        liveStateRef.current;

      if (
        curRecipe.id !== lastRecipeId ||
        curRecipe.dimensioning.layers.length !== lastLayerCount
      ) {
        rebuildLayers(curRecipe);
        lastRecipeId = curRecipe.id;
        lastLayerCount = curRecipe.dimensioning.layers.length;
      }

      const ambientWallSec = prefersReducedMotion ? 0 : (nowMs - startClock) * 0.001;
      const uTime = curT * 0.22 + ambientWallSec * (playing ? 1.0 : 0.42);
      const activeTex =
        loadedTextures[activeAssetUrlRef.current] ??
        loadedTextures[STORYBOOK_ASSETS.yggdrasil_aurora.imageUrl];

      // Atmósfera cromática unificada con el Canal 1 (Cauchy λ_k) y tensión dramática
      const psiColor = new THREE.Color(psi.imagenCauchy.hex);
      const rimColor = new THREE.Color(psi.imagenCauchy.rimHex);
      skyUniforms.uTime.value = uTime;
      skyUniforms.uTension.value = curTension;
      skyUniforms.uSkyHorizon.value
        .set('#13223b')
        .lerp(psiColor, 0.25 + curTension * 0.45);
      skyUniforms.uRayColor.value
        .copy(rimColor)
        .lerp(new THREE.Color('#f59e0b'), 0.35 + curTension * 0.45);

      // Cámara 6D: keyframes + Bloch/Toric-Kalman offset + órbita manual
      const [trackX, trackY, trackZ] = interpolateCameraTrack(curRecipe, curT);
      const [blochCamX, blochCamY, blochCamZ] = psi.video6D.cameraOffset;
      const orbit = userOrbitRef.current;
      const breathX = prefersReducedMotion ? 0 : Math.sin(uTime * 0.45) * 0.14;
      const breathY = prefersReducedMotion ? 0 : Math.cos(uTime * 0.38) * 0.09;

      const targetCamX = trackX * 1.45 + blochCamX * 1.1 + orbit.yaw * 2.8 + breathX;
      const targetCamY = trackY * 1.2 + blochCamY * 0.9 + orbit.pitch * 1.8 + breathY + 0.12;
      const targetCamZ = Math.max(2.6, Math.min(12.5, trackZ * 0.78 + blochCamZ + orbit.zoom));

      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.y += (targetCamY - camera.position.y) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(trackX * 0.35 + blochCamX * 0.25, trackY * 0.25, -1.2);

      // Capas 2.5D con paralaje vivo y dispersión espectral Cauchy
      for (const item of layerItems) {
        item.uniforms.uMap.value = activeTex;
        item.uniforms.uTime.value = uTime;
        item.uniforms.uTension.value = curTension + psi.imagenCauchy.subsurfaceScatter * 0.18;
        (item.uniforms.uTint.value as THREE.Color).lerp(psiColor, 0.06);
        const pFactor = (1.0 - item.layer.depth) * 0.04;
        (item.uniforms.uParallax.value as THREE.Vector2).set(
          -camera.position.x * pFactor * 0.15,
          -camera.position.y * pFactor * 0.15,
        );
        const mirrorDir = psi.verdadMerkle.mirrorParity === -33 ? -1 : 1;
        item.mesh.rotation.y =
          mirrorDir * Math.sin(uTime * 0.25 + item.index) * 0.025 * (0.4 + curTension);
      }

      // Prisma cristalino central acoplado a Polaridad (±33), Formantes (jawOpen) y Bloch Spinor
      const spinDir = psi.verdadMerkle.mirrorParity === -33 ? -1 : 1;
      crystalUniforms.uTime.value = uTime;
      crystalUniforms.uTension.value = curTension;
      crystalUniforms.uCoreColor.value.copy(psiColor).lerp(rimColor, curTension * 0.5);
      crystalMesh.rotation.y = spinDir * uTime * (0.35 + curTension * 0.5);
      crystalMesh.rotation.x = Math.sin(uTime * 0.5) * 0.28 + psi.video6D.blochSpinor[1] * 0.25;
      crystalMesh.scale.setScalar(1.0 + psi.vozFormantes.jawOpen * 0.55);
      crystalMesh.position.y = -0.15 + Math.sin(uTime * 1.2) * 0.1;

      ringMesh.rotation.z = -spinDir * uTime * 0.25;
      ringMesh.rotation.y = psi.video6D.fibonacciThetaRad * 0.25;
      ringMesh.scale.setScalar(1.0 + curTension * 0.25 + psi.vozFormantes.jawOpen * 0.2);

      particleUniforms.uTime.value = uTime;
      particleUniforms.uTension.value = curTension;
      particleUniforms.uColorCool.value.copy(psiColor);
      particleUniforms.uColorWarm.value.copy(rimColor);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      Object.values(loadedTextures).forEach((tex) => tex.dispose());
      particleGeo.dispose();
      skyPlane.geometry.dispose();
      (skyPlane.material as THREE.Material).dispose();
      crystalMesh.geometry.dispose();
      (crystalMesh.material as THREE.Material).dispose();
      ringMesh.geometry.dispose();
      (ringMesh.material as THREE.Material).dispose();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    userOrbitRef.current.dragging = true;
    userOrbitRef.current.lastX = e.clientX;
    userOrbitRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!userOrbitRef.current.dragging) return;
    const dx = e.clientX - userOrbitRef.current.lastX;
    const dy = e.clientY - userOrbitRef.current.lastY;
    userOrbitRef.current.lastX = e.clientX;
    userOrbitRef.current.lastY = e.clientY;
    userOrbitRef.current.yaw = Math.max(-1.2, Math.min(1.2, userOrbitRef.current.yaw - dx * 0.004));
    userOrbitRef.current.pitch = Math.max(-0.8, Math.min(0.8, userOrbitRef.current.pitch + dy * 0.004));
  };

  const handlePointerUp = () => {
    userOrbitRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    userOrbitRef.current.zoom = Math.max(
      -2.6,
      Math.min(3.5, userOrbitRef.current.zoom + e.deltaY * 0.003),
    );
  };

  const resetOrbit = () => {
    userOrbitRef.current = { yaw: 0, pitch: 0, zoom: 0, dragging: false, lastX: 0, lastY: 0 };
  };

  const captureSnapshot = () => {
    const sourceCanvas = rendererRef.current?.domElement ?? fallbackCanvasRef.current;
    if (!sourceCanvas || !onSnapshot) return;
    try {
      const dataUrl = sourceCanvas.toDataURL('image/png');
      onSnapshot(dataUrl);
    } catch {
      // Silencio seguro si el canvas está taint-protected
    }
  };

  return (
    <div className="cristal-panel relative overflow-hidden rounded-xl">
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="aspect-video w-full cursor-grab bg-[#060913] active:cursor-grabbing"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-sm text-slate-300">
          Contexto WebGL pausado — restaurando escenario dimensional...
        </div>
      )}

      {/* Controles discretos en esquina superior derecha */}
      <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-2">
        {onSnapshot && (
          <button
            type="button"
            onClick={captureSnapshot}
            title="Capturar fotograma"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-white"
          >
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            Fotograma
          </button>
        )}
        <button
          type="button"
          onClick={resetOrbit}
          title="Centrar cámara dimensional"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/60 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
          Centrar
        </button>
      </div>

      {/* Subtítulo narrativo editorial en pie del escenario */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent px-5 pt-10 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
          <span className="font-mono tracking-wide text-amber-400">
            Acto {activeBeat.act} · {activeAsset.title} · p={resolvedPsi.dominantToken.prime} ({resolvedPsi.dominantToken.glyph} {resolvedPsi.vozFormantes.phoneme})
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            λ={resolvedPsi.imagenCauchy.wavelengthNm} nm · {resolvedPsi.musica432.fundamentalHz.toFixed(1)} Hz · Q16 {resolvedPsi.psiMasterQ16}
            {activeCues.length > 0 ? ` · Cue ${activeCues[activeCues.length - 1].track}` : ''}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium text-slate-100 drop-shadow">
          {activeBeat.label}
        </p>
      </div>
    </div>
  );
};
