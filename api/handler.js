import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';

const { Pool } = pg;
let ROOT_DIR = process.cwd();
try {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  ROOT_DIR = path.resolve(__dirname, '..');
} catch {
  ROOT_DIR = process.cwd();
}
const DATA_PATH = path.join(ROOT_DIR, 'data', 'portfolio.json');
const ADMIN_PATH = path.join(ROOT_DIR, 'data', 'admin.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'public', 'uploads');

function getEnvAdminCreds() {
  return {
    username: String(process.env.ADMIN_USERNAME || '').trim(),
    password: String(process.env.ADMIN_PASSWORD || '').trim()
  };
}

function getStorageBucket() {
  return String(process.env.SUPABASE_STORAGE_BUCKET || 'media').trim();
}

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const ref = process.env.SUPABASE_PROJECT_REF;
  const pw = process.env.SUPABASE_DB_PASSWORD;
  if (ref && pw) {
    return `postgresql://postgres.${ref}:${encodeURIComponent(pw)}@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`;
  }
  return '';
}

let cachedPool = null;
function getPool() {
  if (cachedPool) return cachedPool;
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return null;
  cachedPool = new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    max: 4,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 6000
  });
  cachedPool.on('error', (err) => {
    console.warn('Postgres pool idle connection reset:', err?.message || err);
  });
  return cachedPool;
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return url && key ? createClient(url, key) : null;
}

function ensureDirs() {
  if (!fs.existsSync(path.dirname(DATA_PATH))) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

async function readAdminConfig(pool) {
  if (pool) {
    try {
      const res = await pool.query(
        'SELECT username, salt, password_hash AS "passwordHash", token_secret AS "tokenSecret" FROM public.admin_settings WHERE id = $1',
        ['primary']
      );
      if (res.rows.length > 0) {
        return res.rows[0];
      }
    } catch {
      // Table may not exist yet or pool unavailable — fall back to env/file
    }
  }

  const { username, password } = getEnvAdminCreds();
  const deterministicSecret = crypto
    .createHash('sha256')
    .update(`${username}:${password}:${process.env.SUPABASE_DB_PASSWORD || 'secret'}`)
    .digest('hex');

  try {
    if (fs.existsSync(ADMIN_PATH)) {
      return JSON.parse(fs.readFileSync(ADMIN_PATH, 'utf-8'));
    }
  } catch {
    // Ignore read errors on serverless
  }

  const salt = crypto.createHash('sha256').update(username || 'admin').digest('hex').slice(0, 32);
  const config = {
    username,
    salt,
    passwordHash: hashPassword(password, salt),
    tokenSecret: deterministicSecret
  };

  try {
    ensureDirs();
    fs.writeFileSync(ADMIN_PATH, JSON.stringify(config, null, 2), 'utf-8');
  } catch {
    // Read-only serverless filesystem
  }
  return config;
}

async function writeAdminConfig(config, pool) {
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO public.admin_settings (id, username, salt, password_hash, token_secret, updated_at)
         VALUES ('primary', $1, $2, $3, $4, now())
         ON CONFLICT (id) DO UPDATE
         SET username = EXCLUDED.username, salt = EXCLUDED.salt, password_hash = EXCLUDED.password_hash, token_secret = EXCLUDED.token_secret, updated_at = now()`,
        [config.username, config.salt, config.passwordHash, config.tokenSecret]
      );
    } catch {
      // Ignore if table unavailable
    }
  }
  try {
    ensureDirs();
    fs.writeFileSync(ADMIN_PATH, JSON.stringify(config, null, 2), 'utf-8');
  } catch {
    // Read-only serverless filesystem
  }
}

function signToken(username, secret) {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    return parsed.exp > Date.now();
  } catch {
    return false;
  }
}

async function isAuthorized(req, pool) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return false;
  const cfg = await readAdminConfig(pool);
  return verifyToken(token, cfg.tokenSecret);
}

const DEFAULT_PROFILE = {
  firstName: 'Animesh',
  lastName: 'Kumar',
  role: 'Motion & Graphic Designer',
  taglineLeft: 'Motion + Graphic + Video + AI',
  taglineRight: 'Creative Visual Designer',
  aboutHeading: 'ANIMESH KUMAR',
  aboutParagraphs: [
    'Creative Motion Graphics & Graphic Designer with 4+ years of experience in motion design, graphic design, video editing, and visual communication.',
    'Experienced in creating engaging promotional videos, brand identities, social media creatives, marketing campaigns, and AI-powered visual content for 8+ ambitious brands.',
    'Combining kinetic storytelling in After Effects and Premiere Pro with sharp brand direction in Photoshop and Illustrator to build visuals that stop the scroll.'
  ],
  phone: '+91 9123179752',
  email: 'animesh913513@gmail.com',
  behance: 'https://www.behance.net/animeshk',
  behanceDisplay: 'www.behance.net/animeshk',
  location: 'Mumbai, India',
  projectScopes: [
    'Motion Graphics & Promotional Reels',
    'Video Editing & Post-Production',
    'Brand Identity & Social Media Creatives',
    'AI-Powered Visual Campaign',
    'Product Retouching & Catalogues',
    'Full Retainer / Ongoing Collaboration'
  ],
  tickerItems: [
    'SENIOR MOTION GRAPHIC DESIGNER AT PURPLE FOX LEISURE',
    '4+ YEARS IN MOTION DESIGN & VISUAL COMMUNICATION',
    '8+ BRANDS SCALED WITH PROMOTIONAL VIDEOS & MOTION GRAPHICS',
    'AI-POWERED CREATIVE CAMPAIGNS & VISUAL STORYTELLING',
    'AFTER EFFECTS • PREMIERE PRO • PHOTOSHOP • ILLUSTRATOR',
    'VFX COMPOSITING & EDITING — ARENA ANIMATION MUMBAI',
    'OPEN FOR BRAND CAMPAIGNS & MOTION COLLABORATIONS'
  ]
};

const DEFAULT_EDUCATION = [
  {
    id: 'edu-1',
    degree: 'VFX Compositing & Editing',
    institution: 'Arena Animation Institute, Andheri West (Mumbai)',
    period: '2022 – 2024'
  },
  {
    id: 'edu-2',
    degree: 'Bachelor of Commerce',
    institution: 'Yashwantrao Chavan Maharashtra Open University',
    period: '2018 – 2022'
  }
];

function readStaticProfile() {
  try {
    if (fs.existsSync(DATA_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
      if (raw && raw.profile) {
        return { profile: raw.profile, education: raw.education || DEFAULT_EDUCATION };
      }
    }
  } catch {
    // Fallback to embedded profile on serverless platforms (Netlify)
  }
  return { profile: DEFAULT_PROFILE, education: DEFAULT_EDUCATION };
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return Promise.resolve(req.body);
    }
    const text = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : String(req.body);
    if (!text) return Promise.resolve({});
    try {
      return Promise.resolve(JSON.parse(text));
    } catch {
      return Promise.reject(new Error('Invalid JSON body'));
    }
  }
  if (typeof req.rawBody === 'string') {
    if (!req.rawBody) return Promise.resolve({});
    try {
      return Promise.resolve(JSON.parse(req.rawBody));
    } catch {
      return Promise.reject(new Error('Invalid JSON body'));
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    const MAX_BYTES = 80 * 1024 * 1024; // up to 80 MB for motion videos & high-res images
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function slugify(str) {
  return (
    String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `project-${Date.now()}`
  );
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const method = req.method || 'GET';
  const pool = getPool();
  const supabase = getSupabaseClient();

  try {
    // Safe health diagnostics (booleans only, never exposes secrets)
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        hasDbUrl: Boolean(getDatabaseUrl()),
        hasSupabaseUrl: Boolean(process.env.SUPABASE_URL),
        hasSupabaseKey: Boolean(process.env.SUPABASE_PUBLISHABLE_KEY),
        hasAdminEnv: Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD)
      });
    }

    // Public GET portfolio (live from Supabase Postgres, with automatic Supabase HTTPS REST fallback)
    if (pathname === '/api/portfolio' && method === 'GET') {
      const { profile, education } = readStaticProfile();
      const authed = await isAuthorized(req, pool);

      if (pool) {
        try {
          const [siteRes, projRes, expRes, skillsRes, inqRes, trashProj, trashExp, trashSkills, trashInq] = await Promise.all([
            pool.query('SELECT profile, education FROM public.site_settings WHERE id = $1', ['primary']).catch(() => ({ rows: [] })),
            pool.query('SELECT id, slug, title, category, client, year, description, accent, tiles FROM public.projects WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at DESC'),
            pool.query('SELECT id, role, company, period, bullets FROM public.experience WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at DESC'),
            pool.query('SELECT id, name, category, level FROM public.skills WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC'),
            authed
              ? pool.query('SELECT id, name, email, company, phone, budget, message, created_at AS "createdAt" FROM public.inquiries WHERE deleted_at IS NULL ORDER BY created_at DESC')
              : Promise.resolve({ rows: [] }),
            authed
              ? pool.query('SELECT id, slug, title, category, client, year, deleted_at AS "deletedAt" FROM public.projects WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')
              : Promise.resolve({ rows: [] }),
            authed
              ? pool.query('SELECT id, role, company, period, deleted_at AS "deletedAt" FROM public.experience WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')
              : Promise.resolve({ rows: [] }),
            authed
              ? pool.query('SELECT id, name, category, level, deleted_at AS "deletedAt" FROM public.skills WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')
              : Promise.resolve({ rows: [] }),
            authed
              ? pool.query('SELECT id, name, email, company, budget, deleted_at AS "deletedAt" FROM public.inquiries WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')
              : Promise.resolve({ rows: [] })
          ]);

          const dbSite = siteRes.rows?.[0];
          const liveProfile = dbSite?.profile ? { ...profile, ...dbSite.profile } : profile;
          const liveEducation = Array.isArray(dbSite?.education) && dbSite.education.length > 0 ? dbSite.education : education;

          return sendJson(res, 200, {
            profile: liveProfile,
            education: liveEducation,
            projects: projRes.rows,
            experience: expRes.rows,
            skills: skillsRes.rows,
            inquiries: inqRes.rows,
            trash: {
              projects: trashProj.rows,
              experience: trashExp.rows,
              skills: trashSkills.rows,
              inquiries: trashInq.rows
            }
          });
        } catch (pgErr) {
          console.warn('Postgres query failed on GET /api/portfolio, trying Supabase REST:', pgErr.message);
        }
      }

      if (supabase) {
        const [site, p, e, s] = await Promise.all([
          supabase.from('site_settings').select('profile,education').eq('id', 'primary').maybeSingle(),
          supabase.from('projects').select('id,slug,title,category,client,year,description,accent,tiles').is('deleted_at', null).order('sort_order', { ascending: true }),
          supabase.from('experience').select('id,role,company,period,bullets').is('deleted_at', null).order('sort_order', { ascending: true }),
          supabase.from('skills').select('id,name,category,level').is('deleted_at', null).order('sort_order', { ascending: true })
        ]);
        const liveProfile = site?.data?.profile ? { ...profile, ...site.data.profile } : profile;
        const liveEducation = Array.isArray(site?.data?.education) && site.data.education.length > 0 ? site.data.education : education;
        return sendJson(res, 200, {
          profile: liveProfile,
          education: liveEducation,
          projects: p.data || [],
          experience: e.data || [],
          skills: s.data || [],
          inquiries: [],
          trash: { projects: [], experience: [], skills: [], inquiries: [] }
        });
      }

      return sendJson(res, 500, { error: 'Neither DATABASE_URL nor SUPABASE_URL is configured' });
    }

    // Auth Login (Email + Password)
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody(req);
      const cfg = await readAdminConfig(pool);
      const inputUser = String(body.email || body.username || '').trim().toLowerCase();
      const inputPass = String(body.password || body.passcode || '');

      const expectedUser = String(cfg.username || '').trim().toLowerCase();
      const candidateHash = hashPassword(inputPass, cfg.salt);
      const a = Buffer.from(candidateHash, 'hex');
      const b = Buffer.from(cfg.passwordHash, 'hex');

      if (expectedUser && inputUser === expectedUser && a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const token = signToken(cfg.username, cfg.tokenSecret);
        return sendJson(res, 200, { ok: true, token, username: cfg.username });
      }
      return sendJson(res, 401, { ok: false, error: 'Invalid email or password' });
    }

    // Auth Verify
    if (pathname === '/api/auth/verify' && method === 'GET') {
      if (await isAuthorized(req, pool)) {
        const cfg = await readAdminConfig(pool);
        return sendJson(res, 200, { ok: true, username: cfg.username });
      }
      return sendJson(res, 401, { ok: false });
    }

    // Public Contact Inquiry submission -> Supabase public.inquiries
    if (pathname === '/api/inquiries' && method === 'POST') {
      const body = await readBody(req);
      const id = `inq-${Date.now()}`;
      await pool.query(
        `INSERT INTO public.inquiries (id, name, email, company, phone, budget, message)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          id,
          body.name || '',
          body.email || '',
          body.company || '',
          body.phone || '',
          body.budget || '',
          body.message || ''
        ]
      );
      return sendJson(res, 201, { ok: true, id });
    }

    // ===== ALL ROUTES BELOW REQUIRE ADMIN AUTH =====
    if (!(await isAuthorized(req, pool))) {
      return sendJson(res, 401, { error: 'Unauthorized. Please log in to Admin.' });
    }

    // Change Password
    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const body = await readBody(req);
      const cfg = await readAdminConfig(pool);
      const currentPass = String(body.currentPassword || '');
      const newPass = String(body.newPassword || '');
      const newUser = String(body.username || cfg.username).trim() || cfg.username;

      if (newPass.length < 6) {
        return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
      }

      const currentHash = hashPassword(currentPass, cfg.salt);
      const a = Buffer.from(currentHash, 'hex');
      const b = Buffer.from(cfg.passwordHash, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return sendJson(res, 401, { error: 'Current password is incorrect.' });
      }

      const nextSalt = crypto.randomBytes(16).toString('hex');
      const nextSecret = crypto.randomBytes(32).toString('hex');
      const updatedCfg = {
        username: newUser,
        salt: nextSalt,
        passwordHash: hashPassword(newPass, nextSalt),
        tokenSecret: nextSecret
      };
      await writeAdminConfig(updatedCfg, pool);
      const token = signToken(updatedCfg.username, updatedCfg.tokenSecret);
      return sendJson(res, 200, { ok: true, token, username: updatedCfg.username });
    }

    // SITE PROFILE & EDUCATION UPDATE -> Supabase public.site_settings
    if (pathname === '/api/profile' && method === 'PUT') {
      const body = await readBody(req);
      const nextProfile = {
        ...DEFAULT_PROFILE,
        ...(body.profile || {})
      };
      const nextEducation = Array.isArray(body.education) ? body.education : DEFAULT_EDUCATION;

      if (pool) {
        await pool.query(
          `INSERT INTO public.site_settings (id, profile, education, updated_at)
           VALUES ('primary', $1::jsonb, $2::jsonb, now())
           ON CONFLICT (id) DO UPDATE
           SET profile = EXCLUDED.profile, education = EXCLUDED.education, updated_at = now()`,
          [JSON.stringify(nextProfile), JSON.stringify(nextEducation)]
        );
      }

      try {
        if (fs.existsSync(DATA_PATH)) {
          const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
          raw.profile = nextProfile;
          raw.education = nextEducation;
          fs.writeFileSync(DATA_PATH, JSON.stringify(raw, null, 2), 'utf-8');
        }
      } catch {
        // Read-only serverless filesystem
      }

      return sendJson(res, 200, { profile: nextProfile, education: nextEducation });
    }

    // PROJECTS CRUD -> Supabase public.projects
    if (pathname === '/api/projects' && method === 'POST') {
      const body = await readBody(req);
      const id = `proj-${Date.now()}`;
      const baseSlug = body.slug ? slugify(body.slug) : slugify(body.title);
      const slug = `${baseSlug}-${String(Date.now()).slice(-4)}`;
      const tiles =
        Array.isArray(body.tiles) && body.tiles.length > 0
          ? body.tiles
          : [
              { title: body.title || 'FRAME 01', subtitle: 'HERO FRAME', bg: '#1a0b0b', accent: '#ff3831', pattern: 'kinetic', image: '', layout: 'auto' },
              { title: '02', subtitle: 'DETAIL', bg: '#ff3831', accent: '#fffddb', pattern: 'bold-type', image: '', layout: 'auto' },
              { title: '03', subtitle: 'MOTION', bg: '#0e1217', accent: '#5ce1e6', pattern: 'waveform', image: '', layout: 'auto' },
              { title: '04', subtitle: 'SYSTEM', bg: '#f5efe0', accent: '#181616', pattern: 'grid-poster', image: '', layout: 'auto' },
              { title: '05', subtitle: 'VISUAL', bg: '#1d1a16', accent: '#ffb800', pattern: 'rings', image: '', layout: 'auto' },
              { title: body.title || 'OUTRO', subtitle: 'CASE STUDY', bg: '#140f1f', accent: '#c084fc', pattern: 'horizon', image: '', layout: 'auto' }
            ];

      const result = await pool.query(
        `INSERT INTO public.projects (id, slug, title, category, client, year, description, accent, tiles, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, 0)
         RETURNING id, slug, title, category, client, year, description, accent, tiles`,
        [
          id,
          slug,
          body.title || 'Untitled Project',
          (body.category || 'MOTION GRAPHICS').toUpperCase(),
          body.client || 'Independent',
          body.year || String(new Date().getFullYear()),
          body.description || '',
          body.accent || '#ff3831',
          JSON.stringify(tiles)
        ]
      );
      return sendJson(res, 201, result.rows[0]);
    }

    const projMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (projMatch) {
      const id = decodeURIComponent(projMatch[1]);
      if (method === 'PUT') {
        const body = await readBody(req);
        const existing = await pool.query('SELECT * FROM public.projects WHERE id = $1', [id]);
        if (existing.rows.length === 0) return sendJson(res, 404, { error: 'Project not found' });
        const cur = existing.rows[0];
        const result = await pool.query(
          `UPDATE public.projects
           SET slug = $2, title = $3, category = $4, client = $5, year = $6, description = $7, accent = $8, tiles = $9::jsonb
           WHERE id = $1
           RETURNING id, slug, title, category, client, year, description, accent, tiles`,
          [
            id,
            body.slug ? slugify(body.slug) : cur.slug,
            body.title ?? cur.title,
            body.category ? body.category.toUpperCase() : cur.category,
            body.client ?? cur.client,
            body.year ?? cur.year,
            body.description ?? cur.description,
            body.accent ?? cur.accent,
            JSON.stringify(Array.isArray(body.tiles) ? body.tiles : cur.tiles)
          ]
        );
        return sendJson(res, 200, result.rows[0]);
      }
      if (method === 'DELETE') {
        await pool.query('UPDATE public.projects SET deleted_at = now() WHERE id = $1', [id]);
        return sendJson(res, 200, { ok: true, trashed: true });
      }
    }

    // EXPERIENCE CRUD -> Supabase public.experience
    if (pathname === '/api/experience' && method === 'POST') {
      const body = await readBody(req);
      const id = `exp-${Date.now()}`;
      const bullets = Array.isArray(body.bullets) ? body.bullets.filter(Boolean) : [];
      const result = await pool.query(
        `INSERT INTO public.experience (id, role, company, period, bullets, sort_order)
         VALUES ($1, $2, $3, $4, $5::jsonb, 0)
         RETURNING id, role, company, period, bullets`,
        [id, body.role || 'Designer', body.company || 'Studio', body.period || 'Present', JSON.stringify(bullets)]
      );
      return sendJson(res, 201, result.rows[0]);
    }

    const expMatch = pathname.match(/^\/api\/experience\/([^/]+)$/);
    if (expMatch) {
      const id = decodeURIComponent(expMatch[1]);
      if (method === 'PUT') {
        const body = await readBody(req);
        const existing = await pool.query('SELECT * FROM public.experience WHERE id = $1', [id]);
        if (existing.rows.length === 0) return sendJson(res, 404, { error: 'Experience not found' });
        const cur = existing.rows[0];
        const bullets = Array.isArray(body.bullets) ? body.bullets.filter(Boolean) : cur.bullets;
        const result = await pool.query(
          `UPDATE public.experience
           SET role = $2, company = $3, period = $4, bullets = $5::jsonb
           WHERE id = $1
           RETURNING id, role, company, period, bullets`,
          [id, body.role ?? cur.role, body.company ?? cur.company, body.period ?? cur.period, JSON.stringify(bullets)]
        );
        return sendJson(res, 200, result.rows[0]);
      }
      if (method === 'DELETE') {
        await pool.query('UPDATE public.experience SET deleted_at = now() WHERE id = $1', [id]);
        return sendJson(res, 200, { ok: true, trashed: true });
      }
    }

    // SKILLS CRUD -> Supabase public.skills
    if (pathname === '/api/skills' && method === 'POST') {
      const body = await readBody(req);
      const id = `sk-${Date.now()}`;
      const result = await pool.query(
        `INSERT INTO public.skills (id, name, category, level, sort_order)
         VALUES ($1, $2, $3, $4, 100)
         RETURNING id, name, category, level`,
        [id, body.name || 'New Skill', (body.category || 'CORE SKILLS').toUpperCase(), body.level || 'Expert']
      );
      return sendJson(res, 201, result.rows[0]);
    }

    const skillMatch = pathname.match(/^\/api\/skills\/([^/]+)$/);
    if (skillMatch) {
      const id = decodeURIComponent(skillMatch[1]);
      if (method === 'PUT') {
        const body = await readBody(req);
        const existing = await pool.query('SELECT * FROM public.skills WHERE id = $1', [id]);
        if (existing.rows.length === 0) return sendJson(res, 404, { error: 'Skill not found' });
        const cur = existing.rows[0];
        const result = await pool.query(
          `UPDATE public.skills
           SET name = $2, category = $3, level = $4
           WHERE id = $1
           RETURNING id, name, category, level`,
          [
            id,
            body.name ?? cur.name,
            body.category ? body.category.toUpperCase() : cur.category,
            body.level ?? cur.level
          ]
        );
        return sendJson(res, 200, result.rows[0]);
      }
      if (method === 'DELETE') {
        await pool.query('UPDATE public.skills SET deleted_at = now() WHERE id = $1', [id]);
        return sendJson(res, 200, { ok: true, trashed: true });
      }
    }

    // INQUIRIES SOFT-DELETE -> Move to Trash
    const inqMatch = pathname.match(/^\/api\/inquiries\/([^/]+)$/);
    if (inqMatch && method === 'DELETE') {
      const id = decodeURIComponent(inqMatch[1]);
      await pool.query('UPDATE public.inquiries SET deleted_at = now() WHERE id = $1', [id]);
      return sendJson(res, 200, { ok: true, trashed: true });
    }

    // TRASH MANAGEMENT: Empty Trash, Restore, Permanent Delete
    if (pathname === '/api/trash/empty' && method === 'DELETE') {
      await Promise.all([
        pool.query('DELETE FROM public.projects WHERE deleted_at IS NOT NULL'),
        pool.query('DELETE FROM public.experience WHERE deleted_at IS NOT NULL'),
        pool.query('DELETE FROM public.skills WHERE deleted_at IS NOT NULL'),
        pool.query('DELETE FROM public.inquiries WHERE deleted_at IS NOT NULL')
      ]);
      return sendJson(res, 200, { ok: true });
    }

    const ALLOWED_TABLES = {
      projects: 'public.projects',
      experience: 'public.experience',
      skills: 'public.skills',
      inquiries: 'public.inquiries'
    };

    const trashRestoreMatch = pathname.match(/^\/api\/trash\/(projects|experience|skills|inquiries)\/([^/]+)\/restore$/);
    if (trashRestoreMatch && method === 'POST') {
      const table = ALLOWED_TABLES[trashRestoreMatch[1]];
      const id = decodeURIComponent(trashRestoreMatch[2]);
      await pool.query(`UPDATE ${table} SET deleted_at = NULL WHERE id = $1`, [id]);
      return sendJson(res, 200, { ok: true, restored: true });
    }

    const trashPermMatch = pathname.match(/^\/api\/trash\/(projects|experience|skills|inquiries)\/([^/]+)$/);
    if (trashPermMatch && method === 'DELETE') {
      const table = ALLOWED_TABLES[trashPermMatch[1]];
      const id = decodeURIComponent(trashPermMatch[2]);
      await pool.query(`DELETE FROM ${table} WHERE id = $1 AND deleted_at IS NOT NULL`, [id]);
      return sendJson(res, 200, { ok: true, permanentlyDeleted: true });
    }

    // Provide public Supabase Storage upload config to authenticated Admin for direct large video uploads
    if (pathname === '/api/upload-config' && method === 'GET') {
      return sendJson(res, 200, {
        supabaseUrl: process.env.SUPABASE_URL || '',
        supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY || '',
        bucket: getStorageBucket()
      });
    }

    // RESOLVE EXTERNAL SHARE URLS (e.g. instagram.com/share/..., og:image / og:video)
    if (pathname === '/api/resolve-media' && method === 'POST') {
      const body = await readBody(req);
      const rawUrl = String(body.url || '').trim();
      if (!/^https?:\/\//i.test(rawUrl)) {
        return sendJson(res, 400, { error: 'Invalid URL' });
      }
      try {
        const resp = await fetch(rawUrl, {
          redirect: 'follow',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml'
          }
        });
        const finalUrl = resp.url || rawUrl;
        const html = await resp.text();
        const ogImage =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
          '';
        const ogVideo =
          html.match(/<meta[^>]+property=["']og:video["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:video["']/i)?.[1] ||
          '';

        // Normalize Instagram canonical reel/post URL if redirected
        const igMatch = finalUrl.match(/instagram\.com\/(p|reel|reels|tv)\/([a-zA-Z0-9_-]+)/i);
        const normalizedUrl = igMatch
          ? `https://www.instagram.com/${igMatch[1].toLowerCase() === 'reels' ? 'reel' : igMatch[1].toLowerCase()}/${igMatch[2]}/`
          : finalUrl;

        return sendJson(res, 200, {
          resolvedUrl: normalizedUrl,
          thumbnailUrl: ogImage.replace(/&amp;/g, '&'),
          directVideoUrl: ogVideo.replace(/&amp;/g, '&')
        });
      } catch (err) {
        return sendJson(res, 200, { resolvedUrl: rawUrl, thumbnailUrl: '', directVideoUrl: '' });
      }
    }

    // IMAGE & VIDEO UPLOAD -> Supabase Storage bucket
    if (pathname === '/api/upload' && method === 'POST') {
      const body = await readBody(req);
      const { filename, dataUrl } = body;
      if (!dataUrl || typeof dataUrl !== 'string') {
        return sendJson(res, 400, { error: 'Missing dataUrl' });
      }
      const match = dataUrl.match(/^data:((?:image|video)\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return sendJson(res, 400, { error: 'Unsupported file format. Please upload an image or video.' });
      }
      const contentType = match[1];
      const isVideo = contentType.startsWith('video/');
      let ext = contentType
        .split('/')[1]
        .toLowerCase()
        .replace('jpeg', 'jpg')
        .replace('svg+xml', 'svg')
        .replace('quicktime', 'mov')
        .replace('x-m4v', 'm4v');
      if (isVideo) {
        if (!['mp4', 'webm', 'mov', 'm4v', 'ogg'].includes(ext)) ext = 'mp4';
      } else {
        if (!['png', 'jpg', 'webp', 'gif', 'svg'].includes(ext)) ext = 'png';
      }
      const safeBase = String(filename || 'tile')
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      const outName = `projects/${Date.now()}-${safeBase}.${ext}`;
      const buffer = Buffer.from(match[2], 'base64');

      if (supabase) {
        const bucket = getStorageBucket();
        const { error: uploadErr } = await supabase.storage
          .from(bucket)
          .upload(outName, buffer, { contentType, upsert: true });

        if (!uploadErr) {
          const { data: pub } = supabase.storage.from(bucket).getPublicUrl(outName);
          return sendJson(res, 201, { url: pub.publicUrl, mediaType: isVideo ? 'video' : 'image' });
        }
        console.warn('Supabase storage upload failed, falling back to local:', uploadErr.message);
      }

      ensureDirs();
      const localName = `${Date.now()}-${safeBase}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, localName), buffer);
      return sendJson(res, 201, { url: `/uploads/${localName}`, mediaType: isVideo ? 'video' : 'image' });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
}
