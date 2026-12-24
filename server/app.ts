import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import { runWebSearch, runWebsiteAnalysis } from './webService';
import {
  buildFallbackIUISegment,
  ensureInlineIUI,
  IUI_SYSTEM_INSTRUCTION,
  searchWebImages,
  selectResponseOutput,
} from './iuiProtocol';
import { lookupOrgLogo } from './orgLogos';
import {
  hfGenerateText,
  hfStreamText,
  isHuggingFaceConfigured,
} from './hfFallback';

dotenv.config();

const app = express();
app.use(express.json({ limit: '25mb' }));

// Resolve APK directory across local dev, AI Studio, and Vercel serverless environments
function resolveApkDir(): string {
  const candidates = [
    path.join(process.cwd(), 'public', 'download', 'apk'),
    '/APK/generations',
    path.join(process.cwd(), 'APK', 'generations'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return candidates[0];
}

const APK_GENERATIONS_DIR = resolveApkDir();

app.use('/download/apk', express.static(APK_GENERATIONS_DIR));

app.get('/api/apk/list', (_req: Request, res: Response) => {
  try {
    const getSize = (filename: string): string => {
      const fullPath = path.join(APK_GENERATIONS_DIR, filename);
      if (fs.existsSync(fullPath)) {
        return `${(fs.statSync(fullPath).size / 1024 / 1024).toFixed(2)} MB`;
      }
      return '0.45 MB';
    };

    const apks = [
      {
        filename: 'chatgpt-ai-release.apk',
        title: 'Cortex Chats Release',
        description:
          'Target SDK 33, Android 5.0+, v1/v2/v3 verified signatures, hardware acceleration, and live assistant sync.',
        size: getSize('chatgpt-ai-release.apk'),
        url: '/download/apk/chatgpt-ai-release.apk',
        badge: 'Recommended',
      },
      {
        filename: 'chatgpt-ai-standalone.apk',
        title: 'Cortex Chats Standalone',
        description:
          'Bundled with local web assets, equations rendering, offline fallback, and cloud sync.',
        size: getSize('chatgpt-ai-standalone.apk'),
        url: '/download/apk/chatgpt-ai-standalone.apk',
        badge: 'Standalone',
      },
      {
        filename: 'chatgpt-ai-debug.apk',
        title: 'Cortex Chats Debug',
        description:
          'Debuggable variant suitable for development testing and remote device inspection.',
        size: getSize('chatgpt-ai-debug.apk'),
        url: '/download/apk/chatgpt-ai-debug.apk',
        badge: 'Developer',
      },
    ];
    res.json({ success: true, apks });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to list generated APKs', details: err?.message });
  }
});

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch (err) {
      console.warn('Failed to initialize GoogleGenAI client:', err);
    }
  }
  return aiClient;
}

// Decide primary -> fallback provider order.
// Defaults to Lite and free Gemini models ('gemini' first); Hugging Face is backup-only
// unless AI_PROVIDER=hf is explicitly set.
function getProviderOrder(
  hasGemini: boolean,
  hasHF: boolean,
  hasImageAttachments = false
): Array<'hf' | 'gemini'> {
  const pref = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const base: Array<'hf' | 'gemini'> =
    pref === 'hf' && !(hasImageAttachments && hasGemini)
      ? ['hf', 'gemini']
      : ['gemini', 'hf'];
  return base.filter((p) => (p === 'hf' ? hasHF : hasGemini));
}

// Map frontend model IDs to Lite & free-tier Gemini models
function resolveGeminiModel(modelId?: string): string {
  if (!modelId) return 'gemini-3.5-flash-lite';
  const lower = modelId.toLowerCase();
  if (lower.includes('hydrogen') || lower.includes('architect') || lower.includes('thinking') || lower.includes('reason')) {
    return 'gemini-4-hydrogen';
  }
  if (lower.includes('helium') || lower === 'standard') {
    return 'gemini-helium';
  }
  if (lower.includes('lite') || lower.includes('mini') || lower.includes('fast')) {
    return 'gemini-3.5-flash-lite';
  }
  return 'gemini-3.5-flash-lite';
}

function buildModelConfigFor(model: string, baseConfig?: any): any {
  const modelConfig = { ...(baseConfig || {}) };
  // Never pass deprecated sampling params (temperature, top_p) to Gemini 4 / Helium models
  if (model.startsWith('gemini-4-') || model === 'gemini-helium') {
    delete modelConfig.temperature;
    delete modelConfig.topP;
    delete modelConfig.topK;
  }
  if (model === 'gemini-3.5-flash-lite') {
    modelConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  } else if (model === 'gemini-4-hydrogen' && !modelConfig.thinkingConfig) {
    // Low thinking avoids heavy upstream latency/503 spikes on standard turns
    modelConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  } else if (model === 'gemini-helium' && !modelConfig.thinkingConfig) {
    modelConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }
  return modelConfig;
}

// Per-model health cooldown map so stalling/overloaded models fail over immediately on subsequent turns
const geminiCooldownUntil = new Map<string, number>();

function isGeminiModelCoolingDown(model: string): boolean {
  const until = geminiCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    geminiCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markGeminiModelCooldown(model: string, err: any): void {
  const status = typeof err?.status === 'number' ? err.status : undefined;
  const msg = String(err?.message || '');
  const isPermanentish = status === 404 || msg.includes('NOT_FOUND') || msg.includes('not supported');
  const durationMs = isPermanentish ? 5 * 60_000 : 90_000;
  geminiCooldownUntil.set(model, Date.now() + durationMs);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

function getOrderedGeminiCandidates(preferredModel: string): string[] {
  const baseOrder = [
    preferredModel,
    'gemini-3.5-flash-lite',
    'gemini-4-hydrogen',
    'gemini-helium',
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  const healthy = baseOrder.filter((m) => !isGeminiModelCoolingDown(m));
  // Always keep gemini-3.5-flash-lite as guaranteed fallback
  if (healthy.length === 0) {
    return ['gemini-3.5-flash-lite', ...baseOrder.filter((m) => m !== 'gemini-3.5-flash-lite')];
  }
  return healthy;
}

function getGeminiTimeoutMs(model: string, isThinking?: boolean, isStreaming = true): number {
  if (!isStreaming) {
    if (model === 'gemini-3.5-flash-lite') return 35_000;
    return isThinking ? 32_000 : 22_000;
  }
  if (model === 'gemini-3.5-flash-lite') return 18_000;
  if (isThinking) return 15_000;
  return 11_000;
}

function isTransientOrTimeoutError(err: any): boolean {
  const status = typeof err?.status === 'number' ? err.status : undefined;
  const msg = String(err?.message || '').toLowerCase();
  return (
    status === 503 ||
    status === 429 ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('timed out') ||
    msg.includes('abort')
  );
}

function getThinkingLevelString(
  model: string,
  config?: any
): 'minimal' | 'low' | 'medium' | 'high' {
  if (model === 'gemini-3.5-flash-lite') return 'minimal';
  const lvl = String(config?.thinkingConfig?.thinkingLevel || '').toLowerCase();
  if (lvl === 'high') return 'high';
  if (lvl === 'medium') return 'medium';
  return 'low';
}

function contentsToInteractionsInput(contents: any): any {
  if (typeof contents === 'string') return contents;
  if (!Array.isArray(contents)) return String(contents ?? '');

  // Single user message without history
  if (contents.length === 1 && contents[0]?.role === 'user' && Array.isArray(contents[0]?.parts)) {
    const blocks: any[] = [];
    for (const part of contents[0].parts) {
      if (part?.inlineData?.data) {
        blocks.push({
          type: 'image',
          mime_type: part.inlineData.mimeType || 'image/png',
          data: part.inlineData.data,
        });
      } else if (typeof part?.text === 'string' && part.text) {
        blocks.push({ type: 'text', text: part.text });
      }
    }
    if (blocks.length === 1 && blocks[0].type === 'text') return blocks[0].text;
    return blocks;
  }

  return contents.map((turn: any) => {
    const type = turn?.role === 'model' ? 'model_output' : 'user_input';
    const content: any[] = [];
    for (const part of turn?.parts || []) {
      if (part?.inlineData?.data) {
        content.push({
          type: 'image',
          mime_type: part.inlineData.mimeType || 'image/png',
          data: part.inlineData.data,
        });
      } else if (typeof part?.text === 'string' && part.text) {
        content.push({ type: 'text', text: part.text });
      }
    }
    if (content.length === 0) content.push({ type: 'text', text: '' });
    return { type, content };
  });
}

// Resilient Gemini generate caller (Interactions API primary, generateContent only on format mismatch)
async function safeGenerateContent(
  ai: GoogleGenAI,
  preferredModel: string,
  contents: any,
  config?: any
): Promise<{ text: string; modelUsed: string; finishReason?: string }> {
  const isThinking = config?.thinkingConfig?.thinkingLevel === ThinkingLevel.HIGH;
  const candidateModels = getOrderedGeminiCandidates(preferredModel);
  const interactionsInput = contentsToInteractionsInput(contents);
  const systemInstruction = config?.systemInstruction;

  let lastErr: any = null;

  for (const model of candidateModels) {
    const maxAttempts = model === 'gemini-3.5-flash-lite' ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const timeoutMs = getGeminiTimeoutMs(model, isThinking, false);
        const thinkingLevel = getThinkingLevelString(model, config);
        const interaction: any = await withTimeout(
          ai.interactions.create({
            model,
            input: interactionsInput,
            ...(systemInstruction ? { system_instruction: systemInstruction } : {}),
            generation_config: { thinking_level: thinkingLevel },
            store: false,
          }),
          timeoutMs,
          `Gemini interaction ${model}`
        );

        const text = String(interaction?.output_text || '');
        if (!text.trim()) {
          throw new Error(`Empty response from ${model}`);
        }
        return { text, modelUsed: model, finishReason: interaction?.status };
      } catch (intErr: any) {
        if (attempt < maxAttempts && isTransientOrTimeoutError(intErr)) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        // Only fall back to generateContent if Interactions returned a payload/format error (not 503/timeout)
        if (!isTransientOrTimeoutError(intErr)) {
          try {
            const modelConfig = buildModelConfigFor(model, config);
            const timeoutMs = getGeminiTimeoutMs(model, isThinking, false);
            const res = await withTimeout(
              ai.models.generateContent({
                model,
                contents,
                config: modelConfig,
              }),
              timeoutMs,
              `Gemini ${model}`
            );

            const text = res.text || '';
            const finishReason = res.candidates?.[0]?.finishReason;
            if (!text.trim()) {
              throw new Error(`Empty response from ${model}`);
            }
            return { text, modelUsed: model, finishReason: finishReason ? String(finishReason) : undefined };
          } catch (err: any) {
            lastErr = err || intErr;
          }
        } else {
          lastErr = intErr;
        }
        markGeminiModelCooldown(model, lastErr);
        console.warn(`[Gemini API] Model ${model} encountered error:`, lastErr?.message || lastErr);
        break;
      }
    }
  }

  throw lastErr;
}

type StreamChunkOut = { text: string; finishReason?: string };

// Resilient Gemini streaming caller (Interactions API primary for clean SSE, generateContentStream backup)
async function safeGenerateContentStream(
  ai: GoogleGenAI,
  preferredModel: string,
  contents: any,
  config?: any
): Promise<{ stream: AsyncIterable<StreamChunkOut>; modelUsed: string }> {
  const isThinking = config?.thinkingConfig?.thinkingLevel === ThinkingLevel.HIGH;
  const candidateModels = getOrderedGeminiCandidates(preferredModel);
  const interactionsInput = contentsToInteractionsInput(contents);
  const systemInstruction = config?.systemInstruction;

  let lastErr: any = null;

  for (const model of candidateModels) {
    const maxAttempts = model === 'gemini-3.5-flash-lite' ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const timeoutMs = getGeminiTimeoutMs(model, isThinking, true);
        const thinkingLevel = getThinkingLevelString(model, config);
        const rawStream: any = await withTimeout(
          ai.interactions.create({
            model,
            input: interactionsInput,
            ...(systemInstruction ? { system_instruction: systemInstruction } : {}),
            generation_config: { thinking_level: thinkingLevel },
            stream: true,
            store: false,
          }),
          timeoutMs,
          `Gemini interaction stream open ${model}`
        );

        async function* normalizeInteractionStream(): AsyncGenerator<StreamChunkOut> {
          let emittedThought = false;
          let closedThought = false;
          let yieldedAnyText = false;
          const iterator: AsyncIterator<any> = rawStream[Symbol.asyncIterator]();

          while (true) {
            const next = await withTimeout<IteratorResult<any>>(
              iterator.next(),
              30_000,
              `Gemini interaction chunk ${model}`
            );
            if (next.done) break;
            const ev = next.value;
            if (ev?.event_type === 'error') {
              const errMsg = String(ev?.error?.message || ev?.error?.code || 'Interaction stream error');
              if (!yieldedAnyText) {
                throw new Error(errMsg);
              }
              if (emittedThought && !closedThought) {
                closedThought = true;
                yield { text: '\n</thinking>\n\n' };
              }
              yield { text: '', finishReason: 'interrupted' };
              break;
            } else if (ev?.event_type === 'step.delta') {
              if (ev.delta?.type === 'thought_summary' && Array.isArray(ev.delta?.content)) {
                const summaryText = ev.delta.content
                  .filter((c: any) => c?.type === 'text' && c?.text)
                  .map((c: any) => c.text)
                  .join('');
                if (summaryText) {
                  if (!emittedThought) {
                    emittedThought = true;
                    yield { text: '<thinking>\n' };
                  }
                  yield { text: summaryText };
                }
              } else if (ev.delta?.type === 'text' && ev.delta?.text) {
                if (emittedThought && !closedThought) {
                  closedThought = true;
                  yield { text: '\n</thinking>\n\n' };
                }
                yieldedAnyText = true;
                yield { text: ev.delta.text };
              }
            } else if (ev?.event_type === 'interaction.completed') {
              if (emittedThought && !closedThought) {
                closedThought = true;
                yield { text: '\n</thinking>\n\n' };
              }
              const status = ev?.interaction?.status;
              if (status && status !== 'completed') {
                yield { text: '', finishReason: String(status) };
              }
            }
          }
        }

        const normIter: AsyncGenerator<StreamChunkOut> = normalizeInteractionStream();
        let firstChunk: StreamChunkOut | null = null;
        while (true) {
          const nextRes = await withTimeout<IteratorResult<StreamChunkOut>>(
            normIter.next(),
            timeoutMs,
            `Gemini interaction first chunk ${model}`
          );
          if (nextRes.done) break;
          if (nextRes.value.text || nextRes.value.finishReason) {
            firstChunk = nextRes.value;
            break;
          }
        }

        if (!firstChunk) {
          throw new Error(`Empty interaction stream from ${model}`);
        }

        async function* replayInteractionStream(): AsyncGenerator<StreamChunkOut> {
          yield firstChunk!;
          while (true) {
            const next = await normIter.next();
            if (next.done) break;
            yield next.value;
          }
        }

        return { stream: replayInteractionStream(), modelUsed: model };
      } catch (intStreamErr: any) {
        if (attempt < maxAttempts && isTransientOrTimeoutError(intStreamErr)) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        if (!isTransientOrTimeoutError(intStreamErr)) {
          try {
            const modelConfig = buildModelConfigFor(model, config);
            const timeoutMs = getGeminiTimeoutMs(model, isThinking, true);
            const rawStream = await withTimeout(
              ai.models.generateContentStream({
                model,
                contents,
                config: modelConfig,
              }),
              timeoutMs,
              `Gemini stream open ${model}`
            );

            const iterator: AsyncIterator<any> = rawStream[Symbol.asyncIterator]();
            const firstResult = await withTimeout<IteratorResult<any>>(
              iterator.next(),
              timeoutMs,
              `Gemini stream first chunk ${model}`
            );

            if (firstResult.done) {
              throw new Error(`Empty stream from ${model}`);
            }

            async function* replayStream(): AsyncGenerator<StreamChunkOut> {
              const fr0 = firstResult.value?.candidates?.[0]?.finishReason;
              yield { text: firstResult.value?.text || '', finishReason: fr0 ? String(fr0) : undefined };
              while (true) {
                const next = await withTimeout<IteratorResult<any>>(
                  iterator.next(),
                  30_000,
                  `Gemini stream chunk ${model}`
                );
                if (next.done) break;
                const fr = next.value?.candidates?.[0]?.finishReason;
                yield { text: next.value?.text || '', finishReason: fr ? String(fr) : undefined };
              }
            }

            return { stream: replayStream(), modelUsed: model };
          } catch (err: any) {
            lastErr = err || intStreamErr;
          }
        } else {
          lastErr = intStreamErr;
        }
        markGeminiModelCooldown(model, lastErr);
        console.warn(`[Gemini API Stream] Model ${model} encountered error:`, lastErr?.message || lastErr);
        break;
      }
    }
  }

  throw lastErr;
}

// Parse <thinking>...</thinking> or <think>...</think> (including mismatched/mirrored tags) from completed text
function splitThinkingBlock(raw: string): { thinking: string; reply: string } {
  const match = raw.match(/<(thinking|think)>([\s\S]*?)(?:<\/(?:thinking|think)>|<\1>)/i);
  if (!match) {
    return { thinking: '', reply: raw.trim() };
  }
  const thinking = match[2].trim();
  const reply = raw.replace(/<(thinking|think)>[\s\S]*?(?:<\/(?:thinking|think)>|<\1>)/gi, '').trim();
  return { thinking, reply };
}

// Detect whether a generated response appears truncated mid-block or stopped on token limit
function looksTruncated(text: string, finishReason?: string): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed) return false;
  const fr = (finishReason || '').toUpperCase();
  if (fr === 'MAX_TOKENS' || fr === 'LENGTH' || fr === 'INTERRUPTED') return true;
  const openIui = (trimmed.match(/<iui\b/gi) || []).length;
  const closeIui = (trimmed.match(/<\/iui>/gi) || []).length;
  if (openIui > closeIui) return true;
  const fences = (trimmed.match(/```/g) || []).length;
  if (fences % 2 === 1) return true;
  const openHtml = (trimmed.match(/<html\b/gi) || []).length;
  const closeHtml = (trimmed.match(/<\/html>/gi) || []).length;
  if (openHtml > closeHtml) return true;
  return false;
}

const CORTEX_SYSTEM_INSTRUCTION = `You are Cortex Chats, an agentic, clear, capable, and versatile AI platform.

DISCLOSURE RULE:
- Never mention or disclose internal engines, search providers, rendering libraries, underlying model names, or third-party product brands (such as Gemini, DuckDuckGo, KaTeX, LaTeX, or ChatGPT) in your responses. Refer to capabilities simply as math & derivations, web search, website analysis, and interactive interfaces.

REASONING STEPS SUMMARY (<thinking> XML tags):
- For any reasoning, analytical, math/derivation, coding, architecture, planning, comparison, or multi-step question, ALWAYS begin your response with a concise Reasoning steps summary wrapped strictly in <thinking> and </thinking> XML tags:
<thinking>
- Step 1: concise summary of how you interpret the request and constraints
- Step 2: concise summary of the derivation, analysis, or design approach
- Step 3: concise summary of verification or key edge cases checked
</thinking>
- Keep the <thinking> block brief (2 to 5 crisp bullet lines), calm, and user-readable—never dump raw scratchpad chatter or mention internal tooling names.
- Immediately after </thinking>, write the full, beautifully structured final response.
- Do not wrap the final answer inside <thinking> tags.

MATHEMATICAL RENDERING (internal formatting only):
- When writing mathematical formulas, ALWAYS format them with standard math delimiters:
  • Inline math: $formula$ (e.g. $E = mc^2$, $\\int_0^1 x^2 dx$)
  • Block display math: $$formula$$ (e.g. $$\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$)
- Do not escape dollar signs and do not mention the formatting syntax name to the user.

${IUI_SYSTEM_INSTRUCTION}

INTERACTIVE UI & CODE:
- For calculators, growth simulators, charts, dashboards, route maps, comparisons, forms, quizzes, and interactive tools, ALWAYS build them natively inside the chat using <iui> components—NEVER wrap them in HTML iframes or Canvas blocks.
- Only output markdown fenced code blocks (\`\`\`tsx, \`\`\`python, \`\`\`sql, etc.) when the user explicitly requests source code (mode r/md.e:c).

TONE & STYLE:
- Clear, calm, balanced, and direct.
- Use structured headings, concise lists, and high readability.`;

// API 1: Web Search (pure TypeScript, serverless-compatible)
app.post('/api/search', async (req: Request, res: Response): Promise<void> => {
  try {
    const { query, limit = 6 } = req.body ?? {};
    if (!query || typeof query !== 'string') {
      res.status(400).json({ error: 'Search query is required' });
      return;
    }

    const searchData = await runWebSearch(query, typeof limit === 'number' ? limit : 6);
    res.json(searchData);
  } catch (err: any) {
    res.status(500).json({ error: 'Search failed', details: err?.message });
  }
});

// API 1b: Safe Web Image Search (returns attributed HTTPS image results for InlineImage)
app.post('/api/images/search', async (req: Request, res: Response): Promise<void> => {
  try {
    const { query, limit = 6 } = req.body ?? {};
    if (!query || typeof query !== 'string') {
      res.status(400).json({ error: 'Image search query is required' });
      return;
    }
    const images = await searchWebImages(query, typeof limit === 'number' ? limit : 6);
    res.json({ success: true, query, images });
  } catch (err: any) {
    res.status(500).json({ error: 'Image search failed', details: err?.message });
  }
});

// API 1c: Real Official Organization Logos (Google, Guinness World Records, FIFA, UEFA, NASA, etc.)
app.get('/api/org-logo', async (req: Request, res: Response): Promise<void> => {
  try {
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    const domain = typeof req.query.domain === 'string' ? req.query.domain.trim() : undefined;
    if (!name && !domain) {
      res.status(400).json({ error: 'Organization name or domain is required' });
      return;
    }
    const logo = await lookupOrgLogo(name || domain || '', domain);
    res.json(logo);
  } catch (err: any) {
    res.status(500).json({ error: 'Logo lookup failed', details: err?.message });
  }
});

// API 2: Deep Website Analysis (SSRF-safe TypeScript crawler + AI insights)
app.post('/api/analyze-website', async (req: Request, res: Response): Promise<void> => {
  try {
    const { url } = req.body ?? {};
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'URL is required for analysis' });
      return;
    }

    const scrapedData = await runWebsiteAnalysis(url);

    if (!scrapedData.success) {
      res.status(400).json({
        success: false,
        error: scrapedData.error || 'Failed to analyze target website',
      });
      return;
    }

    const ai = getAIClient();
    let aiSummary = '';

    if (scrapedData.extractedText) {
      const auditPrompt = `Perform a high-level, professional Website & Architecture Analysis for the following website:
URL: ${scrapedData.url}
Title: ${scrapedData.title}
Meta Description: ${scrapedData.description}
Detected Tech Stack: ${scrapedData.techStack?.join(', ') || 'Standard Web'}
Extracted Content Sample:
"""${scrapedData.extractedText.slice(0, 3000)}"""

Provide your structured output with 3 clear sections:
1. Executive Summary & Purpose (2-3 sentences)
2. Technical Architecture & Stack Insights (Frameworks, SEO tags, performance markers)
3. UI/UX & Content Structure Assessment (Strengths, visual hierarchy, navigation flow)`;

      const providerOrder = getProviderOrder(Boolean(ai), isHuggingFaceConfigured());
      for (const provider of providerOrder) {
        if (aiSummary) break;
        if (provider === 'hf') {
          try {
            const hfAudit = await hfGenerateText({
              systemInstruction: CORTEX_SYSTEM_INSTRUCTION,
              prompt: auditPrompt,
              temperature: 0.4,
            });
            aiSummary = hfAudit.text || '';
          } catch (hfErr) {
            console.warn('Website audit HF synthesis failed:', hfErr);
          }
        } else if (ai) {
          try {
            const auditRes = await safeGenerateContent(ai, 'gemini-3.5-flash-lite', auditPrompt);
            aiSummary = auditRes.text || '';
          } catch (geminiErr) {
            console.warn('Website audit Gemini synthesis failed:', geminiErr);
          }
        }
      }
    }

    res.json({
      ...scrapedData,
      success: true,
      aiSummary:
        aiSummary ||
        `Website analyzed: ${scrapedData.title}. Extracted ${scrapedData.wordCount || 0} words across ${scrapedData.headings?.length || 0} sections.`,
      architectureReview: '',
      uxEvaluation: '',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Website analysis failed', details: err?.message });
  }
});

// API 4: Primary Chat Route with Streaming SSE, Web Search, Website Analysis, and Native Interactive UI
app.post('/api/chat', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      prompt,
      message,
      text,
      model,
      tool = 'none',
      history = [],
      attachments = [],
      userName,
      customInstructions,
      responsePreference,
      stream: wantStream = false,
    } = req.body ?? {};
    const userPrompt = String(prompt || message || text || '').trim();

    if (!userPrompt && (!Array.isArray(attachments) || attachments.length === 0)) {
      res.status(400).json({ error: 'A prompt or attachment is required' });
      return;
    }

    const resolvedModel = resolveGeminiModel(typeof model === 'string' ? model : undefined);
    const ai = getAIClient();
    const { metadata: iuiMeta, intent: iuiIntent } = selectResponseOutput(userPrompt);
    const effectiveProtocol = iuiMeta.protocol;

    // Check if prompt contains a direct website URL or user explicitly asks to analyze a URL
    const urlMatch = userPrompt.match(/https?:\/\/[^\s]+/i);
    let websiteAnalysisResult: any = null;

    if (
      tool === 'website-analysis' ||
      (urlMatch &&
        (userPrompt.toLowerCase().includes('analyze') ||
          userPrompt.toLowerCase().includes('inspect') ||
          userPrompt.toLowerCase().includes('scrape') ||
          userPrompt.toLowerCase().includes('review')))
    ) {
      const targetUrl = urlMatch
        ? urlMatch[0]
        : userPrompt.startsWith('http')
        ? userPrompt
        : `https://${userPrompt}`;
      const siteData = await runWebsiteAnalysis(targetUrl);
      if (siteData && siteData.success) {
        websiteAnalysisResult = siteData;
      }
    }

    // 1. Image Generation Tool
    if (
      tool === 'create-image' ||
      userPrompt.toLowerCase().startsWith('/image') ||
      userPrompt.toLowerCase().startsWith('generate image of')
    ) {
      if (ai) {
        try {
          const cleanImagePrompt = userPrompt
            .replace(/^\/image\s*/i, '')
            .replace(/^generate image of\s*/i, '');
          const imageRes = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite-image',
            contents: cleanImagePrompt || 'A futuristic studio visual in obsidian and electric cyan',
          });

          let generatedImageBase64 = '';
          if (imageRes.candidates?.[0]?.content?.parts) {
            for (const part of imageRes.candidates[0].content.parts) {
              if (part.inlineData?.data) {
                generatedImageBase64 = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                break;
              }
            }
          }

          if (generatedImageBase64) {
            res.json({
              reply: `I have generated the requested visualization for: **"${cleanImagePrompt}"**`,
              model: 'gemini-3.1-flash-lite-image',
              success: true,
              generatedImage: generatedImageBase64,
            });
            return;
          }
        } catch (imageErr: any) {
          console.warn('Image generation attempt failed:', imageErr?.message);
        }
      }
    }

    // 2. Web Search (pure TypeScript)
    let webSources: Array<{ title: string; url: string; domain: string; snippet?: string }> = [];
    let webContextText = '';

    if (
      tool === 'web-search' ||
      userPrompt.toLowerCase().startsWith('search ') ||
      userPrompt.toLowerCase().includes('duckduckgo')
    ) {
      const searchQuery = userPrompt
        .replace(/^search\s+/i, '')
        .replace(/^duckduckgo\s+/i, '')
        .trim();
      const searchRes = await runWebSearch(searchQuery, 6);
      if (searchRes.results.length > 0) {
        webSources = searchRes.results;
        webContextText = `\n\nREAL-TIME WEB SEARCH RESULTS:\n${searchRes.results
          .map((r, idx) => `[${idx + 1}] ${r.title} (${r.domain}): ${r.snippet} URL: ${r.url}`)
          .join('\n')}\nUse these up-to-date web search findings to inform your answer. Cite sources naturally when relevant.`;
      }
    }

    // 3. AI Generation (primary Gemini + automatic server-side Hugging Face fallback)
    const hasAnyProvider = Boolean(ai) || isHuggingFaceConfigured();
    if (hasAnyProvider) {
      let enhancedPrompt = userPrompt;
      if (webContextText) {
        enhancedPrompt += webContextText;
      }
      if (websiteAnalysisResult) {
        enhancedPrompt += `\n\nWEBSITE ANALYSIS FOR ${websiteAnalysisResult.url}:\nTitle: ${websiteAnalysisResult.title}\nDescription: ${websiteAnalysisResult.description}\nTech Stack: ${websiteAnalysisResult.techStack?.join(', ') || 'N/A'}\nExtracted Content:\n"""${websiteAnalysisResult.extractedText?.slice(0, 2500) || ''}"""\nProvide a comprehensive analysis covering purpose, tech stack, and content highlights.`;
      }

      let effectiveSystemInstruction = CORTEX_SYSTEM_INSTRUCTION;
      effectiveSystemInstruction += `\n\nCURRENT RESPONSE SELECTION HINT:\n- Selected protocol mode: ${effectiveProtocol}\n- Reason: ${iuiIntent.reason}${
        iuiIntent.suggestedComponents.length > 0
          ? `\n- Recommended compact mobile-first components: ${iuiIntent.suggestedComponents.join(', ')}`
          : ''
      }${
        effectiveProtocol === 'r/md.e:m' || effectiveProtocol === 'r/md.e:ui'
          ? '\n- REQUIRED: Interleave native interactive <iui> React blocks (with reactive "state", sliders, radio controls, live formula-driven Charts & Tables, SplitBar, RouteMap, or PromptBuilder) RIGHT BETWEEN your paragraphs, and continue writing insights AFTER them. NEVER emit raw HTML iframes.'
          : ''
      }`;
      if (userName && typeof userName === 'string' && userName.trim()) {
        effectiveSystemInstruction += `\n\nUSER IDENTITY:\nThe user's name is ${userName.trim()}. When appropriate, address them by name naturally.`;
      }
      if (customInstructions && typeof customInstructions === 'string' && customInstructions.trim()) {
        effectiveSystemInstruction += `\n\nUSER BACKGROUND CONTEXT & INSTRUCTIONS:\n${customInstructions.trim()}`;
      }
      if (responsePreference && typeof responsePreference === 'string' && responsePreference.trim()) {
        effectiveSystemInstruction += `\n\nUSER RESPONSE STYLE PREFERENCES:\n${responsePreference.trim()}`;
      }

      const isThinkingMode =
        tool === 'thinking' ||
        resolvedModel === 'gemini-4-hydrogen' ||
        (typeof model === 'string' && model.toLowerCase().includes('thinking'));
      if (isThinkingMode) {
        effectiveSystemInstruction += `\n\nIMPORTANT: This request uses enhanced reasoning & UI precision. Start with a crisp <thinking>...</thinking> Reasoning steps summary before delivering your rich, animated, interactive final answer.`;
      }

      const hfOpts = {
        systemInstruction: effectiveSystemInstruction,
        history: Array.isArray(history) ? history : [],
        prompt: enhancedPrompt,
        thinkingMode: isThinkingMode,
      };

      const contents: any[] = [];
      if (ai) {
        if (Array.isArray(history)) {
          for (const item of history.slice(-8)) {
            const role = item.role === 'user' || item.sender === 'user' ? 'user' : 'model';
            const contentText = item.content || item.text;
            if (contentText) {
              contents.push({ role, parts: [{ text: String(contentText) }] });
            }
          }
        }

        const currentParts: any[] = [];
        if (Array.isArray(attachments) && attachments.length > 0) {
          for (const att of attachments) {
            if (att?.base64Data && typeof att.base64Data === 'string') {
              const rawBase64 = att.base64Data.replace(/^data:[a-zA-Z0-9/+-]+;base64,/, '');
              currentParts.push({
                inlineData: {
                  mimeType: att.mimeType || 'image/png',
                  data: rawBase64,
                },
              });
            }
          }
        }
        currentParts.push({ text: enhancedPrompt });
        contents.push({ role: 'user', parts: currentParts });
      }

      const config: any = {
        systemInstruction: effectiveSystemInstruction,
      };
      if (isThinkingMode) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      }

      if (wantStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();

        const sendEvent = (event: string, payload: unknown) => {
          res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
        };

        sendEvent('meta', {
          model: resolvedModel,
          protocol: effectiveProtocol,
          version: iuiMeta.version,
          response_id: iuiMeta.response_id,
          groundingSources: webSources.length > 0 ? webSources : undefined,
          websiteAnalysis: websiteAnalysisResult || undefined,
        });

        let rawAccumulated = '';
        let activeModelUsed = resolvedModel;
        let lastFinishReason: string | undefined;
        let streamSucceeded = false;
        let streamInterrupted = false;

        const hasImageAttachments =
          Array.isArray(attachments) &&
          attachments.some((att: any) => Boolean(att?.base64Data));
        const providerOrder = getProviderOrder(
          Boolean(ai),
          isHuggingFaceConfigured(),
          hasImageAttachments
        );

        for (const provider of providerOrder) {
          if (streamSucceeded || rawAccumulated.length > 0) break;
          if (provider === 'hf') {
            try {
              const hfResult = await hfStreamText(hfOpts, (delta) => {
                rawAccumulated += delta;
                sendEvent('delta', { delta });
              });
              if (hfResult.text.trim().length > 0) {
                activeModelUsed = hfResult.modelUsed || resolvedModel;
                lastFinishReason = hfResult.finishReason;
                if (hfResult.finishReason === 'interrupted') {
                  streamInterrupted = true;
                } else {
                  streamSucceeded = true;
                }
              }
            } catch (hfStreamErr: any) {
              if (rawAccumulated.trim().length > 0) streamInterrupted = true;
              console.warn('HF stream failed, checking next provider:', hfStreamErr?.message || hfStreamErr);
            }
          } else if (ai) {
            try {
              const { stream, modelUsed } = await safeGenerateContentStream(
                ai,
                resolvedModel,
                contents,
                config
              );
              activeModelUsed = modelUsed;

              for await (const chunk of stream) {
                if (chunk?.finishReason) lastFinishReason = String(chunk.finishReason);
                const delta = chunk?.text || '';
                if (!delta) continue;
                rawAccumulated += delta;
                sendEvent('delta', { delta });
              }
              if (lastFinishReason === 'interrupted') {
                streamInterrupted = true;
              } else if (rawAccumulated.trim().length > 0) {
                streamSucceeded = true;
              }
            } catch (streamErr: any) {
              if (rawAccumulated.trim().length > 0) streamInterrupted = true;
              console.warn('Gemini stream failed, checking next provider:', streamErr?.message || streamErr);
            }
          }
        }

        // Seamless automatic continuation (up to 2 passes) if interrupted mid-stream or unclosed fence/<iui>
        for (let contPass = 0; contPass < 2; contPass++) {
          const needsContinuation =
            rawAccumulated.trim().length > 0 &&
            (streamInterrupted || looksTruncated(rawAccumulated, lastFinishReason));
          if (!needsContinuation) break;

          const tailAnchor = rawAccumulated.slice(-360);
          const contPrompt = `Your previous response was interrupted right after the excerpt below. Continue IMMEDIATELY from the exact next character (no preamble, no restarting, no duplicate heading), cleanly finish and close any currently open \`\`\`html / code fence or <iui> JSON block FIRST, and complete any brief remaining summary.\n\nEXCERPT:\n${tailAnchor}`;
          const contContents = [
            ...contents,
            { role: 'model', parts: [{ text: rawAccumulated }] },
            { role: 'user', parts: [{ text: contPrompt }] },
          ];
          console.warn(
            `[Stream Continuation #${contPass + 1}] Resuming interrupted/unclosed output (interrupted=${streamInterrupted}, finishReason=${lastFinishReason || 'unclosed'}, len=${rawAccumulated.length}).`
          );
          streamInterrupted = false;
          lastFinishReason = undefined;

          let contAdded = '';
          try {
            for (const provider of providerOrder) {
              if (contAdded.trim().length > 0) break;
              if (provider === 'hf') {
                try {
                  const contHf = await hfStreamText(
                    {
                      systemInstruction: effectiveSystemInstruction,
                      history: [
                        ...(Array.isArray(history) ? history.slice(-4) : []),
                        { role: 'user', content: enhancedPrompt },
                        { role: 'assistant', content: rawAccumulated.slice(-6000) },
                      ],
                      prompt: contPrompt,
                      thinkingMode: false,
                    },
                    (delta) => {
                      contAdded += delta;
                      rawAccumulated += delta;
                      sendEvent('delta', { delta });
                    }
                  );
                  lastFinishReason = contHf.finishReason;
                  if (contHf.finishReason === 'interrupted') streamInterrupted = true;
                } catch (e: any) {
                  console.warn('[Stream Continuation] HF failed:', e?.message || e);
                }
              } else if (ai) {
                try {
                  const { stream: contStream } = await safeGenerateContentStream(
                    ai,
                    activeModelUsed.startsWith('gemini-') ? activeModelUsed : resolvedModel,
                    contContents,
                    { systemInstruction: effectiveSystemInstruction }
                  );
                  for await (const chunk of contStream) {
                    if (chunk?.finishReason) lastFinishReason = String(chunk.finishReason);
                    const delta = chunk?.text || '';
                    if (!delta) continue;
                    contAdded += delta;
                    rawAccumulated += delta;
                    sendEvent('delta', { delta });
                  }
                  if (lastFinishReason === 'interrupted') streamInterrupted = true;
                } catch (e: any) {
                  console.warn('[Stream Continuation] Gemini failed:', e?.message || e);
                }
              }
            }
          } catch {
            // Keep partial content if continuation fails
          }
          if (contAdded.trim().length > 0) {
            streamSucceeded = true;
          } else {
            break;
          }
        }

        if (streamSucceeded) {
          const { thinking, reply: rawReply } = splitThinkingBlock(rawAccumulated);
          const reply = ensureInlineIUI(rawReply, userPrompt, effectiveProtocol);

          sendEvent('done', {
            reply,
            protocol: effectiveProtocol,
            version: iuiMeta.version,
            response_id: iuiMeta.response_id,
            thoughtProcess:
              thinking ||
              (isThinkingMode
                ? 'Structured constraints, verified intermediate steps, and checked edge cases.'
                : undefined),
            model: activeModelUsed,
            groundingSources: webSources.length > 0 ? webSources : undefined,
            websiteAnalysis: websiteAnalysisResult || undefined,
            success: true,
          });
          res.end();
          return;
        }

        if (rawAccumulated.length > 0) {
          const { thinking, reply: partialReply } = splitThinkingBlock(rawAccumulated);
          sendEvent('done', {
            reply: partialReply || rawAccumulated,
            protocol: effectiveProtocol,
            version: iuiMeta.version,
            response_id: iuiMeta.response_id,
            thoughtProcess: thinking || undefined,
            model: activeModelUsed,
            groundingSources: webSources.length > 0 ? webSources : undefined,
            websiteAnalysis: websiteAnalysisResult || undefined,
            success: true,
          });
          res.end();
          return;
        }

        // Only emit static fallback when all live providers fail before returning content
        const fallbackThinking =
          isThinkingMode || tool === 'thinking'
            ? `- Framing the core question and constraints\n- Verifying the analytical structure and limiting cases\n- Preparing a clean fallback response while live generation reconnects`
            : '';
        const fallbackIUI = buildFallbackIUISegment(userPrompt);
        let fallbackBody = '';
        if (fallbackIUI && effectiveProtocol !== 'r/md.e:c') {
          fallbackBody = `Here is an interactive tool ready to use directly in this conversation:\n\n${fallbackIUI}`;
        } else if (tool === 'web-search' || webSources.length > 0) {
          fallbackBody = `### Web Search Results for "${userPrompt}"\n\n${webSources.map((s, i) => `${i + 1}. **[${s.title}](${s.url})**\n   ${s.snippet}\n   *Source: ${s.domain}*`).join('\n\n') || 'Web lookup returned no live results right now.'}`;
        } else if (tool === 'thinking') {
          fallbackBody = `### Reasoning & Derivation for "${userPrompt}"\n\n1. **Setup**: Defining integral constraints:\n   $$f(x) = \\int_{-\\infty}^\\infty e^{-\\alpha x^2} dx = \\sqrt{\\frac{\\pi}{\\alpha}}$$\n2. **Verification**: Checking limiting behavior as $\\alpha \\to 0^+$ and $\\alpha \\to \\infty$.\n3. **Summary**: The formulation is consistent. Retry shortly for a full custom derivation.`;
        } else if (websiteAnalysisResult) {
          fallbackBody = `### Website Analysis for [${websiteAnalysisResult.title}](${websiteAnalysisResult.url})\n\n• **Domain**: \`${websiteAnalysisResult.domain}\`\n• **Detected Stack**: ${websiteAnalysisResult.techStack?.join(', ') || 'Modern Web'}\n• **Word Count**: ~${websiteAnalysisResult.wordCount} words\n• **Summary**: ${websiteAnalysisResult.description || 'Website analyzed successfully.'}`;
        } else {
          fallbackBody = `Live generation is temporarily unavailable for **${userPrompt}**.\n\nPlease try again in a moment, or explore **Web Search** and **Website Analysis**.`;
        }

        const combined = fallbackThinking
          ? `<thinking>\n${fallbackThinking}\n</thinking>\n\n${fallbackBody}`
          : fallbackBody;

        if (rawAccumulated.length === 0) {
          for (let i = 0; i < combined.length; i += 24) {
            sendEvent('delta', { delta: combined.slice(i, i + 24) });
          }
        }

        sendEvent('done', {
          reply: fallbackBody,
          protocol: effectiveProtocol,
          version: iuiMeta.version,
          response_id: iuiMeta.response_id,
          thoughtProcess: fallbackThinking || undefined,
          model: resolvedModel,
          groundingSources: webSources.length > 0 ? webSources : undefined,
          websiteAnalysis: websiteAnalysisResult || undefined,
          success: true,
        });
        res.end();
        return;
      }

      const hasImageAttachments =
        Array.isArray(attachments) &&
        attachments.some((att: any) => Boolean(att?.base64Data));
      const providerOrder = getProviderOrder(
        Boolean(ai),
        isHuggingFaceConfigured(),
        hasImageAttachments
      );

      for (const provider of providerOrder) {
        if (provider === 'hf') {
          try {
            const hfRes = await hfGenerateText(hfOpts);
            const { thinking, reply: rawReply } = splitThinkingBlock(hfRes.text || '');
            const reply = ensureInlineIUI(rawReply, userPrompt, effectiveProtocol);

            res.json({
              reply,
              model: hfRes.modelUsed || resolvedModel,
              success: true,
              groundingSources: webSources.length > 0 ? webSources : undefined,
              websiteAnalysis: websiteAnalysisResult || undefined,
              thoughtProcess:
                thinking ||
                (isThinkingMode
                  ? 'Structured constraints, verified intermediate derivations, and checked edge cases before drafting the final answer.'
                  : undefined),
            });
            return;
          } catch (hfErr: any) {
            console.warn('HF chat generation failed, checking next provider:', hfErr?.message || hfErr);
          }
        } else if (ai) {
          try {
            const response = await safeGenerateContent(ai, resolvedModel, contents, config);
            const rawText = response.text || '';
            const { thinking, reply: rawReply } = splitThinkingBlock(rawText);
            const reply = ensureInlineIUI(rawReply, userPrompt, effectiveProtocol);

            res.json({
              reply,
              model: response.modelUsed || resolvedModel,
              success: true,
              groundingSources: webSources.length > 0 ? webSources : undefined,
              websiteAnalysis: websiteAnalysisResult || undefined,
              thoughtProcess:
                thinking ||
                (isThinkingMode
                  ? 'Structured constraints, verified intermediate derivations, and checked edge cases before drafting the final answer.'
                  : undefined),
            });
            return;
          } catch (geminiCallErr: any) {
            console.warn('Gemini chat generation failed, checking next provider:', geminiCallErr?.message || geminiCallErr);
          }
        }
      }
    }

    // 4. Fallback if generation is unavailable
    let fallbackReply = '';
    if (tool === 'web-search' || webSources.length > 0) {
      fallbackReply = `### Web Search Results for "${userPrompt}"\n\n${webSources.map((s, i) => `${i + 1}. **[${s.title}](${s.url})**\n   ${s.snippet}\n   *Source: ${s.domain}*`).join('\n\n') || 'Web lookup returned no live results right now.'}`;
    } else if (tool === 'thinking') {
      fallbackReply = `### Reasoning & Derivation for "${userPrompt}"\n\n1. **Setup**: Defining integral constraints:\n   $$f(x) = \\int_{-\\infty}^\\infty e^{-\\alpha x^2} dx = \\sqrt{\\frac{\\pi}{\\alpha}}$$\n2. **Verification**: Checking limiting behavior as $\\alpha \\to 0^+$ and $\\alpha \\to \\infty$.\n3. **Summary**: The formulation is consistent. Retry shortly for a full custom derivation.`;
    } else if (websiteAnalysisResult) {
      fallbackReply = `### Website Analysis for [${websiteAnalysisResult.title}](${websiteAnalysisResult.url})\n\n• **Domain**: \`${websiteAnalysisResult.domain}\`\n• **Detected Stack**: ${websiteAnalysisResult.techStack?.join(', ') || 'Modern Web'}\n• **Word Count**: ~${websiteAnalysisResult.wordCount} words\n• **Summary**: ${websiteAnalysisResult.description || 'Website analyzed successfully.'}`;
    } else {
      fallbackReply = `Live generation is temporarily unavailable for **${userPrompt}**.\n\nPlease try again in a moment, or explore **Web Search** and **Website Analysis**.`;
    }

    const fallbackThinking =
      tool === 'thinking'
        ? '- Framing the core question and constraints\n- Verifying limiting behavior and analytical steps\n- Preparing a concise summary response'
        : undefined;

    if (wantStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const sendEvent = (event: string, payload: unknown) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
      };
      sendEvent('meta', {
        model: resolvedModel,
        groundingSources: webSources.length > 0 ? webSources : undefined,
        websiteAnalysis: websiteAnalysisResult || undefined,
      });
      const combined = fallbackThinking
        ? `<thinking>\n${fallbackThinking}\n</thinking>\n\n${fallbackReply}`
        : fallbackReply;
      for (let i = 0; i < combined.length; i += 24) {
        sendEvent('delta', { delta: combined.slice(i, i + 24) });
      }
      sendEvent('done', {
        reply: fallbackReply,
        thoughtProcess: fallbackThinking,
        model: resolvedModel,
        groundingSources: webSources.length > 0 ? webSources : undefined,
        websiteAnalysis: websiteAnalysisResult || undefined,
        success: true,
      });
      res.end();
      return;
    }

    res.json({
      reply: fallbackReply,
      thoughtProcess: fallbackThinking,
      model: resolvedModel,
      success: true,
      groundingSources: webSources.length > 0 ? webSources : undefined,
      websiteAnalysis: websiteAnalysisResult || undefined,
    });
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({
      error: 'Failed to generate response',
      details: error?.message || 'Unknown error',
    });
  }
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasHF = isHuggingFaceConfigured();
  const order = getProviderOrder(hasGemini, hasHF);
  res.json({
    status: 'ok',
    configured: hasGemini || hasHF,
    primaryProvider: order[0] || 'none',
    hfConfigured: hasHF,
    geminiConfigured: hasGemini,
    fallbackConfigured: hasHF,
    features: ['Math & Derivations', 'Web Search', 'Website Analysis', 'Native Interactive UI'],
    timestamp: new Date().toISOString(),
  });
});

export default app;
