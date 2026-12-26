// The worker. It answers right away and keeps going in the background.
import { derivedKey, sameSecret } from '../lib/config.js';
import { bearer, json, safely } from '../lib/http.js';
import { inBackground, work } from '../lib/jobs.js';

export const POST = safely(async (request) => {
  if (!sameSecret(bearer(request), derivedKey('work'))) return json({ error: 'Not allowed.' }, 401);
  inBackground(work());
  return json({ ok: true }, 202);
});
