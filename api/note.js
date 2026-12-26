// The full note with all the emails, opened from a private link. No login.
import { sameSecret } from '../lib/config.js';
import { loadNote, noteKey, renderNote } from '../lib/email.js';
import { activeRules, getSetting } from '../lib/db.js';
import { fromAddress, safely } from '../lib/http.js';

export const GET = safely(async (request) => {
  const url = new URL(request.url);
  const id = fromAddress(request, 'id', '/note/');
  const ok = /^\d+$/.test(id) && sameSecret(url.searchParams.get('k'), noteKey(id));
  const loaded = ok ? await loadNote(id) : null;
  if (!loaded) return new Response('That link does not open a note.', { status: 404 });
  const { html } = renderNote({ ...loaded, rules: await activeRules(), style: await getSetting('email_style', 'shapes'), full: true });
  return new Response(html, { headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store',
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
  } });
});
