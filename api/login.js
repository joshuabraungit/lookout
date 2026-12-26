import { sameSecret } from '../lib/config.js';
import { getSetting, setSetting } from '../lib/db.js';
import { ensureDatabase } from '../lib/setup-db.js';
import { json, safely, sessionCookie, signOutCookie } from '../lib/http.js';

export const POST = safely(async (request) => {
  const { password, sign_out } = await request.json();
  if (sign_out) return json({ ok: true }, 200, { 'set-cookie': signOutCookie });
  const secret = process.env.SETUP_PASSWORD || '';
  if (secret.length < 12) return json({ error: 'SETUP_PASSWORD needs to be at least 12 characters. Change it in Vercel, then redeploy.' }, 500);
  await ensureDatabase();
  const fails = await getSetting('login_fails', { count: 0, since: 0 });
  const recent = Date.now() - fails.since < 15 * 60_000;
  if (recent && fails.count >= 10) return json({ error: 'Too many tries. Give it 15 minutes.' }, 429);
  if (!sameSecret(password, secret)) {
    await setSetting('login_fails', { count: recent ? fails.count + 1 : 1, since: recent ? fails.since : Date.now() });
    return json({ error: "That's not it. The password is SETUP_PASSWORD in Vercel." }, 401);
  }
  await setSetting('login_fails', { count: 0, since: 0 });
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie() });
});
