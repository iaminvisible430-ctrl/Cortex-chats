// Server-side Hugging Face Inference Router fallback (OpenAI-compatible API).
// Reads credentials strictly from server environment variables; never hardcode tokens.

const HF_ROUTER_URL = 'https://router.huggingface.co/v1/chat/completions';

const DEFAULT_CHAT_MODELS = [
  'Qwen/Qwen3-Coder-480B-A35B-Instruct:fastest',
  'Qwen/Qwen3-235B-A22B-Instruct-2507:fastest',
  'deepseek-ai/DeepSeek-V3-0324:fastest',
  'moonshotai/Kimi-K2-Instruct:fastest',
  'meta-llama/Llama-4-Scout-17B-16E-Instruct:fastest',
  'Qwen/Qwen3-Coder-30B-A3B-Instruct:fastest',
  'Qwen/Qwen2.5-72B-Instruct',
  'meta-llama/Llama-3.3-70B-Instruct',
];

const DEFAULT_THINKING_MODELS = [
  'deepseek-ai/DeepSeek-R1-0528:fastest',
  'deepseek-ai/DeepSeek-R1:fastest',
  'Qwen/Qwen3-235B-A22B-Instruct-2507:fastest',
  'Qwen/Qwen3-Coder-480B-A35B-Instruct:fastest',
  'deepseek-ai/DeepSeek-V3-0324:fastest',
  'Qwen/Qwen2.5-72B-Instruct',
];

// In-memory cooldown map to skip unavailable/rate-limited HF models quickly
const hfModelCooldownUntil = new Map<string, number>();

function isHFModelCoolingDown(model: string): boolean {
  const until = hfModelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    hfModelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markHFModelCooldown(model: string, status?: number): void {
  // 404 / 400 model-unsupported stays cooled longer than transient 429 / 5xx / timeout
  const durationMs = status === 404 || status === 400 || status === 422 ? 5 * 60_000 : 60_000;
  hfModelCooldownUntil.set(model, Date.now() + durationMs);
}

export interface HFMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface HFGenerateOptions {
  systemInstruction?: string;
  history?: Array<{ role?: string; sender?: string; content?: string; text?: string }>;
  prompt: string;
  thinkingMode?: boolean;
  maxTokens?: number;
  temperature?: number;
}

function getHFToken(): string {
  const raw = process.env.HF_API_KEY || process.env.HF_TOKEN || '';
  return raw.trim();
}

export function isHuggingFaceConfigured(): boolean {
  return getHFToken().length > 0;
}

export function getHFModelPool(thinkingMode?: boolean): string[] {
  const configuredList = (process.env.HF_MODEL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const base = thinkingMode ? DEFAULT_THINKING_MODELS : DEFAULT_CHAT_MODELS;
  const deduped = [...configuredList, ...base].filter(
    (m, idx, arr) => m && arr.indexOf(m) === idx
  );
  const healthy = deduped.filter((m) => !isHFModelCoolingDown(m));
  // If every model is in cooldown, retry the full ordered list rather than failing immediately
  return healthy.length > 0 ? healthy : deduped;
}

export function buildHFMessages(opts: HFGenerateOptions): HFMessage[] {
  const messages: HFMessage[] = [];

  if (opts.systemInstruction && opts.systemInstruction.trim()) {
    messages.push({ role: 'system', content: opts.systemInstruction.trim() });
  }

  if (Array.isArray(opts.history)) {
    for (const item of opts.history.slice(-8)) {
      const content = item?.content || item?.text;
      if (!content) continue;
      const role: 'user' | 'assistant' =
        item.role === 'user' || item.sender === 'user' ? 'user' : 'assistant';
      messages.push({ role, content: String(content) });
    }
  }

  messages.push({ role: 'user', content: opts.prompt });
  return messages;
}

function extractStatusFromError(err: any): number | undefined {
  if (typeof err?.status === 'number') return err.status;
  const m = String(err?.message || '').match(/HTTP\s+(\d{3})/);
  return m ? Number(m[1]) : undefined;
}

export async function hfGenerateText(
  opts: HFGenerateOptions
): Promise<{ text: string; modelUsed: string; finishReason?: string }> {
  const token = getHFToken();
  if (!token) {
    throw new Error('Fallback API key is not configured on the server.');
  }

  const messages = buildHFMessages(opts);
  const candidates = getHFModelPool(opts.thinkingMode);
  const tokenBudgets = opts.maxTokens
    ? [opts.maxTokens]
    : [16384, 8192, 4096];
  let lastErr: Error | null = null;

  for (const model of candidates) {
    for (const budget of tokenBudgets) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 75_000);
      try {
        const res = await fetch(HF_ROUTER_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            max_tokens: budget,
            temperature: opts.temperature ?? 0.6,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          // If provider rejects high max_tokens cap with 400/422, retry smaller budget on same model
          if (
            (res.status === 400 || res.status === 422) &&
            /max_tokens|context|length|limit|too large/i.test(errBody) &&
            budget !== tokenBudgets[tokenBudgets.length - 1]
          ) {
            continue;
          }
          markHFModelCooldown(model, res.status);
          throw new Error(`HTTP ${res.status} from fallback model ${model}: ${errBody.slice(0, 200)}`);
        }

        const data: any = await res.json();
        const choice = data?.choices?.[0];
        const msg = choice?.message;
        const finishReason: string | undefined = choice?.finish_reason ?? undefined;
        const content: string = msg?.content ?? '';
        const reasoning: string = msg?.reasoning_content ?? '';
        let text = content;
        if (!text.includes('<thinking>') && !text.includes('<think>') && reasoning.trim()) {
          text = `<thinking>\n${reasoning.trim()}\n</thinking>\n\n${content}`;
        }
        if (!text.trim()) {
          markHFModelCooldown(model);
          throw new Error(`Empty response from fallback model ${model}`);
        }

        if (finishReason === 'length') {
          console.warn(`[HF Fallback] Model ${model} hit length cap at max_tokens=${budget}`);
        }

        return { text, modelUsed: model, finishReason };
      } catch (err: any) {
        lastErr = err instanceof Error ? err : new Error(String(err));
        markHFModelCooldown(model, extractStatusFromError(err));
        console.warn(`[HF Fallback] Model ${model} failed:`, lastErr.message);
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw lastErr || new Error('All fallback models failed.');
}

function readWithTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

export async function hfStreamText(
  opts: HFGenerateOptions,
  onDelta: (delta: string) => void
): Promise<{ text: string; modelUsed: string; finishReason?: string }> {
  const token = getHFToken();
  if (!token) {
    throw new Error('Fallback API key is not configured on the server.');
  }

  const messages = buildHFMessages(opts);
  const candidates = getHFModelPool(opts.thinkingMode);
  const tokenBudgets = opts.maxTokens
    ? [opts.maxTokens]
    : [16384, 8192, 4096];
  let lastErr: Error | null = null;

  for (const model of candidates) {
    for (const budget of tokenBudgets) {
      const controller = new AbortController();
      // Generous absolute cap (4 min); true stall detection uses idle readWithTimeout below
      const absoluteTimer = setTimeout(() => controller.abort(), 240_000);
      let emittedAny = false;
      let inReasoningTag = false;
      let fullText = '';
      let finishReason: string | undefined;

      const emit = (delta: string) => {
        if (!delta) return;
        emittedAny = true;
        fullText += delta;
        onDelta(delta);
      };

      try {
        const res = await fetch(HF_ROUTER_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({
            model,
            messages,
            stream: true,
            max_tokens: budget,
            temperature: opts.temperature ?? 0.6,
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const errBody = await res.text().catch(() => '');
          if (
            (res.status === 400 || res.status === 422) &&
            /max_tokens|context|length|limit|too large/i.test(errBody) &&
            budget !== tokenBudgets[tokenBudgets.length - 1]
          ) {
            continue;
          }
          markHFModelCooldown(model, res.status);
          throw new Error(`HTTP ${res.status} from fallback stream ${model}: ${errBody.slice(0, 200)}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processLine = (rawLine: string) => {
          const line = rawLine.trim();
          if (!line || line.startsWith(':') || !line.startsWith('data:')) return;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') return;

          try {
            const parsed = JSON.parse(payload);
            const choice = parsed?.choices?.[0];
            if (choice?.finish_reason) {
              finishReason = String(choice.finish_reason);
            }
            const deltaObj = choice?.delta;
            const reasoningDelta: string = deltaObj?.reasoning_content ?? '';
            const contentDelta: string = deltaObj?.content ?? '';

            if (reasoningDelta) {
              if (!inReasoningTag) {
                inReasoningTag = true;
                emit('<thinking>\n');
              }
              emit(reasoningDelta);
            }

            if (contentDelta) {
              if (inReasoningTag) {
                inReasoningTag = false;
                emit('\n</thinking>\n\n');
              }
              emit(contentDelta);
            }
          } catch {
            // Skip malformed partial SSE frame
          }
        };

        while (true) {
          // Fast failover before first chunk (22s); generous idle window once streaming (35s)
          const readTimeout = emittedAny ? 35_000 : 22_000;
          const { done, value } = await readWithTimeout(
            reader.read(),
            readTimeout,
            `HF stream ${model}`
          );
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            processLine(rawLine);
          }
        }

        if (buffer.trim()) {
          processLine(buffer);
        }

        if (inReasoningTag) {
          inReasoningTag = false;
          emit('\n</thinking>\n\n');
        }

        if (!fullText.trim()) {
          markHFModelCooldown(model);
          throw new Error(`Empty stream from fallback model ${model}`);
        }

        if (finishReason === 'length') {
          console.warn(`[HF Fallback Stream] Model ${model} hit length cap at max_tokens=${budget}`);
        }

        return { text: fullText, modelUsed: model, finishReason };
      } catch (err: any) {
        lastErr = err instanceof Error ? err : new Error(String(err));
        markHFModelCooldown(model, extractStatusFromError(err));
        console.warn(`[HF Fallback Stream] Model ${model} failed:`, lastErr.message);
        if (emittedAny) {
          if (inReasoningTag) {
            emit('\n</thinking>\n\n');
          }
          // Avoid duplicating streamed content from a second model mid-response
          return { text: fullText, modelUsed: model, finishReason: 'interrupted' };
        }
        break;
      } finally {
        clearTimeout(absoluteTimer);
      }
    }
  }

  throw lastErr || new Error('All fallback streaming models failed.');
}
