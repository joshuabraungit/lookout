// Runs once a day (see vercel.json). Vercel sends CRON_SECRET along, so nobody else can start it.
import { sameSecret } from '../lib/config.js';
import { ensureDatabase } from '../lib/setup-db.js';
import { bearer, json, safely } from '../lib/http.js';
import { inBackground, planDay, tidyUp, work } from '../lib/jobs.js';

export const GET = safely(async (request) => {
  if (!sameSecret(bearer(request), process.env.CRON_SECRET)) return json({ error: 'Not allowed.' }, 401);
  await ensureDatabase();
  await tidyUp();
  await planDay();
  inBackground(work());
  return json({ ok: true });
});
