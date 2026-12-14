import { computeMerkleRootHex, sha256Hex } from './engine/deterministicHash';
import { evaluateHermeticLaws } from './engine/hermeticLaws';
import {
  computeSequential33FusionChain,
  evaluatePsiHelixCore,
  synthesizePsiHelixAudioWav,
} from './engine/psiHelixMaster';
import { parseQOmegaScript } from './engine/qomegaParser';
import {
  CristalArchiveEntryInfo,
  CristalLedger,
  CristalLedgerFrame,
  CristalManifest,
  CristalPackResult,
  ParsedQOmegaRecipe,
} from './engine/types';
import { buildZipArchive, ZipInputFile } from './utils/zipBuilder';

export const CRISTAL_DETERMINISTIC_TIMESTAMP = '2024-01-01T00:00:00.000Z';
const CRISTAL_FIXED_DATE = new Date(CRISTAL_DETERMINISTIC_TIMESTAMP);

export interface PackCristalOptions {
  qomegaScript: string;
  slug?: string;
  overrideFps?: 24 | 30 | 60;
  overrideFramesTotales?: number;
  customVideoBytes?: Uint8Array;
}

function u32be(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n >>> 0, false);
  return b;
}

function asciiBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function makeBox(type: string, payload: Uint8Array): Uint8Array {
  return concatBytes([u32be(8 + payload.length), asciiBytes(type), payload]);
}

/**
 * Genera un contenedor ISO-BMFF MP4 determinista (ftyp + moov + mdat) a partir del ledger de frames
 * cuando no se inyecta un stream muxado externo. Garantiza reproducibilidad byte-a-byte.
 */
export function buildDeterministicVideoMp4(
  recipe: ParsedQOmegaRecipe,
  ledgerFrames: CristalLedgerFrame[],
  merkleRoot: string,
  sequentialR33Q16?: number,
): Uint8Array {
  const ftyp = makeBox(
    'ftyp',
    concatBytes([asciiBytes('isom'), u32be(0x00000200), asciiBytes('isomiso2mp41')]),
  );

  // Metadatos estructurales deterministas dentro de mvhd/trak mínimos + mdat con firmas de cuadro Ψ_HELIX
  const mvhdPayload = new Uint8Array(100);
  const mv = new DataView(mvhdPayload.buffer);
  mv.setUint32(12, recipe.fps, false); // timescale
  mv.setUint32(16, recipe.framesTotales, false); // duration in timescale units
  mv.setUint32(20, 0x00010000, false); // rate 1.0
  mv.setUint16(24, 0x0100, false); // volume 1.0
  mv.setUint32(96, 2, false); // next_track_ID

  const mvhd = makeBox('mvhd', mvhdPayload);
  const metaJson = JSON.stringify({
    engine: 'Sintergia-Cristal-VideoStream',
    equation: 'Psi_HELIX(P33, Q16.16)',
    sequentialR33Q16: sequentialR33Q16 ?? 44350,
    width: recipe.width,
    height: recipe.height,
    fps: recipe.fps,
    framesTotales: recipe.framesTotales,
    selloResonancia: recipe.selloResonancia,
    merkleRoot,
  });
  const udta = makeBox('udta', makeBox('meta', new TextEncoder().encode(metaJson)));
  const moov = makeBox('moov', concatBytes([mvhd, udta]));

  // Cada frame aporta un bloque determinista derivado de su SHA-256 + tensor entero Q16.16 Ψ_HELIX
  const mdatChunks: Uint8Array[] = [];
  const encoder = new TextEncoder();
  for (const f of ledgerFrames) {
    const chunk = encoder.encode(
      `FRM:${String(f.index).padStart(5, '0')}|${f.cueId}|P${f.primeP33 ?? 2}|Q${f.psiMasterQ16 ?? 0}|${f.sha256}\n`,
    );
    mdatChunks.push(chunk);
  }
  const mdat = makeBox('mdat', concatBytes(mdatChunks));

  return concatBytes([ftyp, moov, mdat]);
}

/**
 * Empaqueta un guion `.qomega` en un archivo `.cristal` (PKZIP determinista) con:
 * manifest.json, guion.qomega, verificacion.smt2, verificacion.salida, ledger.json, video.mp4, audio.wav.
 */
export function packCristalBundle(options: PackCristalOptions): CristalPackResult {
  const parsedBase = parseQOmegaScript(options.qomegaScript);
  const parsed: ParsedQOmegaRecipe = {
    ...parsedBase,
    fps: options.overrideFps ?? parsedBase.fps,
    framesTotales: options.overrideFramesTotales ?? parsedBase.framesTotales,
  };

  const guionText = options.qomegaScript.trimEnd() + '\n';
  const guionFingerprint = `sha256:${sha256Hex(guionText)}`;
  const chain = computeSequential33FusionChain();
  const lastStep = chain[chain.length - 1];
  const seed =
    parseInt(parsed.selloResonancia.replace(/[^0-9]/g, '').slice(0, 8) || '56073372', 10) ||
    56073372;

  // 1. Generar los N hashes deterministas de frames acoplados a Ψ_HELIX(t) y la raíz Merkle
  const totalFrames = Math.max(1, parsed.framesTotales);
  const frames: CristalLedgerFrame[] = [];
  let firstPrimeP33 = 2;
  let firstWavelengthNm = 439.42;
  let firstFreq432Hz = 432;
  let prevWeberMetric: number | undefined;

  for (let i = 0; i < totalFrames; i++) {
    const tSec = (i / totalFrames) * parsed.duracionSeg;
    const cue =
      parsed.cues.find((c) => tSec >= c.startSec && tSec <= c.endSec) ??
      parsed.cues[parsed.cues.length - 1];
    const timestampMs = Math.round((i / Math.max(1, parsed.fps)) * 1000);
    const polarityBalance = cue?.polarityBalance ?? 1;
    const tension = Math.min(1, 0.25 + Math.abs(polarityBalance) * 0.7);
    const psiFrame = evaluatePsiHelixCore({
      seed,
      tension,
      dissipationK: 0.02,
      tSec,
      polarityBalance,
      activeLabel: cue?.text ?? parsed.title,
      activeAct: (i % 3) + 1,
      prevWeberMetric,
    });
    prevWeberMetric = 0.5 + tension + Math.abs(psiFrame.psiNormalized) * 0.35;

    if (i === 0) {
      firstPrimeP33 = psiFrame.dominantToken.prime;
      firstWavelengthNm = psiFrame.imagenCauchy.wavelengthNm;
      firstFreq432Hz = psiFrame.musica432.fundamentalHz;
    }

    const framePayload = [
      'CRISTAL-FRAME-V1',
      parsed.selloResonancia,
      guionFingerprint,
      String(i),
      String(parsed.width),
      String(parsed.height),
      String(parsed.fps),
      cue?.id ?? 'CUE_0',
      cue?.sceneKey ?? 'caperucita_bosque',
      String(psiFrame.psiMasterQ16),
      String(psiFrame.dominantToken.prime),
      String(psiFrame.verdadMerkle.mirrorParity),
      psiFrame.verdadMerkle.frameDigestHex,
    ].join('|');

    frames.push({
      index: i,
      timestampMs,
      cueId: cue?.id ?? 'CUE_0',
      sha256: sha256Hex(framePayload),
      psiMasterQ16: psiFrame.psiMasterQ16,
      primeP33: psiFrame.dominantToken.prime,
      mirrorParity: psiFrame.verdadMerkle.mirrorParity,
    });
  }

  const merkleRoot = computeMerkleRootHex(frames.map((f) => f.sha256));

  // 2. Evaluar las 8 Leyes Herméticas y correr verificacion.smt2
  const hermetic = evaluateHermeticLaws(parsed, 0);
  const smt2Text = hermetic.smt2 + '\n';
  const smtSalidaText = `${hermetic.salida}\n`;

  // 3. Construir ledger.json (conservando totalFrames + merkleRoot + sequentialR33Q16 + frames)
  const ledgerObj: CristalLedger = {
    totalFrames: frames.length,
    merkleRoot,
    selloResonancia: parsed.selloResonancia,
    sequentialR33Q16: lastStep.cumulativeQ16,
    frames,
  };
  const ledgerText = JSON.stringify(ledgerObj, null, 2) + '\n';

  // 4. Construir video.mp4 y audio.wav PCM 16-bit estéreo 100% deterministas desde Ψ_HELIX(t)
  const videoBytes =
    options.customVideoBytes ??
    buildDeterministicVideoMp4(parsed, frames, merkleRoot, lastStep.cumulativeQ16);
  const audioBytes = synthesizePsiHelixAudioWav(parsed, 6, 22050);

  // 5. Construir manifest.json
  const manifest: CristalManifest = {
    version: 'cristal-v1',
    generador: 'Sintergia',
    timestamp: CRISTAL_DETERMINISTIC_TIMESTAMP,
    fps: parsed.fps,
    width: parsed.width,
    height: parsed.height,
    duracionSeg: parsed.duracionSeg,
    framesTotales: frames.length,
    selloResonancia: parsed.selloResonancia,
    verificacion: {
      smt2: 'verificacion.smt2',
      salida: hermetic.salida,
    },
    guion: {
      archivo: 'guion.qomega',
      fingerprint: guionFingerprint,
    },
    video: {
      archivo: 'video.mp4',
      mime: 'video/mp4',
    },
    audio: {
      archivo: 'audio.wav',
      mime: 'audio/wav',
    },
    ledger: 'ledger.json',
    merkleRoot,
    psiUnified: {
      equation: 'Psi_HELIX(P33, Q16.16)',
      sequentialR33Q16: lastStep.cumulativeQ16,
      sequentialR33Decimal: lastStep.cumulativeDecimal,
      dominantPrimeStart: firstPrimeP33,
      wavelengthNmStart: firstWavelengthNm,
      freq432HzStart: firstFreq432Hz,
      sampleRateHz: 22050,
      channels: 2,
    },
    fichas: [],
  };
  const manifestText = JSON.stringify(manifest, null, 2) + '\n';

  const encoder = new TextEncoder();
  const zipInputs: ZipInputFile[] = [
    { path: 'manifest.json', content: encoder.encode(manifestText) },
    { path: 'guion.qomega', content: encoder.encode(guionText) },
    { path: 'verificacion.smt2', content: encoder.encode(smt2Text) },
    { path: 'verificacion.salida', content: encoder.encode(smtSalidaText) },
    { path: 'ledger.json', content: encoder.encode(ledgerText) },
    { path: 'video.mp4', content: videoBytes },
    { path: 'audio.wav', content: audioBytes },
  ];

  const archiveBytes = buildZipArchive(zipInputs, CRISTAL_FIXED_DATE);
  const archiveSha256 = sha256Hex(archiveBytes);

  const entries: CristalArchiveEntryInfo[] = zipInputs.map((f) => ({
    name: f.path,
    size: typeof f.content === 'string' ? encoder.encode(f.content).length : f.content.length,
    date: '2024-01-01 00:00',
  }));

  const safeSlug = (options.slug || 'caperucita-cap1').replace(/[^a-zA-Z0-9._-]/g, '-');

  return {
    filename: `${safeSlug}.cristal`,
    bytes: archiveBytes,
    sha256: archiveSha256,
    merkleRoot,
    manifest,
    ledger: ledgerObj,
    smt2: smt2Text,
    smtSalida: hermetic.salida,
    entries,
  };
}
