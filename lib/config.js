// Every setting comes from environment variables, so no keys ever live in the code.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const num = (name, fallback) => {
  const n = Number(process.env[name]);
  return process.env[name] && Number.isFinite(n) ? n : fallback;
};

export const config = {
  get model() { return process.env.MODEL || 'claude-sonnet-5-6'; },
  get accountsPerDay() { return num('ACCOUNTS_PER_DAY', 40); },
  get accountCap() { return num('ACCOUNT_CAP', 300); },
  get maxSearchesPerDay() { return num('MAX_SEARCHES_PER_DAY', 200); },
  get alertScore() { return num('ALERT_SCORE', 9); },
  get sendHour() { return Math.min(23, Math.max(0, Math.floor(num('SEND_HOUR', 7)))); },
};

export const FRESH_DAYS = 60;
export const FOOTER = 'Lookout is free and open source, made by Josh Braun. joshbraun.com';

const REQUIRED = ['ANTHROPIC_API_KEY', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'RESEND_API_KEY', 'FROM_EMAIL', 'SETUP_PASSWORD', 'CRON_SECRET'];

// Vercel's Supabase setup may use either name for the same kind of key.
export const supabaseKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const appVersion = () => JSON.parse(readText('package.json')).version;

export function connections() {
  const has = (k) => (k === 'SUPABASE_SECRET_KEY' ? !!supabaseKey() : !!process.env[k]);
  return {
    missing: REQUIRED.filter((k) => !has(k)),
    replies: has('REPLY_DOMAIN') && has('RESEND_WEBHOOK_SECRET'),
    people: has('APOLLO_API_KEY') ? 'Apollo' : peopleMcp() ? 'your MCP connector' : null,
    slack: has('SLACK_WEBHOOK_URL'),
    hubspot: has('HUBSPOT_TOKEN'),
    salesforce: has('SALESFORCE_URL') && has('SALESFORCE_CLIENT_ID') && has('SALESFORCE_CLIENT_SECRET'),
    webhook: has('WEBHOOK_URL'),
  };
}

// A data provider's connector may also be able to send or change things.
// Lookout only ever uses the lookup tools you list by name.
export function peopleMcp() {
  const url = process.env.PEOPLE_MCP_URL;
  const tools = (process.env.PEOPLE_MCP_TOOLS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!url || !tools.length) return null;
  return { url, token: process.env.PEOPLE_MCP_TOKEN || undefined, tools };
}

export function baseUrl() {
  if (process.env.LOOKOUT_URL) return process.env.LOOKOUT_URL.replace(/\/+$/, '');
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return host ? `https://${host}` : 'http://localhost:3000';
}

// One secret (CRON_SECRET) makes a different key for each job, so there's less to copy and paste.
export function derivedKey(purpose) {
  const secret = process.env.CRON_SECRET || '';
  if (secret.length < 24) throw new Error('CRON_SECRET needs to be at least 24 characters.');
  return createHmac('sha256', secret).update(`lookout:${purpose}`).digest('hex');
}

export function sameSecret(a, b) {
  const key = 'lookout-compare';
  const ha = createHmac('sha256', key).update(String(a ?? '')).digest();
  const hb = createHmac('sha256', key).update(String(b ?? '')).digest();
  return !!a && !!b && timingSafeEqual(ha, hb);
}

const cache = new Map();
export function readText(...path) {
  const file = join(process.cwd(), ...path);
  if (!cache.has(file)) cache.set(file, readFileSync(file, 'utf8'));
  return cache.get(file);
}
export function starterPlaybooks() {
  return readdirSync(join(process.cwd(), 'playbooks')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => {
    const text = readText('playbooks', f);
    return { id: f.replace(/\.md$/, ''), title: text.match(/^#\s+(.+)$/m)?.[1] || f, text };
  });
}
