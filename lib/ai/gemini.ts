import "server-only";
import { z } from "zod";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_FALLBACK_MODEL = "gemini-3.1-flash-lite";
/** Free-tier models are sometimes overloaded (503). After this many tries the second model is used. */
const ATTEMPTS_ON_PRIMARY = 3;
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_ATTEMPTS = 5;
const BASE_RETRY_DELAY_MS = 3_000;
/** Rate limited or overloaded: worth waiting and trying again. */
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

const responseShape = z.object({
  candidates: z
    .array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }) }))
    .min(1),
});

export interface JsonRequest {
  system: string;
  user: string;
  /** Gemini response schema, so the reply always has the expected fields. */
  schema: Record<string, unknown>;
}

export const modelName = () => process.env.GEMINI_MODEL || DEFAULT_MODEL;
const fallbackModelName = () => process.env.GEMINI_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Call {
  request: JsonRequest;
  apiKey: string;
  model: string;
}

async function callOnce({ request, apiKey, model }: Call): Promise<{ ok: true; text: string } | { ok: false; status: number }> {
  const response = await fetch(`${API_BASE}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: [{ role: "user", parts: [{ text: request.user }] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: request.schema },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) return { ok: false, status: response.status };
  const parsed = responseShape.parse(await response.json());
  const text = parsed.candidates[0].content.parts.map((part) => part.text ?? "").join("");
  return { ok: true, text };
}

/**
 * Asks the model for JSON. The caller validates the JSON with its own Zod
 * schema; nothing the model returns is trusted until then.
 */
export async function generateJson(request: JsonRequest): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set. Add it to .env.local.");

  let lastStatus = 0;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const model = attempt <= ATTEMPTS_ON_PRIMARY ? modelName() : fallbackModelName();
    const result = await callOnce({ request, apiKey, model });
    if (result.ok) return JSON.parse(result.text);
    lastStatus = result.status;
    if (!RETRYABLE_STATUS.has(result.status)) break;
    await wait(BASE_RETRY_DELAY_MS * 2 ** (attempt - 1));
  }
  throw new Error(`The AI model answered with status ${lastStatus}.`);
}
