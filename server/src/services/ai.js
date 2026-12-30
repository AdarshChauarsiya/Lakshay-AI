import { createHash } from 'node:crypto';
import { env } from '../config/env.js';

const CACHE_TTL = 60 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map(); // key -> { at, value } ; Map keeps insertion order → cheap LRU
const cacheGet = (key) => {
  const hit = cache.get(key);
  if (!hit || Date.now() - hit.at > CACHE_TTL) return cache.delete(key) && undefined;
  cache.delete(key);
  cache.set(key, hit); // refresh recency
  return hit.value;
};
const cacheSet = (key, value) => {
  cache.set(key, { at: Date.now(), value });
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
};

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const aiEnabled = () => Boolean(env.groqKey);

async function callGroq(messages, { json = false, temperature = 0.3, maxTokens = 2048, timeoutMs = 45000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${env.groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.groqModel,
        messages,
        temperature,
        max_tokens: maxTokens,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Groq ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask the model for JSON and validate it with a zod schema.
 * Returns null (never throws) when AI is disabled or the response is unusable,
 * so callers can fall back to rule-based output.
 */
export async function aiJSON({ system, user, schema, temperature = 0.3, maxTokens = 2048, cacheable = true }) {
  if (!aiEnabled()) return null;
  const key = cacheable && createHash('sha256').update(`${env.groqModel}|${temperature}|${system}|${user}`).digest('hex');
  const cached = key && cacheGet(key);
  if (cached) return structuredClone(cached);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const content = await callGroq(
        [
          { role: 'system', content: `${system}\nRespond ONLY with a valid JSON object. No markdown, no commentary.` },
          { role: 'user', content: user },
        ],
        { json: true, temperature, maxTokens },
      );
      const parsed = JSON.parse(content);
      const result = schema.safeParse(parsed);
      if (result.success) {
        if (key) cacheSet(key, result.data);
        return structuredClone(result.data);
      }
      console.warn('[ai] schema validation failed:', result.error.issues.slice(0, 3));
    } catch (err) {
      console.warn('[ai] request failed:', err.message);
    }
  }
  return null;
}

/** Free-form chat completion. Returns null when AI is unavailable. */
export async function aiChat(messages, opts = {}) {
  if (!aiEnabled()) return null;
  try {
    return await callGroq(messages, { temperature: 0.5, maxTokens: 1200, ...opts });
  } catch (err) {
    console.warn('[ai] chat failed:', err.message);
    return null;
  }
}
