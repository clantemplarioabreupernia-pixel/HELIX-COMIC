// src/components/HyperPoetStageCanvas.tsx
// Personaje humano hiperrealista 3D esculpido (cabeza SDF 72x64, dispersión subsuperficial GLSL SSS,
// deformación labial en tiempo real por fonemas españoles, ojos multicapa con iris y córnea húmeda,
// parpadeo biológico, manos de 5 dedos y coreografía poética acoplada a Ω_56 / Ψ_HELIX(t)).

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, RotateCcw, Video, VideoOff } from 'lucide-react';
import { Recipe } from '../comic.schema';
import { XorShift32 } from '../engine/deterministic';
import { evaluatePsiHelixForRecipe, PsiHelixFrameState } from '../engine/psiHelixMaster';
import { PoemStanza, VisemeTelemetry } from '../engine/spanishPoemReciter';
import { BroadcastSpaceId, LanguageMode } from '../engine/types';
import { renderUnifiedArtworkFrame } from '../engine/unifiedMediaSynthesizer';
import { resolveSceneForRecipeBeat, STORYBOOK_ASSETS } from '../motor/storybookAssets';
import {
  buildArticulatedFiveFingerHand,
  buildHyperAnatomyLanguageSpec,
  createProceduralIrisTexture,
  createSculptedHumanHeadGeometry,
} from '../utils/helixHyperHumanAnatomy';
import {
  bakeCinemaLightformerEnvironment,
  createProceduralPbrTextureSet,
  createVolumetricLightCone,
} from '../utils/helixPhotorealCinema';

export type PoetCameraLens = 'videocall_85' | 'studio_50' | 'wide_24';

export interface LiveAgentCaption {
  hostName: string;
  englishText: string;
  spanishText: string;
  isSpeaking: boolean;
}

interface HyperPoetStageCanvasProps {
  recipe: Recipe;
  currentTime: number;
  tension: number;
  isPlaying: boolean;
  psiState?: PsiHelixFrameState;
  activeStanza: PoemStanza;
  viseme: VisemeTelemetry;
  languageMode?: LanguageMode;
  broadcastSpace?: BroadcastSpaceId;
  onBroadcastSpaceChange?: (space: BroadcastSpaceId) => void;
  preferredLens?: PoetCameraLens | null;
  liveAgentCaption?: LiveAgentCaption | null;
  onSnapshot?: (dataUrl: string) => void;
}

const CAMERA_LENSES: Record<
  PoetCameraLens,
  { label: string; pos: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  videocall_85: { label: '85mm Videollamada', pos: [0.16, 1.59, 0.92], target: [0, 1.56, 0.04], fov: 27 },
  studio_50: { label: '50mm Retrato TV', pos: [0.35, 1.48, 1.85], target: [0, 1.36, 0], fov: 35 },
  wide_24: { label: '24mm Estudio', pos: [0.75, 1.46, 3.15], target: [0, 1.15, 0], fov: 44 },
};

const BROADCAST_SPACE_OPTIONS: Array<{ id: BroadcastSpaceId; label: string }> = [
  { id: 'estudio_galdr_tv', label: 'Estudio TV' },
  { id: 'yggdrasil_aurora', label: 'Yggdrasil' },
  { id: 'forja_sindri', label: 'Forja Sindri' },
];

// Reutilizables preasignados a nivel de módulo (Zero-GC en render loop)
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
    grad.addColorStop(0.5, 'rgba(3, 7, 18, 0.36)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crea el material de piel PBR hiperrealista con Subsurface Scattering (SSS)
 * Y deformación facial en vivo (mandíbula, labios O/U/E/I, pómulos y cejas) vía onBeforeCompile.
 */
function createAnimatedSssHeadMaterial(sssRgb: [number, number, number]) {
  const skinMaps = createProceduralPbrTextureSet('dermal_micro', 137, 256, 3);
  const uniforms = {
    uSssColor: { value: new THREE.Color(sssRgb[0], sssRgb[1], sssRgb[2]) },
    uJawOpen: { value: 0 },
    uLipRound: { value: 0 },
    uLipSpread: { value: 0 },
    uBrowLift: { value: 0 },
    uFacialEnabled: { value: 1 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dfa68a'),
    roughness: 0.4,
    metalness: 0.01,
    roughnessMap: skinMaps.roughnessMap,
    bumpMap: skinMaps.bumpMap,
    bumpScale: 0.0042,
    sheen: 0.56,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#fda4af'),
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
    ior: 1.4,
    envMapIntensity: 1.25,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = uniforms.uSssColor;
    shader.uniforms.uJawOpen = uniforms.uJawOpen;
    shader.uniforms.uLipRound = uniforms.uLipRound;
    shader.uniforms.uLipSpread = uniforms.uLipSpread;
    shader.uniforms.uBrowLift = uniforms.uBrowLift;
    shader.uniforms.uFacialEnabled = uniforms.uFacialEnabled;

    shader.vertexShader =
      `uniform float uJawOpen;\nuniform float uLipRound;\nuniform float uLipSpread;\nuniform float uBrowLift;\nuniform float uFacialEnabled;\nvarying vec3 vAnatLocalPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vAnatLocalPos = position;
        if (uFacialEnabled > 0.5) {
          float frontW = smoothstep(0.03, 0.12, transformed.z);
          float mouthX = exp(-pow(transformed.x / 0.052, 2.0));
          // Mandíbula inferior y mentón descienden al articular vocales abiertas
          float lowerJawMask = smoothstep(-0.083, -0.105, transformed.y) * smoothstep(-0.18, -0.11, transformed.y + 0.02);
          float jawRegion = smoothstep(-0.082, -0.128, transformed.y) * frontW;
          transformed.y -= jawRegion * uJawOpen * 0.022;
          transformed.z -= jawRegion * uJawOpen * 0.006;

          // Labio superior asciende sutilmente en vocales altas y abiertas
          float upperLipW = exp(-pow((transformed.y + 0.072) / 0.014, 2.0)) * mouthX * frontW;
          transformed.y += upperLipW * uJawOpen * 0.0045;
          transformed.z += upperLipW * uLipRound * 0.007;

          // Labio inferior proyección en vocales redondeadas (O/U)
          float lowerLipW = exp(-pow((transformed.y + 0.097) / 0.015, 2.0)) * mouthX * frontW;
          transformed.z += lowerLipW * uLipRound * 0.008;

          // Comisuras de labios y pómulos en vocales extendidas (E/I) y sonrisa sutil
          float cornerW = exp(-pow((abs(transformed.x) - 0.034) / 0.02, 2.0)) * exp(-pow((transformed.y + 0.085) / 0.022, 2.0)) * frontW;
          transformed.x += sign(transformed.x) * cornerW * (uLipSpread * 0.007 - uLipRound * 0.0065);
          transformed.y += cornerW * uLipSpread * 0.0035;

          // Elevación suave de cejas durante énfasis poético
          float browW = exp(-pow((abs(transformed.x) - 0.048) / 0.038, 2.0)) * exp(-pow((transformed.y - 0.042) / 0.022, 2.0)) * frontW;
          transformed.y += browW * uBrowLift * 0.0055;
        }
        `,
      );

    shader.fragmentShader =
      `uniform vec3 uSssColor;\nuniform float uJawOpen;\nvarying vec3 vAnatLocalPos;\n` +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float viewGrazing = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 2.2);
        float cheekFlush = exp(-pow((abs(vAnatLocalPos.x) - 0.068) / 0.045, 2.0) - pow((vAnatLocalPos.y + 0.015) / 0.045, 2.0));
        float lipZone = exp(-pow(vAnatLocalPos.x / 0.034, 2.0) - pow((vAnatLocalPos.y + 0.085) / 0.019, 2.0)) * smoothstep(0.07, 0.145, vAnatLocalPos.z);
        float earFlush = smoothstep(0.11, 0.15, abs(vAnatLocalPos.x)) * exp(-pow(vAnatLocalPos.y / 0.06, 2.0));
        reflectedLight.directDiffuse += uSssColor * (viewGrazing * 0.21 + cheekFlush * 0.085 + lipZone * 0.22 + earFlush * 0.16);
        // Sombra suave en la hendidura bucal cuando la boca articula
        float mouthCavity = exp(-pow(vAnatLocalPos.x / 0.027, 2.0) - pow((vAnatLocalPos.y + 0.086) / (0.006 + uJawOpen * 0.012), 2.0)) * smoothstep(0.11, 0.155, vAnatLocalPos.z);
        reflectedLight.directDiffuse *= (1.0 - mouthCavity * (0.45 + uJawOpen * 0.42));
        `,
      );
  };

  return {
    material,
    uniforms,
    dispose: () => {
      skinMaps.dispose();
      material.dispose();
    },
  };
}

export const HyperPoetStageCanvas: React.FC<HyperPoetStageCanvasProps> = ({
  recipe,
  currentTime,
  tension,
  isPlaying,
  psiState,
  activeStanza,
  viseme,
  languageMode = 'bilingual',
  broadcastSpace,
  onBroadcastSpaceChange,
  preferredLens,
  liveAgentCaption,
  onSnapshot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);

  const [lens, setLens] = useState<PoetCameraLens>('studio_50');
  const [internalSpace, setInternalSpace] = useState<BroadcastSpaceId>('estudio_galdr_tv');
  const [contextLost, setContextLost] = useState(false);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  const activeSpace = broadcastSpace ?? internalSpace;
  const activeSpaceRef = useRef<BroadcastSpaceId>(activeSpace);
  activeSpaceRef.current = activeSpace;

  const lensRef = useRef<PoetCameraLens>(lens);
  lensRef.current = lens;
  const lensDirtyRef = useRef(false);

  useEffect(() => {
    if (preferredLens && preferredLens !== lensRef.current) {
      setLens(preferredLens);
      lensDirtyRef.current = true;
    }
  }, [preferredLens]);

  const resolvedPsi = useMemo(
    () => psiState ?? evaluatePsiHelixForRecipe(recipe, currentTime),
    [psiState, recipe, currentTime],
  );

  const liveRef = useRef({
    recipe,
    currentTime,
    tension,
    isPlaying,
    psi: resolvedPsi,
    viseme,
    stanza: activeStanza,
  });
  liveRef.current = {
    recipe,
    currentTime,
    tension,
    isPlaying,
    psi: resolvedPsi,
    viseme,
    stanza: activeStanza,
  };

  const activeAsset = useMemo(
    () =>
      resolveSceneForRecipeBeat(
        recipe.id,
        recipe.universo,
        activeStanza.lines[0] ?? '',
        activeStanza.act,
      ),
    [recipe.id, recipe.universo, activeStanza.lines, activeStanza.act],
  );
  const effectiveAssetUrl = STORYBOOK_ASSETS[activeSpace]?.imageUrl ?? activeAsset.imageUrl;
  const activeAssetUrlRef = useRef<string>(effectiveAssetUrl);
  activeAssetUrlRef.current = effectiveAssetUrl;

  const selectLens = (next: PoetCameraLens) => {
    setLens(next);
    lensDirtyRef.current = true;
  };

  const selectSpace = (next: BroadcastSpaceId) => {
    setInternalSpace(next);
    onBroadcastSpaceChange?.(next);
  };

  const toggleWebcam = async () => {
    setWebcamError(null);
    if (webcamActive) {
      webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current = null;
      if (webcamVideoRef.current) webcamVideoRef.current.srcObject = null;
      setWebcamActive(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setWebcamError('Cámara local no disponible en este navegador.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      webcamStreamRef.current = stream;
      setWebcamActive(true);
    } catch {
      setWebcamError('Permiso de cámara denegado o sin dispositivo de video.');
    }
  };

  useEffect(() => {
    if (webcamActive && webcamVideoRef.current && webcamStreamRef.current) {
      webcamVideoRef.current.srcObject = webcamStreamRef.current;
    }
  }, [webcamActive]);

  useEffect(() => {
    return () => {
      webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current = null;
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      renderer = null;
    }

    // Respaldo 2D garantizado si WebGL está deshabilitado
    if (!renderer) {
      const fbCanvas = document.createElement('canvas');
      fbCanvas.width = container.clientWidth || 960;
      fbCanvas.height = container.clientHeight || 600;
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

      let fbRaf = 0;
      const startFb = performance.now();
      const renderFb = (nowMs: number) => {
        fbRaf = requestAnimationFrame(renderFb);
        const ctx = fbCanvas.getContext('2d');
        if (!ctx) return;
        const { recipe: curR, currentTime: curT, psi } = liveRef.current;
        const bgImg = fbImgs[activeAssetUrlRef.current] ?? null;
        renderUnifiedArtworkFrame(
          ctx,
          fbCanvas.width,
          fbCanvas.height,
          psi,
          curR,
          curT * 0.25 + (nowMs - startFb) * 0.0004,
          bgImg,
          false,
          'fusion',
          fbImgs,
        );
      };
      fbRaf = requestAnimationFrame(renderFb);
      return () => {
        cancelAnimationFrame(fbRaf);
        fallbackCanvasRef.current = null;
      };
    }

    const activeRenderer = renderer;
    activeRenderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.setSize(container.clientWidth || 960, container.clientHeight || 600);
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.15;
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    activeRenderer.shadowMap.enabled = !isSoftwareGl;
    activeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = activeRenderer;

    const canvas = activeRenderer.domElement;
    canvas.className = 'block h-full w-full';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060913');
    scene.fog = new THREE.FogExp2('#060913', 0.085);

    // Entorno HDR fotográfico real en GPU
    let envTex: THREE.Texture | null = null;
    try {
      envTex = bakeCinemaLightformerEnvironment(activeRenderer, '#38bdf8');
      scene.environment = envTex;
    } catch {
      const pmrem = new THREE.PMREMGenerator(activeRenderer);
      const room = new RoomEnvironment();
      envTex = pmrem.fromScene(room, 0.04).texture;
      scene.environment = envTex;
      room.dispose();
      pmrem.dispose();
    }

    const wInit = container.clientWidth || 960;
    const hInit = container.clientHeight || 600;
    const initLens = CAMERA_LENSES[lensRef.current];
    const camera = new THREE.PerspectiveCamera(initLens.fov, wInit / hInit, 0.1, 45);
    camera.position.set(...initLens.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...initLens.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 0.72;
    controls.maxDistance = 4.5;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.64;
    controls.minAzimuthAngle = -Math.PI * 0.48;
    controls.maxAzimuthAngle = Math.PI * 0.48;
    controls.update();

    const onControlStart = () => {
      lensDirtyRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    // Iluminación de estudio 3-point cinematográfica
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.1);
    keyLight.position.set(2.4, 3.4, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      const d = 2.4;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    fillLight.position.set(-2.8, 1.5, 2.1);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xf59e0b, 3.4, 9, 1.8);
    rimLight.position.set(-1.1, 2.25, -1.75);
    scene.add(rimLight);

    const crystalChestLight = new THREE.PointLight(0x38bdf8, 1.2, 2.4, 2);
    crystalChestLight.position.set(0, 1.32, 0.35);
    scene.add(crystalChestLight);

    // Seguimiento estricto de recursos para dispose()
    const disposables: { dispose: () => void }[] = envTex ? [envTex] : [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    const suitMaps = createProceduralPbrTextureSet('woven_suit', 29, 256, 4);
    const obsidianMaps = createProceduralPbrTextureSet('obsidian_slate', 71, 256, 3);
    const metalMaps = createProceduralPbrTextureSet('brushed_titanium', 53, 256, 3);
    disposables.push(suitMaps, obsidianMaps, metalMaps);

    const anatSpec = buildHyperAnatomyLanguageSpec([2, 7, 13, 37], '#38bdf8');

    // Material facial con SSS + vértices articulados en vivo
    const headSkinSys = createAnimatedSssHeadMaterial(anatSpec.sssScatterRgb);
    disposables.push(headSkinSys);

    // Material piel cuerpo/manos sin deformación labial
    const bodySkinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#dfa68a'),
        roughness: 0.42,
        metalness: 0.01,
        roughnessMap: headSkinSys.material.roughnessMap,
        bumpMap: headSkinSys.material.bumpMap,
        bumpScale: 0.004,
        sheen: 0.5,
        sheenColor: new THREE.Color('#fda4af'),
        clearcoat: 0.12,
        ior: 1.4,
      }),
    );

    const velvetCoatMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#131b31'),
        roughness: 0.74,
        metalness: 0.05,
        roughnessMap: suitMaps.roughnessMap,
        bumpMap: suitMaps.bumpMap,
        bumpScale: 0.0065,
        sheen: 0.92,
        sheenRoughness: 0.42,
        sheenColor: new THREE.Color('#38bdf8'),
        envMapIntensity: 1.25,
      }),
    );

    const cloakVelvetMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#3b0e1e'),
        roughness: 0.76,
        metalness: 0.04,
        roughnessMap: suitMaps.roughnessMap,
        bumpMap: suitMaps.bumpMap,
        bumpScale: 0.007,
        sheen: 0.96,
        sheenRoughness: 0.36,
        sheenColor: new THREE.Color('#fbbf24'),
        side: THREE.DoubleSide,
      }),
    );

    const goldTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#d97706'),
        roughness: 0.22,
        metalness: 0.92,
        roughnessMap: metalMaps.roughnessMap,
        anisotropy: 0.8,
        envMapIntensity: 1.5,
      }),
    );

    const shirtMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#e2e8f0'),
        roughness: 0.62,
        sheen: 0.5,
        sheenColor: new THREE.Color('#ffffff'),
      }),
    );

    const hairMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#18110e'),
        roughness: 0.36,
        metalness: 0.08,
        sheen: 0.9,
        sheenRoughness: 0.32,
        sheenColor: new THREE.Color('#94a3b8'),
        anisotropy: 0.88,
        clearcoat: 0.24,
      }),
    );

    const omegaCrystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#38bdf8'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.95,
        roughness: 0.06,
        metalness: 0.1,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.62 : 1,
        ior: 2.15,
        clearcoat: 1,
      }),
    );

    const irisTex = trackTex(createProceduralIrisTexture('#0ea5e9'));
    irisTex.anisotropy = activeRenderer.capabilities.getMaxAnisotropy();
    const eyeballMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: irisTex,
        roughness: 0.14,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        ior: 1.4,
        envMapIntensity: 1.75,
      }),
    );

    const corneaMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffffff'),
        roughness: 0.02,
        metalness: 0,
        transmission: isSoftwareGl ? 0 : 0.9,
        transparent: true,
        opacity: isSoftwareGl ? 0.25 : 1,
        ior: 1.4,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2,
      }),
    );

    const stageMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0b1120'),
        roughness: 0.38,
        metalness: 0.55,
        roughnessMap: obsidianMaps.roughnessMap,
        bumpMap: obsidianMaps.bumpMap,
        bumpScale: 0.008,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25,
      }),
    );

    const makeMesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      return mesh;
    };

    // === 1. ESCENARIO Y ESTAMPA DE FONDO ===
    const stagePedestal = makeMesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.92, 0.14, 64)), stageMat);
    stagePedestal.position.set(0, -0.07, 0);
    scene.add(stagePedestal);

    const stageRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.76, 0.012, 12, 96)),
      goldTrimMat,
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.set(0, 0.005, 0);
    scene.add(stageRing);

    // Sombra de contacto suave bajo los pies
    const shadowTex = trackTex(createContactShadowTexture());
    const contactShadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.25, 1.25)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      ),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.012, 0);
    scene.add(contactShadow);

    // Panel panorámico posterior con el arte de la escena activa suavemente iluminado
    const texLoader = new THREE.TextureLoader();
    const bgTextures: Record<string, THREE.Texture> = {};
    Object.values(STORYBOOK_ASSETS).forEach((entry) => {
      const tex = trackTex(
        texLoader.load(entry.imageUrl, (loaded) => {
          loaded.needsUpdate = true;
        }),
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      bgTextures[entry.imageUrl] = tex;
    });

    const backdropMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: bgTextures[activeAssetUrlRef.current] ?? bgTextures[STORYBOOK_ASSETS.estudio_galdr_tv.imageUrl],
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: bgTextures[activeAssetUrlRef.current] ?? bgTextures[STORYBOOK_ASSETS.estudio_galdr_tv.imageUrl],
        emissiveIntensity: 0.36,
        roughness: 0.65,
        metalness: 0.1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.76,
      }),
    );
    const backdropArc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 3.2, 48, 1, true, Math.PI - 0.85, 1.7)),
      backdropMat,
    );
    backdropArc.position.set(0, 1.55, 0.8);
    scene.add(backdropArc);

    // === 1B. ESPACIOS 3D INTERCAMBIABLES (Estudio TV GALDR / Yggdrasil / Forja de Sindri) ===
    const glassDeskMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#bae6fd'),
        roughness: 0.08,
        metalness: 0.12,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: isSoftwareGl ? 0.52 : 0.92,
        ior: 1.52,
        clearcoat: 1,
      }),
    );
    const ledCyanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#38bdf8'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
    );
    const emberGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f59e0b'),
        emissive: new THREE.Color('#d97706'),
        emissiveIntensity: 1.25,
        roughness: 0.18,
        metalness: 0.65,
      }),
    );

    // Espacio 1: Estudio TV GALDR (escritorio de cristal, luz LED, teleprompter y micrófono)
    const tvDeskGroup = new THREE.Group();
    tvDeskGroup.name = 'EstudioGaldrTvSet';
    const deskPedestal = makeMesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.82, 36)), stageMat);
    deskPedestal.position.set(0, 0.41, 0.48);
    const deskTop = makeMesh(
      trackGeo(new THREE.CylinderGeometry(0.94, 0.88, 0.042, 42, 1, false, -0.95, 1.9)),
      glassDeskMat,
    );
    deskTop.position.set(0, 0.84, 0.34);
    const deskNeonArc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.91, 0.011, 10, 48, 1.9)),
      ledCyanMat,
    );
    deskNeonArc.rotation.x = Math.PI / 2;
    deskNeonArc.rotation.z = Math.PI / 2 - 0.95;
    deskNeonArc.position.set(0, 0.84, 0.34);
    const teleprompter = makeMesh(trackGeo(new THREE.BoxGeometry(0.32, 0.19, 0.014)), glassDeskMat);
    teleprompter.position.set(-0.24, 0.97, 0.56);
    teleprompter.rotation.x = -0.35;
    teleprompter.rotation.y = 0.25;
    const micStem = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.24, 0.86, 0.52),
            new THREE.Vector3(0.2, 1.03, 0.42),
            new THREE.Vector3(0.11, 1.14, 0.33),
          ]),
          14,
          0.006,
          8,
          false,
        ),
      ),
      goldTrimMat,
    );
    const micCap = makeMesh(trackGeo(new THREE.CapsuleGeometry(0.016, 0.032, 6, 12)), hairMat);
    micCap.position.set(0.11, 1.15, 0.32);
    micCap.rotation.z = 0.45;
    tvDeskGroup.add(deskPedestal, deskTop, deskNeonArc, teleprompter, micStem, micCap);
    scene.add(tvDeskGroup);

    // Espacio 2: Yggdrasil Aurora (pilares rúnicos de cuarzo glaciar y anillo astral)
    const yggdrasilGroup = new THREE.Group();
    yggdrasilGroup.name = 'YggdrasilCrystalSet';
    const sidePrisms: THREE.Mesh[] = [];
    for (const [px, pz, h] of [
      [-1.38, -0.72, 2.25],
      [1.38, -0.72, 2.25],
      [-1.12, 0.48, 1.45],
      [1.12, 0.48, 1.45],
    ] as const) {
      const prism = makeMesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.12, h, 6)), omegaCrystalMat);
      prism.position.set(px, h * 0.5, pz);
      yggdrasilGroup.add(prism);
      sidePrisms.push(prism);
    }
    const yggRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.48, 0.012, 10, 72)),
      ledCyanMat,
    );
    yggRing.rotation.x = Math.PI / 2;
    yggRing.position.set(0, 0.02, 0);
    yggdrasilGroup.add(yggRing);
    scene.add(yggdrasilGroup);

    // Espacio 3: Forja de Sindri (monolitos de obsidiana y brasas áureas prismáticas)
    const sindriGroup = new THREE.Group();
    sindriGroup.name = 'ForjaSindriSet';
    const forgeGems: THREE.Mesh[] = [];
    for (const [fx, fz, fh] of [
      [-1.18, 0.25, 0.78],
      [1.18, 0.25, 0.78],
      [-1.48, -0.65, 1.25],
      [1.48, -0.65, 1.25],
    ] as const) {
      const col = makeMesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, fh, 8)), stageMat);
      col.position.set(fx, fh * 0.5, fz);
      const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), emberGoldMat);
      gem.position.set(fx, fh + 0.19, fz);
      sindriGroup.add(col, gem);
      forgeGems.push(gem);
    }
    scene.add(sindriGroup);

    // Cono volumétrico cenital sobre el poeta
    const coneLight = createVolumetricLightCone({
      colorHex: '#fbbf24',
      length: 3.6,
      radius: 1.45,
      opacity: 0.1,
    });
    coneLight.mesh.position.set(0.35, 3.55, 0.3);
    coneLight.mesh.rotation.z = 0.1;
    scene.add(coneLight.mesh);
    disposables.push(coneLight);

    // === 2. PERSONAJE HUMANO HIPERREALISTA ARTICULADO (RIG24 + SSS + LABIOS EN VIVO) ===
    const charRoot = new THREE.Group();
    charRoot.name = 'HyperRealSpanishPoet';
    scene.add(charRoot);

    // Piernas y botas ancladas en y = 0
    const buildLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.132, 0.88, 0);
      const thigh = makeMesh(trackGeo(new THREE.CapsuleGeometry(0.084, 0.28, 8, 18)), velvetCoatMat);
      thigh.position.y = -0.2;
      const shin = makeMesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.29, 8, 18)), velvetCoatMat);
      shin.position.y = -0.59;
      const boot = makeMesh(trackGeo(new THREE.BoxGeometry(0.125, 0.095, 0.24)), hairMat);
      boot.position.set(0, -0.83, 0.045);
      leg.add(thigh, shin, boot);
      return leg;
    };
    charRoot.add(buildLeg(-1), buildLeg(1));

    // Torso, capa poética y medallón Ω_56
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.92, 0);
    charRoot.add(torsoPivot);

    const pelvis = makeMesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.155, 0.14, 28)), velvetCoatMat);
    torsoPivot.add(pelvis);

    const chest = makeMesh(trackGeo(new THREE.CylinderGeometry(0.225, 0.165, 0.48, 32)), velvetCoatMat);
    chest.position.y = 0.29;
    torsoPivot.add(chest);

    const shirtV = makeMesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.055, 0.32, 20)), shirtMat);
    shirtV.position.set(0, 0.38, 0.142);
    torsoPivot.add(shirtV);

    const collar = makeMesh(trackGeo(new THREE.TorusGeometry(0.088, 0.017, 10, 28)), goldTrimMat);
    collar.rotation.x = Math.PI * 0.44;
    collar.position.set(0, 0.535, 0.015);
    torsoPivot.add(collar);

    for (const s of [-1, 1] as const) {
      const lapel = makeMesh(trackGeo(new THREE.BoxGeometry(0.058, 0.31, 0.032)), goldTrimMat);
      lapel.position.set(s * 0.082, 0.38, 0.188);
      lapel.rotation.z = s * -0.18;
      torsoPivot.add(lapel);
    }

    // Medallón prismático Ω_56 en el pecho
    const chestCrystal = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.042, 0)),
      omegaCrystalMat,
    );
    chestCrystal.position.set(0, 0.41, 0.222);
    torsoPivot.add(chestCrystal);

    // Capa de terciopelo en pliegues suaves detrás de los hombros
    const capeGroup = new THREE.Group();
    capeGroup.position.set(0, 0.51, -0.09);
    torsoPivot.add(capeGroup);
    const capeGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 1.15, 24, 8, true, Math.PI * 0.65, Math.PI * 0.7));
    capeGeo.translate(0, -0.57, 0);
    const capeMesh = makeMesh(capeGeo, cloakVelvetMat);
    capeGroup.add(capeMesh);

    // Cabeza SDF 72×64 + mandíbula + ojos + párpados + pelo dinámico
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.56, 0);
    torsoPivot.add(headPivot);

    const neck = makeMesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.08, 0.14, 24)), bodySkinMat);
    neck.position.y = 0.055;
    headPivot.add(neck);

    const sculptedHead = makeMesh(
      trackGeo(createSculptedHumanHeadGeometry()),
      headSkinSys.material,
    );
    sculptedHead.position.y = 0.235;
    headPivot.add(sculptedHead);

    // Orejas anatómicas
    for (const s of [-1, 1] as const) {
      const ear = makeMesh(
        trackGeo(new THREE.TorusGeometry(0.021, 0.0082, 8, 16, Math.PI * 1.32)),
        headSkinSys.material,
      );
      ear.position.set(s * 0.145, 0.228, -0.01);
      ear.rotation.y = s * Math.PI * 0.45;
      ear.rotation.z = s * -0.25;
      headPivot.add(ear);
    }

    // Ojos multicapa con iris radial, córnea húmeda, párpados y cejas expresivas
    const eyeBalls: THREE.Mesh[] = [];
    const upperEyelids: THREE.Mesh[] = [];
    const eyeBrows: THREE.Mesh[] = [];
    const eyeGeom = trackGeo(new THREE.SphereGeometry(0.0215, 24, 24));
    const corneaGeom = trackGeo(new THREE.SphereGeometry(0.023, 20, 20));
    const lidGeom = trackGeo(new THREE.SphereGeometry(0.0242, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54));

    for (const s of [-1, 1] as const) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(s * 0.045, 0.252, 0.132);
      headPivot.add(eyeGroup);

      const eyeBall = new THREE.Mesh(eyeGeom, eyeballMat);
      eyeBall.rotation.x = Math.PI / 2;
      eyeGroup.add(eyeBall);
      eyeBalls.push(eyeBall);

      const cornea = new THREE.Mesh(corneaGeom, corneaMat);
      eyeGroup.add(cornea);

      const lid = new THREE.Mesh(lidGeom, headSkinSys.material);
      lid.rotation.x = -0.58;
      eyeGroup.add(lid);
      upperEyelids.push(lid);

      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.018, 0.285, 0.154),
        new THREE.Vector3(s * 0.046, 0.292, 0.151),
        new THREE.Vector3(s * 0.075, 0.282, 0.137),
      ]);
      const browMesh = makeMesh(trackGeo(new THREE.TubeGeometry(browCurve, 12, 0.0042, 6, false)), hairMat);
      headPivot.add(browMesh);
      eyeBrows.push(browMesh);
    }

    // Cabello esculpido con 32 mechones anisotrópicos
    const hairCap = makeMesh(
      trackGeo(new THREE.SphereGeometry(0.156, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat,
    );
    hairCap.scale.set(0.92, 1.12, 1.06);
    hairCap.position.set(0, 0.256, -0.016);
    hairCap.rotation.x = -0.25;
    headPivot.add(hairCap);

    const hairCrown = new THREE.Group();
    headPivot.add(hairCrown);
    for (let i = 0; i < 32; i++) {
      const t = (i / 31) * 2 - 1;
      const xStart = t * 0.125;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xStart * 0.55, 0.405, 0.052),
        new THREE.Vector3(xStart * 0.94 + 0.01, 0.36 - Math.abs(t) * 0.04, 0.115 - Math.abs(t) * 0.04),
        new THREE.Vector3(xStart * 1.14, 0.26 - Math.abs(t) * 0.09, -0.07 - Math.abs(t) * 0.05),
      ]);
      const strand = makeMesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.0108, 6, false)), hairMat);
      hairCrown.add(strand);
    }

    // Brazos articulados y manos anatómicas de 5 dedos
    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.265, 0.47, 0);
      const shoulderCap = makeMesh(trackGeo(new THREE.SphereGeometry(0.074, 18, 18)), velvetCoatMat);
      const upperArm = makeMesh(trackGeo(new THREE.CapsuleGeometry(0.054, 0.22, 8, 16)), velvetCoatMat);
      upperArm.position.y = -0.15;
      shoulder.add(shoulderCap, upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.3, 0);
      shoulder.add(elbow);

      const forearm = makeMesh(trackGeo(new THREE.CapsuleGeometry(0.046, 0.2, 8, 16)), velvetCoatMat);
      forearm.position.y = -0.14;
      const cuff = makeMesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.03, 16)), goldTrimMat);
      cuff.position.y = -0.24;
      elbow.add(forearm, cuff);

      const handGroup = buildArticulatedFiveFingerHand({
        side,
        skinMat: bodySkinMat,
        trackGeom: trackGeo,
      });
      handGroup.position.y = -0.28;
      elbow.add(handGroup);

      return { shoulder, elbow, handGroup };
    };
    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

    // === 3. PARTÍCULAS LUMINOSAS DETERMINISTAS DE FIBONACCI ===
    const pCount = 480;
    const pPos = new Float32Array(pCount * 3);
    const pPhase = new Float32Array(pCount);
    const rng = new XorShift32(liveRef.current.recipe.mentalism.seed);
    for (let i = 0; i < pCount; i++) {
      const r = 0.65 + rng.nextFloat01() * 2.2;
      const a = rng.nextFloat01() * Math.PI * 2;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = 0.2 + rng.nextFloat01() * 2.5;
      pPos[i * 3 + 2] = Math.sin(a) * r - 0.3;
      pPhase[i] = rng.nextFloat01() * Math.PI * 2;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = trackMat(
      new THREE.PointsMaterial({
        color: '#fbbf24',
        size: 0.022,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const motes = new THREE.Points(pGeo, pMat);
    scene.add(motes);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth || 960);
      const h = Math.max(300, container.clientHeight || 600);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // === 4. BUCLE DE ANIMACIÓN CINEMATOGRÁFICA ===
    let rafId = 0;
    let lastNow = performance.now();
    const startClock = lastNow;
    let smoothJaw = 0;
    let smoothRound = 0;
    let smoothSpread = 0;
    let smoothBrow = 0;

    let currentBgUrl = '';

    const scheduleNext = (cb: (t: number) => void) => {
      if (isSoftwareGl) {
        try {
          const gl = activeRenderer.getContext() as WebGL2RenderingContext;
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (st === gl.UNSIGNALED) {
              rafId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              rafId = window.setTimeout(() => cb(performance.now()), 70);
            }
          };
          rafId = window.setTimeout(poll, 5);
          return;
        } catch {
          // Fallback a rAF normal
        }
      }
      rafId = requestAnimationFrame(cb);
    };

    const animateLoop = (nowMs: number) => {
      const dt = Math.min(0.06, Math.max(0.001, (nowMs - lastNow) / 1000));
      lastNow = nowMs;
      const elapsed = prefersReducedMotion ? 0 : (nowMs - startClock) * 0.001;

      const { currentTime: curT, tension: curTen, isPlaying: playing, psi, viseme: v } =
        liveRef.current;

      // Sincronizar fondo escénico
      const nextUrl = activeAssetUrlRef.current;
      if (nextUrl !== currentBgUrl && bgTextures[nextUrl]) {
        currentBgUrl = nextUrl;
        backdropMat.map = bgTextures[nextUrl];
        backdropMat.emissiveMap = bgTextures[nextUrl];
        backdropMat.needsUpdate = true;
      }

      // Colores unificados desde el canal 1 Cauchy λ_k
      _colorA.set(psi.imagenCauchy.hex);
      _colorB.set(psi.imagenCauchy.rimHex);
      rimLight.color.copy(_colorB);
      crystalChestLight.color.copy(_colorA);
      omegaCrystalMat.color.copy(_colorA);
      omegaCrystalMat.emissive.copy(_colorA);
      pMat.color.copy(_colorB);

      // Suavizado exponencial de labios, cejas y mandíbula
      smoothJaw = THREE.MathUtils.damp(smoothJaw, v.jawOpen, 22, dt);
      smoothRound = THREE.MathUtils.damp(smoothRound, v.lipRound, 20, dt);
      smoothSpread = THREE.MathUtils.damp(smoothSpread, v.lipSpread, 20, dt);
      smoothBrow = THREE.MathUtils.damp(smoothBrow, v.browLift, 14, dt);

      headSkinSys.uniforms.uJawOpen.value = smoothJaw;
      headSkinSys.uniforms.uLipRound.value = smoothRound;
      headSkinSys.uniforms.uLipSpread.value = smoothSpread;
      headSkinSys.uniforms.uBrowLift.value = smoothBrow;

      // Respiración torácica y cadencia poética
      const breathRate = playing ? 1.85 : 1.35;
      const breath = Math.sin(elapsed * breathRate);
      torsoPivot.position.y = 0.92 + breath * 0.009;
      torsoPivot.rotation.y = THREE.MathUtils.damp(
        torsoPivot.rotation.y,
        Math.sin(elapsed * 0.45) * 0.06 + (playing ? Math.sin(curT * 0.35) * 0.05 : 0),
        5,
        dt,
      );

      // Cabeza expresiva siguiendo el ritmo del poema en español
      headPivot.rotation.x = THREE.MathUtils.damp(
        headPivot.rotation.x,
        v.headTiltX + breath * 0.018,
        7,
        dt,
      );
      headPivot.rotation.y = THREE.MathUtils.damp(
        headPivot.rotation.y,
        v.headTurnY,
        6,
        dt,
      );
      headPivot.rotation.z = THREE.MathUtils.damp(
        headPivot.rotation.z,
        Math.sin(elapsed * 0.62) * 0.035,
        6,
        dt,
      );

      for (const brow of eyeBrows) {
        brow.position.y = smoothBrow * 0.0045;
      }

      // Parpadeo biológico natural
      const blinkCycle = elapsed % anatSpec.blinkIntervalSec;
      const blinkClosed = blinkCycle < 0.16 ? Math.sin((blinkCycle / 0.16) * Math.PI) : 0;
      for (const lid of upperEyelids) {
        lid.rotation.x = -0.58 + blinkClosed * 0.92;
      }

      // Sacadas oculares sutiles hacia la cámara
      const eyeYaw = Math.sin(elapsed * 1.45) * 0.065;
      const eyePitch = Math.PI / 2 + Math.cos(elapsed * 1.1) * 0.035;
      for (const eb of eyeBalls) {
        eb.rotation.z = eyeYaw;
        eb.rotation.x = eyePitch;
      }

      // Pelo y capa viscoelástica con respiración orgánica
      hairCrown.rotation.z = Math.sin(elapsed * 1.1) * 0.012;
      capeGroup.rotation.x = 0.06 + Math.sin(elapsed * 1.4) * 0.035 + curTen * 0.06;

      // Medallón Ω_56 rotando según polaridad hermética (±33)
      const parity = psi.verdadMerkle.mirrorParity === -33 ? -1 : 1;
      chestCrystal.rotation.y += dt * parity * (0.9 + curTen * 1.5);
      chestCrystal.scale.setScalar(1 + smoothJaw * 0.25);

      // Coreografía expresiva de brazos y manos de 5 dedos según el estado del poema
      let lShZ = 0.16;
      let lShX = -0.25;
      let lElbX = -0.65;
      let rShZ = -0.16;
      let rShX = -0.28;
      let rElbX = -0.7;

      const wave = Math.sin(elapsed * 1.55) * (playing ? 0.12 : 0.04);
      const waveB = Math.cos(elapsed * 1.25) * (playing ? 0.1 : 0.035);

      if (v.gestureMood === 'open_palm') {
        lShZ = 0.24 + wave * 0.4;
        lShX = -0.45 + wave;
        lElbX = -0.82 + waveB * 0.6;
        rShZ = -0.26 - wave * 0.4;
        rShX = -0.48 - waveB;
        rElbX = -0.86 + wave * 0.6;
      } else if (v.gestureMood === 'heart_inward') {
        rShZ = 0.18;
        rShX = -0.78 + wave * 0.25;
        rElbX = -1.38;
        lShZ = 0.14;
        lShX = -0.22 + waveB * 0.4;
        lElbX = -0.52;
      } else if (v.gestureMood === 'reach_light') {
        rShZ = -0.35;
        rShX = -1.05 + wave * 0.35;
        rElbX = -0.48 + waveB * 0.3;
        lShZ = 0.2;
        lShX = -0.38;
        lElbX = -0.78;
      } else {
        // contemplative
        lShZ = 0.14;
        lShX = -0.36 + wave * 0.35;
        lElbX = -0.92;
        rShZ = -0.14;
        rShX = -0.38 - waveB * 0.35;
        rElbX = -0.95;
      }

      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lShZ, 4.5, dt);
      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lShX, 4.5, dt);
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, lElbX, 4.5, dt);
      leftArm.handGroup.rotation.z = THREE.MathUtils.damp(
        leftArm.handGroup.rotation.z,
        Math.sin(elapsed * 2.1) * 0.14,
        5,
        dt,
      );

      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rShZ, 4.5, dt);
      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rShX, 4.5, dt);
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, rElbX, 4.5, dt);
      rightArm.handGroup.rotation.z = THREE.MathUtils.damp(
        rightArm.handGroup.rotation.z,
        -Math.cos(elapsed * 1.9) * 0.16,
        5,
        dt,
      );

      // Alternar visibilidad sin costo GC entre los 3 espacios cinematográficos
      const sp = activeSpaceRef.current;
      tvDeskGroup.visible = sp === 'estudio_galdr_tv';
      yggdrasilGroup.visible = sp === 'yggdrasil_aurora';
      sindriGroup.visible = sp === 'forja_sindri';

      // Prismas, fragua y partículas flotantes
      sidePrisms.forEach((pr, idx) => {
        pr.rotation.y += dt * parity * (0.35 + idx * 0.12);
      });
      forgeGems.forEach((fg, idx) => {
        fg.rotation.y += dt * (0.65 + idx * 0.15);
        fg.position.y += Math.sin(elapsed * 2 + idx) * 0.0005;
      });
      motes.rotation.y += dt * 0.045 * parity;

      // Transición suave de lente cuando el usuario cambia preset de cámara
      if (lensDirtyRef.current) {
        const targetLens = CAMERA_LENSES[lensRef.current];
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetLens.pos[0], 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetLens.pos[1], 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetLens.pos[2], 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLens.target[0], 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLens.target[1], 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLens.target[2], 6, dt);
        if (Math.abs(camera.fov - targetLens.fov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetLens.fov, 6, dt);
          camera.updateProjectionMatrix();
        }
        const dist = Math.hypot(
          camera.position.x - targetLens.pos[0],
          camera.position.y - targetLens.pos[1],
          camera.position.z - targetLens.pos[2],
        );
        if (dist < 0.01) lensDirtyRef.current = false;
      }

      controls.update();
      activeRenderer.render(scene, camera);
      scheduleNext(animateLoop);
    };

    scheduleNext(animateLoop);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      disposables.forEach((d) => d.dispose());
      activeRenderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  const captureSnapshot = () => {
    const source = rendererRef.current?.domElement ?? fallbackCanvasRef.current;
    if (!source || !onSnapshot) return;
    try {
      onSnapshot(source.toDataURL('image/png'));
    } catch {
      // Silencio seguro
    }
  };

  const activeCaptionPrimary = liveAgentCaption
    ? languageMode === 'es'
      ? liveAgentCaption.spanishText
      : liveAgentCaption.englishText
    : languageMode === 'es'
      ? activeStanza.spokenText
      : activeStanza.spokenTextEn;

  const activeCaptionSub = liveAgentCaption
    ? languageMode === 'bilingual'
      ? liveAgentCaption.spanishText
      : languageMode === 'en'
        ? ''
        : liveAgentCaption.englishText
    : languageMode === 'bilingual'
      ? activeStanza.spokenText
      : '';

  const words = activeCaptionPrimary.split(/\s+/).filter(Boolean);
  const highlightSpeech = Boolean(liveAgentCaption ? liveAgentCaption.isSpeaking : isPlaying);

  return (
    <div className="cristal-panel relative overflow-hidden rounded-xl">
      <div
        ref={mountRef}
        className="h-[440px] w-full cursor-grab bg-[#060913] active:cursor-grabbing sm:h-[540px]"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-sm text-slate-300">
          Restaurando escena 3D del personaje...
        </div>
      )}

      {/* Selector de Espacio 3D y Cámara local PiP en esquina superior izquierda (sin backdrop-blur sobre WebGL) */}
      <div className="pointer-events-auto absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
        {BROADCAST_SPACE_OPTIONS.map((sp) => (
          <button
            key={sp.id}
            type="button"
            onClick={() => selectSpace(sp.id)}
            className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeSpace === sp.id
                ? 'border-sky-400 bg-sky-400 font-semibold text-slate-950'
                : 'border-slate-700/90 bg-[#060913]/90 text-slate-200 hover:border-slate-500'
            }`}
          >
            {sp.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => void toggleWebcam()}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            webcamActive
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-700/90 bg-[#060913]/90 text-slate-200 hover:border-sky-400'
          }`}
          title="Activar cámara local PiP para videollamada"
        >
          {webcamActive ? (
            <Video className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <VideoOff className="h-3.5 w-3.5 text-slate-400" />
          )}
          Cámara local
        </button>
      </div>

      {/* Selector de lente en esquina superior derecha */}
      <div className="pointer-events-auto absolute top-3 right-3 flex flex-wrap items-center gap-1.5">
        {(Object.keys(CAMERA_LENSES) as PoetCameraLens[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => selectLens(id)}
            className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              lens === id
                ? 'border-amber-400 bg-amber-400 font-semibold text-slate-950'
                : 'border-slate-700/90 bg-[#060913]/90 text-slate-200 hover:border-slate-500'
            }`}
          >
            {CAMERA_LENSES[id].label}
          </button>
        ))}

        {onSnapshot && (
          <button
            type="button"
            onClick={captureSnapshot}
            title="Capturar fotograma PNG"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/90 bg-[#060913]/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400"
          >
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            Fotograma
          </button>
        )}

        <button
          type="button"
          onClick={() => selectLens('studio_50')}
          title="Centrar retrato"
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700/90 bg-[#060913]/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
          Centrar
        </button>
      </div>

      {/* PiP opcional de cámara local en esquina superior izquierda debajo de controles */}
      {webcamActive && (
        <div className="pointer-events-none absolute top-14 left-3 overflow-hidden rounded-lg border border-emerald-400/70 bg-black shadow-lg">
          <video
            ref={webcamVideoRef}
            autoPlay
            playsInline
            muted
            className="h-24 w-36 object-cover"
          />
          <div className="bg-[#060913]/90 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
            Tu cámara · Videollamada
          </div>
        </div>
      )}

      {webcamError && (
        <div className="pointer-events-none absolute top-14 left-3 rounded-lg border border-rose-500/50 bg-[#060913]/95 px-2.5 py-1.5 text-[11px] text-rose-200">
          {webcamError}
        </div>
      )}

      {/* Subtítulo vivo bilingüe (Inglés nativo + Español) con telemetría HELIX Pauli-SoA / Weber-Fechner */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04060d] via-[#04060d]/88 to-transparent px-5 pt-12 pb-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="font-mono text-amber-300">
            {liveAgentCaption
              ? `EN VIVO · ${liveAgentCaption.hostName} · ${resolvedPsi.dominantToken.glyph} (p=${resolvedPsi.dominantToken.prime})`
              : `Acto ${activeStanza.act} · Estrofa ${activeStanza.index + 1} · ${resolvedPsi.dominantToken.glyph} (p=${resolvedPsi.dominantToken.prime})`}
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            Ω₅₆={resolvedPsi.fusion56.omega56Q16} · Pauli 28B · ΔI/I≥0.045 ·{' '}
            {resolvedPsi.musica432.fundamentalHz.toFixed(1)} Hz · [{viseme.activeChar}]
          </span>
        </div>

        <p className="font-editorial text-base leading-relaxed text-slate-100 sm:text-lg">
          {words.map((word, wIdx) => {
            const isCurrent = highlightSpeech && wIdx === viseme.activeWordIndex;
            return (
              <span
                key={`${wIdx}-${word}`}
                className={
                  isCurrent
                    ? 'text-amber-300 underline decoration-amber-400/70 underline-offset-4'
                    : undefined
                }
              >
                {word}{' '}
              </span>
            );
          })}
        </p>

        {activeCaptionSub && (
          <p className="mt-1 text-xs leading-snug text-sky-200/90 sm:text-sm">
            {activeCaptionSub}
          </p>
        )}
      </div>
    </div>
  );
};
