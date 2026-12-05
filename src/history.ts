import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const entrySchema = z.object({
  id: z.string(), cat: z.string(), title: z.string(), detail: z.string(), min: z.number(), max: z.number(), unit: z.string(),
  asked: z.number().nullable().optional(), samples: z.number(), why: z.array(z.string()), tip: z.string(),
  phrase: z.object({ darija: z.string(), fr: z.string() }).nullable().optional(),
  distance: z.string().nullable().optional(), duration: z.string().nullable().optional(),
  dishes: z.array(z.object({ name: z.string(), min: z.number(), max: z.number(), asked: z.number() })).nullable().optional(),
  savedAt: z.string().optional(),
});
export type HistoryEntry = z.infer<typeof entrySchema>;

const filePath = path.resolve(process.env.HISTORY_FILE || './data/history.json');
let queue: Promise<unknown> = Promise.resolve();

async function readAll(): Promise<HistoryEntry[]> {
  try {
    return z.array(entrySchema).parse(JSON.parse(await readFile(filePath, 'utf8')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
async function writeAll(rows: HistoryEntry[]) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(rows, null, 2), 'utf8');
}
function serialized<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.then(() => undefined, () => undefined);
  return next;
}
export const historyStore = {
  list: () => serialized(readAll),
  remove: (id: string) => serialized(async () => {
    const rows = await readAll();
    await writeAll(rows.filter((row) => row.id !== id));
  }),
  save: (value: unknown) => serialized(async () => {
    const entry = entrySchema.parse(value);
    const rows = await readAll();
    const saved = { ...entry, savedAt: new Date().toISOString() };
    await writeAll([saved, ...rows.filter((row) => row.id !== entry.id)]);
    return saved;
  }),
};
