import 'dotenv/config';
import crypto from 'node:crypto';
import pg from 'pg';

const { Client } = pg;

async function run() {
  const user = String(process.env.ADMIN_USERNAME || '').trim();
  const pass = String(process.env.ADMIN_PASSWORD || '').trim();
  if (!user || !pass) throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env');

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.admin_settings (
        id text PRIMARY KEY,
        username text NOT NULL,
        salt text NOT NULL,
        password_hash text NOT NULL,
        token_secret text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
    `);

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(pass, salt, 32).toString('hex');
    const secret = crypto.randomBytes(32).toString('hex');

    await client.query(
      `INSERT INTO public.admin_settings (id, username, salt, password_hash, token_secret, updated_at)
       VALUES ('primary', $1, $2, $3, $4, now())
       ON CONFLICT (id) DO UPDATE
       SET username = EXCLUDED.username,
           salt = EXCLUDED.salt,
           password_hash = EXCLUDED.password_hash,
           token_secret = EXCLUDED.token_secret,
           updated_at = now()`,
      [user, salt, hash, secret]
    );
    console.log('Seeded public.admin_settings in Supabase successfully.');
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
