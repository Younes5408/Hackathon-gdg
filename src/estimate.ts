import { randomUUID } from 'node:crypto';
import OpenAI from 'openai';
import { z } from 'zod';

export const estimateRequestSchema = z.object({
  kind: z.enum(['scan', 'menu', 'ask', 'taxi']),
  query: z.string().trim().max(1200).optional(),
  cat: z.enum(['hotel', 'restaurant', 'courses', 'taxi']).optional(),
  destination: z.string().trim().max(180).optional(),
  taxiType: z.enum(['petit', 'grand']).optional(),
  timeOfDay: z.enum(['jour', 'nuit']).optional(),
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
    'Retourne uniquement deux informations : nature, la catégorie générale de l’objet; name, son nom identifiable, sa marque ou son modèle seulement si ces éléments sont visibles ou reconnaissables avec fiabilité.',
    'Identifie l’objet principal au centre ou le plus visible. Si la marque ou le modèle ne peut pas être établi, donne un nom générique précis et indique dans name que la marque ou le modèle n’est pas identifiable.',
    'N’ajoute aucun prix, estimation, comparaison, conseil, commentaire ou détail qui ne soit pas visible. N’invente rien.',
  ].join(' ') : [
    'Tu es l’assistant de Juste Prix pour tout le Maroc. Réponds en français et en dirhams marocains (DH).',
    'Estime une fourchette indicative à partir de tes connaissances générales, sans prétendre disposer de prix actuels, de relevés locaux ou de comparaisons vérifiées. samples doit toujours valoir 0 car aucune base de prix vérifiée n’est connectée.',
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
  if (isObjectScan) return { id: randomUUID(), kind: 'identification' as const, ...parsed };
  return { id: randomUUID(), ...parsed, samples: 0 };
}
