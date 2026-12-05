import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { z } from 'zod';
import { estimate, estimateRequestSchema } from './estimate.js';
import { historyStore } from './history.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 12 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return callback(new Error('Format d’image non pris en charge.'));
    callback(null, true);
  },
});

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', aiConfigured: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/estimate', upload.single('image'), async (req, res, next) => {
  try {
    const input = estimateRequestSchema.parse({
      ...req.body,
      ...(req.body.kind ? {} : { kind: 'ask' }),
    });
    if ((input.kind === 'scan' || input.kind === 'menu') && !req.file) {
      return res.status(400).json({ error: { code: 'IMAGE_REQUIRED', message: 'Une image est requise pour analyser le produit ou le menu.' } });
    }
    if (input.kind === 'ask' && (!input.query || input.query.length < 3)) {
      return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'La description doit contenir au moins 3 caractères.' } });
    }
    const output = await estimate(input, req.file ? { mimeType: req.file.mimetype, data: req.file.buffer.toString('base64') } : undefined);
    return res.json(output);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/history', async (_req, res, next) => {
  try { res.json({ items: await historyStore.list() }); } catch (error) { next(error); }
});

app.post('/api/history', async (req, res, next) => {
  try {
    const saved = await historyStore.save(req.body);
    res.status(201).json(saved);
  } catch (error) { next(error); }
});

app.delete('/api/history/:id', async (req, res, next) => {
  try {
    const rows = await historyStore.list();
    if (!rows.some((row) => row.id === req.params.id)) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vérification introuvable.' } });
    await historyStore.remove(req.params.id);
    return res.status(204).end();
  } catch (error) { return next(error); }
});
app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route introuvable.' } });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (errorMessage(err) === 'OPENAI_NOT_CONFIGURED') {
    return res.status(503).json({ error: { code: 'AI_NOT_CONFIGURED', message: 'Le service d’estimation OpenAI n’est pas configuré.' } });
  }
  if (errorMessage(err) === 'PRICE_PREDICTOR_UNAVAILABLE') {
    return res.status(503).json({ error: { code: 'PRICE_PREDICTOR_UNAVAILABLE', message: 'Le prédicteur de prix Python est indisponible.' } });
  }
  if (err instanceof z.ZodError) {
    return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Les données envoyées sont invalides.', details: err.issues.map(({ path, message }) => ({ path, message })) } });
  }
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({ error: { code: tooLarge ? 'IMAGE_TOO_LARGE' : 'INVALID_UPLOAD', message: tooLarge ? 'L’image dépasse la limite de 8 Mo.' : 'Envoi d’image invalide.' } });
  }
  if (errorMessage(err) === 'Format d’image non pris en charge.') {
    return res.status(415).json({ error: { code: 'UNSUPPORTED_IMAGE', message: errorMessage(err) } });
  }
  console.error('Unhandled request error', err);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Une erreur est survenue pendant l’estimation.' } });
});

function errorMessage(error: unknown) { return error instanceof Error ? error.message : ''; }

app.listen(port, '0.0.0.0', () => {
  console.log(`API listening on http://0.0.0.0:${port}`);
});


