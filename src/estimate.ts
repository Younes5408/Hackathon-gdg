import { randomUUID } from 'node:crypto';
import OpenAI from 'openai';
import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';

const execFileAsync = promisify(execFile);
const projectRoot = process.cwd();

type PythonPriceResult = {
  error?: string;
  city?: string;
  matched_products?: string[];
  min_price?: number;
  max_price?: number;
  avg_price?: number;
};

async function predictProductPrice(productName: string, city?: string): Promise<PythonPriceResult> {
  const python = process.env.PYTHON_BIN || 'python';
  try {
    const { stdout } = await execFileAsync(
      python,
      [resolve(projectRoot, 'main.py'), '--json', productName, ...(city ? [city] : [])],
      { timeout: 20_000, maxBuffer: 1024 * 1024, encoding: 'utf8' }
    );
    return JSON.parse(stdout) as PythonPriceResult;
  } catch (error) {
    console.error('Python product price predictor failed', error);
    throw new Error('PRICE_PREDICTOR_UNAVAILABLE', { cause: error });
  }
}

export const estimateRequestSchema = z.object({
  kind: z.enum(['scan', 'menu', 'ask', 'taxi']),
  query: z.string().trim().max(1200).optional(),
  cat: z.enum(['hotel', 'restaurant', 'courses', 'taxi', 'activity']).optional(),
  destination: z.string().trim().max(180).optional(),
  taxiType: z.enum(['petit', 'grand']).optional(),
  timeOfDay: z.enum(['jour', 'nuit']).optional(),
  city: z.string().trim().max(120).optional(),
});

const objectIdentificationSchema = {
  name: 'object_identification',
  strict: true,
  schema: {
    type: 'object', additionalProperties: false,
    properties: {
      nature: { type: 'string' },
      name: { type: 'string' },
    },
    required: ['nature', 'name'],
  },
} as const;

const priceEstimateSchema = {
  name: 'price_estimate',
  strict: true,
  schema: {
    type: 'object', additionalProperties: false,
    properties: {
      cat: { type: 'string' }, title: { type: 'string' }, detail: { type: 'string' }, min: { type: 'number' }, max: { type: 'number' }, unit: { type: 'string' },
      asked: { type: ['number', 'null'] }, samples: { type: 'integer' }, why: { type: 'array', items: { type: 'string' } }, tip: { type: 'string' },
      phrase: { type: ['object', 'null'], properties: { darija: { type: 'string' }, fr: { type: 'string' } }, required: ['darija', 'fr'], additionalProperties: false },
      distance: { type: ['string', 'null'] }, duration: { type: ['string', 'null'] },
      dishes: { type: ['array', 'null'], items: { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, min: { type: 'number' }, max: { type: 'number' }, asked: { type: 'number' } }, required: ['name', 'min', 'max', 'asked'] } },
    },
    required: ['cat', 'title', 'detail', 'min', 'max', 'unit', 'asked', 'samples', 'why', 'tip', 'phrase', 'distance', 'duration', 'dishes'],
  },
} as const;

export async function estimate(input: z.infer<typeof estimateRequestSchema>, image?: { mimeType: string; data: string }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_NOT_CONFIGURED');

  const client = new OpenAI({ apiKey });
  const isObjectScan = input.kind === 'scan';
  const instructions = isObjectScan ? [
    'Tu identifies des objets photographiés partout au Maroc. Réponds en français.',
    'Identifie l’objet principal au centre ou le plus visible. Retourne nature, sa catégorie générale, et name, son nom identifiable ou son nom commercial/modèle uniquement si cela est visible ou fiable.',
    'Utilise un nom de produit concis et courant, en français ou en anglais, afin qu’il puisse être recherché dans un catalogue marocain. Si la marque ou le modèle ne peut pas être établi, donne un nom générique précis et ne l’invente pas.',
    'Ne retourne pas de prix et n’effectue aucune comparaison. Cette étape sert uniquement à identifier le produit; son nom sera envoyé au prédicteur de prix.',
  ].join(' ') : [
    'Tu es l’assistant de Juste Prix pour tout le Maroc. Réponds en français et en dirhams marocains (DH).',
    'Si une ville est fournie, adapte ton estimation au contexte de cette ville sans prétendre disposer de relevés locaux vérifiés.',
    'Estime une fourchette indicative à partir de tes connaissances générales, sans prétendre disposer de prix actuels, de relevés locaux ou de comparaisons vérifiées. samples doit toujours valoir 0 car aucune base de prix vérifiée n’est connectée.',
    'Pour une activité, estime le prix dans la ville fournie; si la durée ou le nombre de personnes n’est pas précisé, indique clairement l’hypothèse retenue dans detail.',
    'Si l’image ne permet pas d’identifier le produit ou le menu de façon fiable, explique cette incertitude dans detail et why, et donne la meilleure identification prudente possible.',
    'Pour un menu, renseigne dishes uniquement avec les plats lisibles et leurs prix affichés; n’invente ni plats ni prix affichés. Les prix estimés restent des estimations.',
    'Pour un taxi, utilise le départ, la destination, le type de taxi et le moment de la journée fournis. N’invente pas distance ou durée si tu ne peux pas les déterminer; utilise null.',
    'Dans asked, retourne le prix affiché uniquement s’il est explicitement visible dans l’image ou donné par l’utilisateur; sinon null. Fournis un conseil de négociation concret et une phrase en darija avec traduction française si elle convient, sinon phrase=null.',
  ].join(' ');

  const userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [{ type: 'text', text: JSON.stringify(input) }];
  if (image) userContent.push({ type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.data}`, detail: 'high' } });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    temperature: 0.2,
    response_format: {
      type: 'json_schema',
      json_schema: isObjectScan ? objectIdentificationSchema : priceEstimateSchema,
    },
    messages: [{ role: 'system', content: instructions }, { role: 'user', content: userContent }],
  });
  const content = completion.choices[0]?.message.content;
  if (!content) throw new Error('OpenAI returned an empty estimate');
  const parsed = JSON.parse(content) as Record<string, unknown>;
  if (isObjectScan) {
    const prediction = await predictProductPrice(String(parsed.name ?? ''), input.city);
    const pricePrediction = prediction.error ? null : {
      matchedProducts: prediction.matched_products ?? [],
      region: prediction.city ?? 'All Morocco',
      minPrice: prediction.min_price ?? null,
      maxPrice: prediction.max_price ?? null,
      averagePrice: prediction.avg_price ?? null,
      currency: 'DH',
    };
    return {
      id: randomUUID(),
      kind: 'identification' as const,
      ...parsed,
      pricePrediction,
      pricePredictionError: prediction.error ?? null,
    };
  }
  return { id: randomUUID(), ...parsed, samples: 0 };
}
