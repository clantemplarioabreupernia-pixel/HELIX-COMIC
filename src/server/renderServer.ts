// src/server/renderServer.ts
// Router Express para empaquetado determinista .cristal, verificación SMT-LIBv2 y pruebas H1/H2.

import crypto from 'node:crypto';
import express from 'express';
import { packCristalBundle } from '../sintergia.packer';
import { evaluateHermeticLaws } from '../engine/hermeticLaws';
import { parseQOmegaScript } from '../engine/qomegaParser';
import { solveSmtLib2Native } from '../utils/helixNativeSmt';
import { CristalArchiveEntryInfo, CristalManifest } from '../engine/types';

export interface RenderSession {
  id: string;
  filename: string;
  createdAt: string;
  sha256: string;
  merkleRoot: string;
  manifest: CristalManifest;
  entries: CristalArchiveEntryInfo[];
  bytes: Buffer;
}

export const sessions = new Map<string, RenderSession>();

const MAX_SESSIONS = 16;

function pruneOldSessions() {
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

export const renderRouter = express.Router();

renderRouter.post('/render', (req, res) => {
  const qomegaScript = typeof req.body?.qomegaScript === 'string' ? req.body.qomegaScript : '';
  const slug = typeof req.body?.slug === 'string' ? req.body.slug : 'galdr-yggdrasil-01';
  const rawFps = Number(req.body?.fps);
  const overrideFps = rawFps === 24 || rawFps === 30 || rawFps === 60 ? rawFps : undefined;
  const rawFrames = Number(req.body?.framesTotales);
  const overrideFramesTotales =
    Number.isFinite(rawFrames) && rawFrames >= 1 && rawFrames <= 20000
      ? Math.round(rawFrames)
      : undefined;

  if (!qomegaScript.trim() || qomegaScript.length > 65536) {
    res.status(400).json({ ok: false, error: 'Guion .qomega vacío o excede 64 KB.' });
    return;
  }

  try {
    const firstPack = packCristalBundle({
      qomegaScript,
      slug,
      overrideFps,
      overrideFramesTotales,
    });

    // Verificación H1/H2: empaquetado doble + verificación SHA-256 con node:crypto
    const secondPack = packCristalBundle({
      qomegaScript,
      slug,
      overrideFps,
      overrideFramesTotales,
    });

    const nodeSha1 = crypto.createHash('sha256').update(firstPack.bytes).digest('hex');
    const nodeSha2 = crypto.createHash('sha256').update(secondPack.bytes).digest('hex');
    const deterministic =
      nodeSha1 === firstPack.sha256 &&
      nodeSha1 === nodeSha2 &&
      Buffer.compare(Buffer.from(firstPack.bytes), Buffer.from(secondPack.bytes)) === 0;

    pruneOldSessions();
    const id = `cristal_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const buffer = Buffer.from(firstPack.bytes);

    sessions.set(id, {
      id,
      filename: firstPack.filename,
      createdAt: new Date().toISOString(),
      sha256: nodeSha1,
      merkleRoot: firstPack.merkleRoot,
      manifest: firstPack.manifest,
      entries: firstPack.entries,
      bytes: buffer,
    });

    res.json({
      ok: true,
      sessionId: id,
      filename: firstPack.filename,
      byteLength: buffer.length,
      sha256: nodeSha1,
      determinism: {
        verified: deterministic,
        run1Sha256: nodeSha1,
        run2Sha256: nodeSha2,
        status: deterministic ? 'DETERMINISTA' : 'DIVERGENTE',
      },
      merkleRoot: firstPack.merkleRoot,
      manifest: firstPack.manifest,
      entries: firstPack.entries,
      smtSalida: firstPack.smtSalida,
      smt2: firstPack.smt2,
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Error al empaquetar .cristal.',
    });
  }
});

renderRouter.get('/render/:id/status', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ ok: false, error: 'Sesión de render no encontrada.' });
    return;
  }
  res.json({
    ok: true,
    sessionId: session.id,
    filename: session.filename,
    sha256: session.sha256,
    merkleRoot: session.merkleRoot,
    byteLength: session.bytes.length,
    manifest: session.manifest,
    entries: session.entries,
  });
});

renderRouter.get('/render/:id/download', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ ok: false, error: 'Archivo .cristal expirado o inexistente.' });
    return;
  }
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${session.filename}"`);
  res.setHeader('X-Cristal-Sha256', session.sha256);
  res.setHeader('X-Cristal-MerkleRoot', session.merkleRoot);
  res.send(session.bytes);
});

renderRouter.post('/smt/verify', (req, res) => {
  const qomegaScript = typeof req.body?.qomegaScript === 'string' ? req.body.qomegaScript : '';
  const smt2 = typeof req.body?.smt2 === 'string' ? req.body.smt2 : '';

  if (smt2.trim()) {
    const result = solveSmtLib2Native(smt2);
    res.json({ ok: result.status === 'SAT', result });
    return;
  }

  if (!qomegaScript.trim()) {
    res.status(400).json({ ok: false, error: 'Se requiere qomegaScript o smt2.' });
    return;
  }

  const parsed = parseQOmegaScript(qomegaScript);
  const summary = evaluateHermeticLaws(parsed, 0);
  res.json({
    ok: summary.allPassed,
    salida: summary.salida,
    laws: summary.laws,
    smt2: summary.smt2,
    result: summary.smtResult,
  });
});
