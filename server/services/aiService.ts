import { GoogleGenAI } from '@google/genai';
import { UpstreamApiError } from './openMeteoService';

const GEMINI_MODEL = 'gemini-helium';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}

export interface AiExplainRequest {
  mode: 'single' | 'comparison';
  location_label?: string;
  data: Record<string, unknown>;
}

const SYSTEM_INSTRUCTION = `You are a concise environmental-data explainer for AirPulse.
Rules:
1. Only summarize and explain the exact validated JSON metrics supplied in the prompt.
2. NEVER calculate or alter AQI numbers, NEVER invent missing pollutant values (if a value is null, say it is unavailable), and NEVER substitute one AQI standard for another.
3. If explaining cigarette equivalence, state clearly that it is an approximate educational PM2.5 comparison (Berkeley Earth rule of thumb) and NOT medically equivalent to smoking tobacco.
4. Distinguish clearly between model-based estimates (Open-Meteo / CAMS) and official ground-station readings.
5. Do NOT provide medical diagnoses or claim certainty about an individual's personal health.
6. Write 3–5 clear, plain-language sentences (no markdown headers, no code blocks, no bullet overload).`;

export async function generateAirQualityExplanation(
  payload: AiExplainRequest,
): Promise<{ explanation: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new UpstreamApiError(
      'AI plain-language summaries are currently unavailable (optional GEMINI_API_KEY is not configured).',
      503,
      'gemini_not_configured',
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const promptText =
    payload.mode === 'comparison'
      ? `Summarize this air-quality comparison across locations in plain language:\n${JSON.stringify(payload.data)}`
      : `Explain the current air-quality snapshot for ${payload.location_label || 'the selected location'} in plain language:\n${JSON.stringify(payload.data)}`;

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: promptText,
      system_instruction: SYSTEM_INSTRUCTION,
      store: false,
    });

    const text = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
    if (!text) {
      throw new UpstreamApiError(
        'The AI explainer returned an empty response. Please try again.',
        502,
        'empty_ai_response',
      );
    }

    return { explanation: text, model: GEMINI_MODEL };
  } catch (err) {
    if (err instanceof UpstreamApiError) throw err;
    throw new UpstreamApiError(
      'Unable to generate an explanation right now. All core air-quality data remains available.',
      502,
      'ai_service_error',
    );
  }
}
