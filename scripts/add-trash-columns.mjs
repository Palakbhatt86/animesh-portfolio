import 'dotenv/config';
import pg from 'pg';

const { Client } = pg;

async function run() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  try {
    await client.query(`
      ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
      ALTER TABLE public.experience ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
      ALTER TABLE public.skills ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
      ALTER TABLE public.inquiries ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

      CREATE INDEX IF NOT EXISTS idx_projects_active ON public.projects (sort_order, created_at DESC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_experience_active ON public.experience (sort_order, created_at DESC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_skills_active ON public.skills (sort_order, created_at ASC) WHERE deleted_at IS NULL;

      DROP POLICY IF EXISTS "Public read projects" ON public.projects;
      CREATE POLICY "Public read projects" ON public.projects FOR SELECT TO anon, authenticated USING (deleted_at IS NULL);

      DROP POLICY IF EXISTS "Public read experience" ON public.experience;
      CREATE POLICY "Public read experience" ON public.experience FOR SELECT TO anon, authenticated USING (deleted_at IS NULL);

      DROP POLICY IF EXISTS "Public read skills" ON public.skills;
      CREATE POLICY "Public read skills" ON public.skills FOR SELECT TO anon, authenticated USING (deleted_at IS NULL);
    `);
    console.log('Successfully added deleted_at columns and updated RLS policies in Supabase.');
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
