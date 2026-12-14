// server.ts
// Servidor Express con Vite middleware en dev y endpoints /api/render y /api/health.
//
// Autor: Javier Alberto Abreu Molina
// Licencia: Apache-2.0

import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { renderRouter, sessions } from './src/server/renderServer';
import { muxVideoStreamToMp4 } from './server/helixMp4Muxer';

async function startServer() {
  const app = express();
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ extended: true, limit: '100mb' }));

  // Endpoint de salud
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'cristal-comics-sintergia',
      sessions: sessions.size,
      ts: Date.now(),
    });
  });

  // Montar router de render (.cristal, determinismo H1/H2 y verificación SMT)
  app.use('/api', renderRouter);

  // Mantener muxer MP4 disponible para flujos de vídeo reales
  app.post('/api/mp4-mux', express.json({ limit: '8mb' }), async (req, res) => {
    const videoBase64 = typeof req.body?.videoBase64 === 'string' ? req.body.videoBase64 : '';
    const audioWavBase64 =
      typeof req.body?.audioWavBase64 === 'string' ? req.body.audioWavBase64 : undefined;
    const jobId = typeof req.body?.jobId === 'string' ? req.body.jobId : 'cristal_capture';
    const fps = Number(req.body?.fps ?? 30);
    const videoFormat = req.body?.videoFormat === 'webm' ? 'webm' : 'h264';
    if (!videoBase64.trim()) {
      res.status(400).json({ ok: false, error: 'Se requiere videoBase64 para muxing MP4.' });
      return;
    }
    try {
      const muxed = await muxVideoStreamToMp4({
        jobId,
        fps,
        videoBase64,
        audioWavBase64,
        videoFormat,
      });
      res.json(muxed);
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Fallo en muxing MP4.',
      });
    }
  });

  const rootDir = process.cwd();

  // Servir archivos estáticos de /public
  app.use(express.static(path.resolve(rootDir, 'public')));

  // En modo desarrollo, montar Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(rootDir, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(rootDir, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[server] Servidor Cristal Cómics activo en http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[server] Error fatal iniciando servidor:', err);
  process.exit(1);
});
