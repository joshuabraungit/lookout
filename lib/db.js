import { createClient } from '@supabase/supabase-js';
import { supabaseKey } from './config.js';

let client;
export function db() {
  if (!process.env.SUPABASE_URL || !supabaseKey()) throw new Error('Database: SUPABASE_URL or its key is missing in Vercel. Add them, then redeploy.');
  client ??= createClient(process.env.SUPABASE_URL, supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

// Runs a query and throws on error, so nothing fails without a trace.
export async function q(query) {
  const { data, error } = await query;
  if (error) throw new Error(`Database: ${error.message || error.code || 'no answer'}`);
  return data;
}

export async function getSetting(key, fallback = null) {
  const row = await q(db().from('settings').select('value').eq('key', key).maybeSingle());
  return row ? row.value : fallback;
}
export async function setSetting(key, value) {
  if (value === null || value === undefined) return void await q(db().from('settings').delete().eq('key', key));
  await q(db().from('settings').upsert({ key, value, updated_at: new Date().toISOString() }));
}
export const activeRules = () => q(db().from('rules').select('*').eq('status', 'active').order('id'));
export const activeSignals = () => q(db().from('signals').select('*').eq('active', true).order('id'));
export const activeReps = () => q(db().from('reps').select('*').eq('active', true).order('id'));
