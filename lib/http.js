import { createHmac } from 'node:crypto';
import { derivedKey, sameSecret } from './config.js';

export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

// Wraps a handler so an error comes back as a plain sentence, and details stay in the logs.
export const safely = (fn) => async (request) => {
  try { return await fn(request); } catch (err) {
    console.error('[lookout]', err);
    const friendly = /^(Database|Claude|Resend|Apollo|Could not|CRON_SECRET|That|No )/.test(err.message);
    return json({ error: friendly ? err.message : 'Something went wrong. The details are in your Vercel logs.' }, 500);
  }
};
export const bearer = (request) => (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

const COOKIE = 'lookout';
const WEEK = 7 * 86_400;
// Changing the password signs everyone out, because it's part of the signature.
const sign = (exp) => createHmac('sha256', derivedKey('session')).update(`${exp}:${process.env.SETUP_PASSWORD}`).digest('hex');
export function sessionCookie(now = Date.now()) {
  const exp = Math.floor(now / 1000) + WEEK;
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${WEEK}`;
}
export function signedIn(request, now = Date.now()) {
  const value = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [exp, sig] = (value || '').split('.');
  return !!exp && Number(exp) * 1000 > now && sameSecret(sig, sign(exp));
}
export const signOutCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

// A value from ?name=... or from the end of a pretty address like /note/12, whichever one the host passes along.
export function fromAddress(request, name, prefix) {
  const url = new URL(request.url);
  const tail = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length).split('/')[0] : '';
  return url.searchParams.get(name) || decodeURIComponent(tail);
}
