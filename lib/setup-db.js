// Builds the database tables, so nobody has to paste SQL. Runs the first time someone signs in, and again after an update.
// It needs POSTGRES_URL_NON_POOLING or POSTGRES_URL, which Vercel adds when it creates the database.
import { createHash } from 'node:crypto';
import pg from 'pg';
import { readText } from './config.js';
import { getSetting, setSetting } from './db.js';

const version = () => createHash('sha256').update(readText('supabase', 'schema.sql')).digest('hex').slice(0, 16);
const missing = (err) => /schema cache|does not exist|could not find the (table|function)/i.test(err.message);
let ready = false;

export async function ensureDatabase() {
  if (ready) return;
  const want = version();
  let have = null, noTables = false;
  try { have = await getSetting('schema_version'); } catch (err) {
    if (!missing(err)) throw err;
    noTables = true;
  }
  if (have === want) { ready = true; return; }

  const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!url) {
    if (noTables) throw new Error('That database has no tables yet. In the setup guide, see "Set up the database by hand."');
    ready = true; // set up by hand, and it works
    return;
  }
  const at = new URL(url);
  for (const k of ['sslmode', 'supa', 'pgbouncer']) at.searchParams.delete(k);
  const local = ['localhost', '127.0.0.1'].includes(at.hostname);
  // Supabase signs its own certificate, so this encrypts without checking it against the public list (the same as sslmode=require).
  const client = new pg.Client({ connectionString: at.toString(), ssl: local ? false : { rejectUnauthorized: false }, connectionTimeoutMillis: 15_000 });
  try {
    await client.connect();
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(20261225)'); // two people signing in at once still only builds it once
    await client.query(readText('supabase', 'schema.sql'));
    await client.query('commit');
  } catch (err) {
    throw new Error(`Database: couldn't build the tables. ${err.message}`);
  } finally { await client.end().catch(() => {}); }

  // The data API takes a moment to notice new tables, so keep trying for up to 15 seconds.
  for (let i = 0; ; i++) {
    try { await setSetting('schema_version', want); break; } catch (err) {
      if (i >= 30) throw err; // it can answer oddly for a second or two while it reloads
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  ready = true;
}
