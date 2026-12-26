// A small API for any other tool. Send "Authorization: Bearer <api key from your setup page>".
//   GET  /api/v1                       this week's picks, for everyone
//   GET  /api/v1?rep=sam@acme.com      this week's picks for one rep
//   POST /api/v1 {"accounts":[{"name","domain","owner","notes"}]}   accounts to watch
import { cleanDomain, saveAccounts } from '../lib/accounts.js';
import { derivedKey, sameSecret } from '../lib/config.js';
import { bearer, json, safely } from '../lib/http.js';
import { latestPicks } from '../lib/team.js';

const allowed = (request) => sameSecret(bearer(request), derivedKey('api'));

export const GET = safely(async (request) => {
  if (!allowed(request)) return json({ error: 'Not allowed.' }, 401);
  return json({ reps: await latestPicks(new URL(request.url).searchParams.get('rep')) });
});

export const POST = safely(async (request) => {
  if (!allowed(request)) return json({ error: 'Not allowed.' }, 401);
  const { accounts } = await request.json();
  if (!Array.isArray(accounts)) return json({ error: 'Send {"accounts": [...]}' }, 400);
  const clean = accounts.slice(0, 1000).filter((a) => a && a.name && cleanDomain(a.domain)).map((a) => ({ name: String(a.name).slice(0, 200), domain: a.domain, owner: String(a.owner || '').toLowerCase(), industry: String(a.industry || '').slice(0, 200), notes: String(a.notes || '').slice(0, 1000) }));
  return json(await saveAccounts(clean));
});
