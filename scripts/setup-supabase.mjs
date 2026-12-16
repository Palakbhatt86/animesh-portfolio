import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || 'nkknhfnptkafnlpneajw';
const DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD || '';
const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'animesh media';

const POOLER_REGIONS = [
  'ap-south-1',
  'ap-southeast-1',
  'us-east-1',
  'us-west-1',
  'eu-central-1',
  'eu-west-1',
  'eu-west-2',
  'ap-northeast-1',
  'us-east-2',
  'sa-east-1',
  'ap-southeast-2',
  'ca-central-1'
];

async function findWorkingConnection() {
  const encodedPw = encodeURIComponent(DB_PASSWORD);
  const candidates = [];

  if (process.env.DATABASE_URL) {
    candidates.push({ label: 'env DATABASE_URL', url: process.env.DATABASE_URL });
  }
  candidates.push({
    label: `direct db.${PROJECT_REF}.supabase.co`,
    url: `postgresql://postgres:${encodedPw}@db.${PROJECT_REF}.supabase.co:5432/postgres`
  });

  for (const region of POOLER_REGIONS) {
    candidates.push({
      label: `pooler ${region} (session 5432)`,
      url: `postgresql://postgres.${PROJECT_REF}:${encodedPw}@aws-0-${region}.pooler.supabase.com:5432/postgres`
    });
    candidates.push({
      label: `pooler aws-1-${region} (session 5432)`,
      url: `postgresql://postgres.${PROJECT_REF}:${encodedPw}@aws-1-${region}.pooler.supabase.com:5432/postgres`
    });
  }

  for (const cand of candidates) {
    const client = new Client({
      connectionString: cand.url,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 4500
    });
    try {
      await client.connect();
      await client.query('SELECT 1');
      console.log(`Connected via ${cand.label}`);
      return { client, url: cand.url };
    } catch (err) {
      try {
        await client.end();
      } catch {}
      // Continue trying next candidate
    }
  }
  throw new Error('Could not connect to Supabase Postgres via direct host or any pooler region.');
}

const SEED_EXPERIENCE = [
  {
    id: 'exp-1',
    role: 'Senior Motion Graphic Designer',
    company: 'Purple Fox Leisure Pvt. Ltd.',
    period: 'Dec 2025 – Present',
    sort_order: 1,
    bullets: [
      'Creating promotional videos, motion graphics, and digital marketing creatives for 8+ brands.',
      'Developing engaging visual content for social media and brand promotions.',
      'Producing AI-powered images, videos, and creative campaigns.',
      'Managing multiple brand requirements while maintaining visual consistency.'
    ]
  },
  {
    id: 'exp-2',
    role: 'Motion Graphic Designer',
    company: 'The Crimson Cape',
    period: 'May 2025 – Dec 2025',
    sort_order: 2,
    bullets: [
      'Created promotional videos, motion graphics, and social media content.',
      'Worked on brand identity, product promotions, and marketing creatives.',
      'Developed visual content for digital brand communication.'
    ]
  },
  {
    id: 'exp-3',
    role: 'Graphic Designer',
    company: 'Cosmus Lifestyle Pvt. Ltd.',
    period: 'April 2023 – May 2025',
    sort_order: 3,
    bullets: [
      'Designed website banners, social media creatives, and promotional materials.',
      'Handled product photo retouching, image editing, and colour correction.',
      'Created product catalogues, A+ content, and marketing banners.'
    ]
  }
];

const SEED_SKILLS = [
  { id: 'sk-1', name: 'Motion Graphics & Animation', category: 'CORE SKILLS', level: 'Expert', sort_order: 1 },
  { id: 'sk-2', name: 'Graphic Design & Branding', category: 'CORE SKILLS', level: 'Expert', sort_order: 2 },
  { id: 'sk-3', name: 'Video Editing & Compositing', category: 'CORE SKILLS', level: 'Expert', sort_order: 3 },
  { id: 'sk-4', name: 'Social Media Creatives', category: 'CORE SKILLS', level: 'Expert', sort_order: 4 },
  { id: 'sk-5', name: 'Promotional Video Production', category: 'CORE SKILLS', level: 'Expert', sort_order: 5 },
  { id: 'sk-6', name: 'AI-Powered Content Creation', category: 'CORE SKILLS', level: 'Advanced', sort_order: 6 },
  { id: 'sk-7', name: 'Visual Storytelling', category: 'CORE SKILLS', level: 'Expert', sort_order: 7 },
  { id: 'sk-8', name: 'Photo Retouching & Image Editing', category: 'CORE SKILLS', level: 'Expert', sort_order: 8 },
  { id: 'sk-9', name: 'Social Media Design', category: 'CORE SKILLS', level: 'Expert', sort_order: 9 },
  { id: 'sk-10', name: 'Print Design', category: 'CORE SKILLS', level: 'Advanced', sort_order: 10 },
  { id: 'sk-11', name: 'Adobe Premiere Pro', category: 'SOFTWARE SKILLS', level: 'Expert', sort_order: 11 },
  { id: 'sk-12', name: 'Adobe After Effects', category: 'SOFTWARE SKILLS', level: 'Expert', sort_order: 12 },
  { id: 'sk-13', name: 'Adobe Photoshop', category: 'SOFTWARE SKILLS', level: 'Expert', sort_order: 13 },
  { id: 'sk-14', name: 'Adobe Illustrator', category: 'SOFTWARE SKILLS', level: 'Advanced', sort_order: 14 }
];

async function run() {
  const { client, url } = await findWorkingConnection();

  try {
    // 1. Create tables with clean Postgres types & indexes
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.projects (
        id text PRIMARY KEY,
        slug text UNIQUE NOT NULL,
        title text NOT NULL,
        category text NOT NULL DEFAULT 'MOTION GRAPHICS',
        client text NOT NULL DEFAULT '',
        year text NOT NULL DEFAULT '',
        description text NOT NULL DEFAULT '',
        accent text NOT NULL DEFAULT '#ff3831',
        tiles jsonb NOT NULL DEFAULT '[]'::jsonb,
        sort_order integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_projects_sort ON public.projects (sort_order ASC, created_at DESC);

      CREATE TABLE IF NOT EXISTS public.experience (
        id text PRIMARY KEY,
        role text NOT NULL,
        company text NOT NULL,
        period text NOT NULL,
        bullets jsonb NOT NULL DEFAULT '[]'::jsonb,
        sort_order integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_experience_sort ON public.experience (sort_order ASC, created_at DESC);

      CREATE TABLE IF NOT EXISTS public.skills (
        id text PRIMARY KEY,
        name text NOT NULL,
        category text NOT NULL DEFAULT 'CORE SKILLS',
        level text NOT NULL DEFAULT 'Expert',
        sort_order integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_skills_sort ON public.skills (sort_order ASC, created_at ASC);

      CREATE TABLE IF NOT EXISTS public.inquiries (
        id text PRIMARY KEY,
        name text NOT NULL,
        email text NOT NULL,
        company text NOT NULL DEFAULT '',
        phone text NOT NULL DEFAULT '',
        budget text NOT NULL DEFAULT '',
        message text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_inquiries_created ON public.inquiries (created_at DESC);
    `);

    // 2. Enable RLS & explicit grants/policies (following Supabase security best practices)
    await client.query(`
      ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

      GRANT SELECT ON public.projects, public.experience, public.skills TO anon, authenticated;
      GRANT INSERT ON public.inquiries TO anon, authenticated;

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'Public read projects') THEN
          CREATE POLICY "Public read projects" ON public.projects FOR SELECT TO anon, authenticated USING (true);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'experience' AND policyname = 'Public read experience') THEN
          CREATE POLICY "Public read experience" ON public.experience FOR SELECT TO anon, authenticated USING (true);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'skills' AND policyname = 'Public read skills') THEN
          CREATE POLICY "Public read skills" ON public.skills FOR SELECT TO anon, authenticated USING (true);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'inquiries' AND policyname = 'Public insert inquiries') THEN
          CREATE POLICY "Public insert inquiries" ON public.inquiries FOR INSERT TO anon, authenticated WITH CHECK (true);
        END IF;
      END $$;
    `);

    // 3. Ensure Storage bucket 'animesh media' exists & is public with read/write policies
    await client.query(
      `
      INSERT INTO storage.buckets (id, name, public)
      VALUES ($1, $1, true)
      ON CONFLICT (id) DO UPDATE SET public = true;
      `,
      [BUCKET_NAME]
    );

    await client.query(
      `
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read animesh media') THEN
          CREATE POLICY "Public read animesh media" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = '${BUCKET_NAME.replace(/'/g, "''")}');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Upload animesh media') THEN
          CREATE POLICY "Upload animesh media" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = '${BUCKET_NAME.replace(/'/g, "''")}');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Update animesh media') THEN
          CREATE POLICY "Update animesh media" ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = '${BUCKET_NAME.replace(/'/g, "''")}') WITH CHECK (bucket_id = '${BUCKET_NAME.replace(/'/g, "''")}');
        END IF;
      END $$;
      `
    );

    // 4. Seed EXPERIENCE (3 roles) — idempotent
    for (const exp of SEED_EXPERIENCE) {
      await client.query(
        `
        INSERT INTO public.experience (id, role, company, period, bullets, sort_order)
        VALUES ($1, $2, $3, $4, $5::jsonb, $6)
        ON CONFLICT (id) DO NOTHING;
        `,
        [exp.id, exp.role, exp.company, exp.period, JSON.stringify(exp.bullets), exp.sort_order]
      );
    }

    // 5. Seed SKILLS (14 skills) — idempotent
    for (const sk of SEED_SKILLS) {
      await client.query(
        `
        INSERT INTO public.skills (id, name, category, level, sort_order)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (id) DO NOTHING;
        `,
        [sk.id, sk.name, sk.category, sk.level, sk.sort_order]
      );
    }

    // Notice: public.projects is intentionally left EMPTY (0 rows) per user request!

    // 6. Verify row counts
    const counts = await client.query(`
      SELECT
        (SELECT count(*)::int FROM public.projects) AS projects,
        (SELECT count(*)::int FROM public.experience) AS experience,
        (SELECT count(*)::int FROM public.skills) AS skills,
        (SELECT count(*)::int FROM public.inquiries) AS inquiries;
    `);
    console.log('Verified Supabase table counts:', counts.rows[0]);

    // Persist discovered DATABASE_URL to .env if not already set
    const envPath = path.join(ROOT_DIR, '.env');
    let envText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';
    if (!envText.includes('DATABASE_URL=')) {
      envText = envText.trimEnd() + `\nDATABASE_URL=${url}\n`;
      fs.writeFileSync(envPath, envText, 'utf-8');
      console.log('Saved DATABASE_URL to .env');
    }
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('Supabase setup failed:', err.message);
  process.exit(1);
});
