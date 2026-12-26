// Resend calls this in two moments: when a rep replies, and when a note lands in their inbox.
import { verifyWebhook } from '../lib/email.js';
import { json, safely } from '../lib/http.js';
import { add, inBackground, work } from '../lib/jobs.js';
import { db, q } from '../lib/db.js';

export const POST = safely(async (request) => {
  const raw = await request.text();
  if (!verifyWebhook(raw, request.headers, process.env.RESEND_WEBHOOK_SECRET)) return json({ error: 'Not allowed.' }, 401);
  const event = JSON.parse(raw);

  if (event.type === 'email.received') {
    // Each rep has a private reply address. The address and the sender both have to match.
    const to = [event.data.to, event.data.received_for].flat().filter(Boolean).map((s) => String(s).toLowerCase());
    const token = to.map((a) => a.match(/reply\+([a-f0-9]{32})@/)?.[1]).find(Boolean);
    const rep = token && await q(db().from('reps').select('id,email').eq('reply_token', token).eq('active', true).maybeSingle());
    const from = String(event.data.from || '').toLowerCase().match(/[^\s<>]+@[^\s<>]+/)?.[0];
    if (!rep || from !== rep.email) return json({ ok: true, ignored: true });
    await add('reply', { email_id: event.data.email_id, rep_id: rep.id }, { dedupe: `reply:${event.data.email_id}`, priority: 0 });
  } else if (event.type !== 'email.delivered') return json({ ok: true, ignored: true });

  inBackground(work());
  return json({ ok: true });
});
