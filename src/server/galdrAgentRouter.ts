// src/server/galdrAgentRouter.ts
// Router Express para el Agente IA Hiperrealista en Videollamada de GALDR TV
// Soporta Gemini servidor (gemini-4-hydrogen) y Ollama local soberano (127.0.0.1:11434),
// con validación formal estricta en Lenguaje HELIX sobre P_33 y SMT.

import { GoogleGenAI, Type } from '@google/genai';
import express from 'express';
import { GALDR_TV_24_7_SCHEDULE } from '../engine/helixGaldrExporter';
import { PRIMES_P33 } from '../utils/helixKernelV2';
import { compileHelixScript, verifyHelixProgram } from '../utils/helixVm';
import { PRIMITIVE_TOKENS } from '../data/runes';

export const galdrAgentRouter = express.Router();

interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface GaldrAgentStructuredPayload {
  hostName: string;
  replyEnglish: string;
  subtitleSpanish: string;
  runicPoemLines: string[];
  activeRunePrime: number;
  mood: 'open_palm' | 'heart_inward' | 'reach_light' | 'contemplative';
  cameraShot: 'videocall_85' | 'studio_50' | 'wide_24';
  hlxSnippet: string;
}

function snapToP33Prime(candidate: number): number {
  if (PRIMES_P33.includes(candidate)) return candidate;
  let best = PRIMES_P33[0];
  let bestDist = Infinity;
  for (const p of PRIMES_P33) {
    const d = Math.abs(p - candidate);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function validateAndVerifyHelixSnippet(rawSnippet: string, prime: number, omegaHint = 44350): {
  hlxSnippet: string;
  smtStatus: string;
  verifiedOk: boolean;
} {
  const safeBase = [
    `ᛇᚢ # KERN_BOOT`,
    `ᛗᚦ # AUTH_CHECK`,
    `ᚠᛗ 64 # SOA_INIT 28B/celda`,
    `ᚹᛋ 45 1000 # WEBER_GUARD 0.045`,
    `ᚳᛗ 510 ${prime} # CAUCHY_MAT p=${prime}`,
    `ᛒᛞ 24 # RIG_24`,
    `ᛒᚩ 432 520 # RIG_SPEAK`,
    `ᛇᛥ ${omegaHint} 33 # OMEGA_UNIFY`,
    `ᚳᛏ # EXIT_OK`,
  ].join('\n');

  const candidate = (rawSnippet || '').trim();
  const withGuards =
    candidate && candidate.includes('ᛇᚢ') && candidate.includes('ᛗᚦ')
      ? candidate
      : safeBase;

  const compiled = compileHelixScript(withGuards);
  const report = verifyHelixProgram(compiled);
  if (report.errorCount === 0) {
    return {
      hlxSnippet: withGuards,
      smtStatus: `${report.status} · ${report.symbolic?.status ?? 'SAT'}`,
      verifiedOk: true,
    };
  }

  // Reparación determinista al programa base verificado si el LLM propuso sintaxis no acotada
  const fallbackCompiled = compileHelixScript(safeBase);
  const fallbackReport = verifyHelixProgram(fallbackCompiled);
  return {
    hlxSnippet: safeBase,
    smtStatus: `${fallbackReport.status} · ${fallbackReport.symbolic?.status ?? 'SAT'}`,
    verifiedOk: fallbackReport.errorCount === 0,
  };
}

function isLocalhostUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') return null;
    return parsed;
  } catch {
    return null;
  }
}

galdrAgentRouter.post('/galdr-agent', async (req, res) => {
  const userMessage = typeof req.body?.userMessage === 'string' ? req.body.userMessage.trim() : '';
  const recipeId = typeof req.body?.recipeId === 'string' ? req.body.recipeId : 'galdr-despertar-yggdrasil';
  const languageMode =
    req.body?.languageMode === 'en' || req.body?.languageMode === 'es'
      ? req.body.languageMode
      : 'bilingual';
  const engineMode = req.body?.engineMode === 'ollama' ? 'ollama' : 'gemini';
  const ollamaUrlRaw =
    typeof req.body?.ollamaUrl === 'string' && req.body.ollamaUrl.trim()
      ? req.body.ollamaUrl.trim()
      : process.env.HELIX_OLLAMA_URL || 'http://127.0.0.1:11434';
  const ollamaModel =
    typeof req.body?.ollamaModel === 'string' && req.body.ollamaModel.trim()
      ? req.body.ollamaModel.trim()
      : 'qwen2.5:7b';

  const history: ConversationTurn[] = Array.isArray(req.body?.conversationHistory)
    ? req.body.conversationHistory
        .slice(-6)
        .filter(
          (t: unknown): t is ConversationTurn =>
            Boolean(t) &&
            typeof t === 'object' &&
            ((t as ConversationTurn).role === 'user' || (t as ConversationTurn).role === 'assistant') &&
            typeof (t as ConversationTurn).text === 'string',
        )
    : [];

  if (!userMessage || userMessage.length > 2000) {
    res.status(400).json({
      ok: false,
      error: 'El mensaje de videollamada debe tener entre 1 y 2000 caracteres.',
    });
    return;
  }

  const activeSlot =
    GALDR_TV_24_7_SCHEDULE.find((s) => s.recipeId === recipeId) ?? GALDR_TV_24_7_SCHEDULE[0];

  const systemInstruction = [
    `You are ${activeSlot.hostName} (${activeSlot.hostRole}), the live hyperrealistic AI host on GALDR TV ("Origen Film") broadcasting 24/7 in HELIX Language.`,
    `Active Broadcast Program: "${activeSlot.titleEn}" (${activeSlot.genre}, slot ${activeSlot.timeWindow}).`,
    `Language directive (${languageMode}): Always respond naturally and warmly face-to-face on a live Video-Call.`,
    `- replyEnglish: Natural, eloquent spoken English response (2-3 sentences max) discussing Nordic/Anglo-Saxon history, runic poetry, GALDR TV, or HELIX science (P_33 primes, Q16.16 fixed-point, Pauli-SoA 28 bytes/cell, Weber-Fechner >= 0.045, Cauchy optics, SMT SAT).`,
    `- subtitleSpanish: Accurate, expressive Spanish translation of replyEnglish.`,
    `- runicPoemLines: 2 to 4 vivid poetic verse lines inspired by Nordic mythology or HELIX mathematics.`,
    `- activeRunePrime: Choose one exact prime number from P_33: [${PRIMES_P33.join(', ')}].`,
    `- mood: One of 'open_palm', 'heart_inward', 'reach_light', 'contemplative'.`,
    `- cameraShot: One of 'videocall_85', 'studio_50', 'wide_24'.`,
    `- hlxSnippet: A short valid HELIX program starting with 'ᛇᚢ' (KERN_BOOT) and 'ᛗᚦ' (AUTH_CHECK) and ending with 'ᚳᛏ' (EXIT_OK).`,
  ].join('\n');

  if (engineMode === 'ollama') {
    const safeUrl = isLocalhostUrl(ollamaUrlRaw);
    if (!safeUrl) {
      res.status(400).json({
        ok: false,
        error: 'Por seguridad SSRF, Ollama solo permite direcciones locales (127.0.0.1 o localhost).',
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const messages = [
        { role: 'system', content: `${systemInstruction}\nResponde SOLO en JSON válido.` },
        ...history.map((h) => ({ role: h.role, content: h.text })),
        { role: 'user', content: userMessage },
      ];
      const oRes = await fetch(`${safeUrl.origin}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: ollamaModel, stream: false, format: 'json', messages }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!oRes.ok) {
        const bodyTxt = await oRes.text();
        res.status(502).json({
          ok: false,
          error: `Ollama local devolvió HTTP ${oRes.status}: ${bodyTxt.slice(0, 200)}`,
        });
        return;
      }

      const data = (await oRes.json()) as { message?: { content?: string } };
      const parsed = JSON.parse(data?.message?.content || '{}') as Partial<GaldrAgentStructuredPayload>;
      const prime = snapToP33Prime(Number(parsed.activeRunePrime) || 37);
      const token = PRIMITIVE_TOKENS.find((t) => t.prime === prime) ?? PRIMITIVE_TOKENS[0];
      const verified = validateAndVerifyHelixSnippet(parsed.hlxSnippet ?? '', prime);

      res.json({
        ok: true,
        engineUsed: `ollama:${ollamaModel}`,
        hostName: parsed.hostName || activeSlot.hostName,
        replyEnglish:
          parsed.replyEnglish ||
          `Greetings from ${activeSlot.titleEn}. Every pixel runs deterministically on P33 rune ${token.name}.`,
        subtitleSpanish:
          parsed.subtitleSpanish ||
          `Saludos desde ${activeSlot.titleEs}. Cada cuadro se ejecuta de forma determinista sobre la runa ${token.name}.`,
        runicPoemLines: Array.isArray(parsed.runicPoemLines) && parsed.runicPoemLines.length > 0
          ? parsed.runicPoemLines.slice(0, 4)
          : [
              'Through frost and prism light our runes align,',
              'In twenty-eight clean bytes the voices shine.',
            ],
        activeRunePrime: prime,
        runeGlyph: token.glyph,
        mood: parsed.mood || 'open_palm',
        cameraShot: parsed.cameraShot || 'videocall_85',
        hlxSnippet: verified.hlxSnippet,
        smtStatus: verified.smtStatus,
      });
      return;
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: `No se pudo conectar con Ollama local en ${safeUrl.origin} (puerto 11434): ${
          err instanceof Error ? err.message : 'tiempo agotado'
        }`,
      });
      return;
    }
  }

  // Modo Gemini servidor (@google/genai)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      ok: false,
      error:
        'GEMINI_API_KEY no está configurada en el entorno del servidor. Configúrala para hablar con el agente IA de GALDR TV o selecciona Ollama local (127.0.0.1:11434).',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const contents = [
      ...history.map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hostName: { type: Type.STRING },
            replyEnglish: { type: Type.STRING },
            subtitleSpanish: { type: Type.STRING },
            runicPoemLines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            activeRunePrime: { type: Type.INTEGER },
            mood: { type: Type.STRING },
            cameraShot: { type: Type.STRING },
            hlxSnippet: { type: Type.STRING },
          },
          required: [
            'hostName',
            'replyEnglish',
            'subtitleSpanish',
            'runicPoemLines',
            'activeRunePrime',
            'mood',
            'cameraShot',
            'hlxSnippet',
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      res.status(502).json({
        ok: false,
        error: 'El modelo Gemini devolvió una respuesta vacía en la videollamada.',
      });
      return;
    }

    const payload = JSON.parse(text) as GaldrAgentStructuredPayload;
    const prime = snapToP33Prime(Number(payload.activeRunePrime) || 13);
    const token = PRIMITIVE_TOKENS.find((t) => t.prime === prime) ?? PRIMITIVE_TOKENS[0];
    const verified = validateAndVerifyHelixSnippet(payload.hlxSnippet, prime);

    const validMood =
      payload.mood === 'open_palm' ||
      payload.mood === 'heart_inward' ||
      payload.mood === 'reach_light' ||
      payload.mood === 'contemplative'
        ? payload.mood
        : 'open_palm';

    const validCam =
      payload.cameraShot === 'videocall_85' ||
      payload.cameraShot === 'studio_50' ||
      payload.cameraShot === 'wide_24'
        ? payload.cameraShot
        : 'videocall_85';

    res.json({
      ok: true,
      engineUsed: 'gemini-4-hydrogen',
      hostName: payload.hostName || activeSlot.hostName,
      replyEnglish: payload.replyEnglish,
      subtitleSpanish: payload.subtitleSpanish,
      runicPoemLines: payload.runicPoemLines?.slice(0, 4) ?? [],
      activeRunePrime: prime,
      runeGlyph: token.glyph,
      mood: validMood,
      cameraShot: validCam,
      hlxSnippet: verified.hlxSnippet,
      smtStatus: verified.smtStatus,
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error:
        err instanceof Error
          ? `Error en Gemini GALDR Agent: ${err.message}`
          : 'Error comunicando con Gemini en el servidor.',
    });
  }
});
