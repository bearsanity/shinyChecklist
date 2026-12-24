import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import type pg from 'pg';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { z, ZodError } from 'zod';
import { parseFiltersLenient, parseFiltersStrict, serializeFilters } from '@shiny/shared';
import { createSession, destroySession, loadUser, requireUser, setSessionCookie } from './auth/session';
import { config } from './config';
import { withTransaction } from './db';
import { listShinies } from './domain/shinyService';
import { getStatuses, putStatuses, statusItem, statusItems } from './domain/statusService';

export interface AppOptions {
  db: pg.Pool;
  sessionSecret: string;
  /** requests per window for auth routes */
  authRateLimit?: number;
  /** directory with the built React app; served statically when present */
  webDist?: string | null;
}

const credentials = z.object({
  email: z.email().max(254).transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8).max(200),
});

const registerBody = credentials.extend({
  /** optional import of an anonymous (localStorage) collection: { pid: status } */
  statuses: z.record(z.string().max(80), z.number().int().min(0).max(3)).optional(),
});

const statusPutBody = z.union([
  statusItem.strict(),
  z.object({ items: statusItems, merge: z.enum(['overwrite', 'max']).optional() }).strict(),
]);

const presetsPutBody = z
  .object({
    presets: z
      .array(z.object({ name: z.string().trim().min(1).max(60), query: z.string().max(2000) }).strict())
      .max(50),
  })
  .strict();

// a precomputed hash so unknown-email logins cost the same as wrong-password ones
const DUMMY_HASH = argon2.hash('dummy-password-for-timing');

export function defaultWebDist(): string | null {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 5; i++) {
    const candidate = path.join(dir, 'web', 'dist');
    if (existsSync(path.join(candidate, 'index.html'))) return candidate;
    dir = path.dirname(dir);
  }
  return null;
}

export function createApp(opts: AppOptions) {
  const { db } = opts;
  const app = express();
  app.disable('x-powered-by');
  // Render (and Docker setups) put one proxy in front: trust it for req.secure / req.ip.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser(opts.sessionSecret));

  app.get('/healthz', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ ok: true });
  });

  const api = express.Router();
  api.use(loadUser(db));

  // CSRF defence in depth (cookies are already SameSite=Lax): state-changing calls must be JSON,
  // which a cross-site form cannot send without a CORS preflight.
  api.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD' && !req.is('application/json')) {
      res.status(415).json({ error: 'expected application/json' });
      return;
    }
    next();
  });

  api.get('/shinies', async (req, res) => {
    const filters = parseFiltersStrict(req.query as Record<string, unknown>);
    const result = await listShinies(db, filters, { userId: req.user?.id ?? null });
    res.set('Cache-Control', req.user ? 'private, no-store' : 'public, max-age=60');
    res.json(result);
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: opts.authRateLimit ?? 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'too_many_requests' },
  });

  api.post('/auth/register', authLimiter, async (req, res) => {
    const body = registerBody.parse(req.body);
    // everything is validated before the first write
    const items = statusItems.parse(Object.entries(body.statuses ?? {}).map(([pid, status]) => ({ pid, status })));
    const hash = await argon2.hash(body.password, { type: argon2.argon2id });
    // all or nothing: a failed sign-up must not leave an account behind
    const created = await withTransaction(async (tx) => {
      const inserted = await tx.query<{ id: number; email: string }>(
        `INSERT INTO users (email, password_hash) VALUES ($1, $2)
         ON CONFLICT ((lower(email))) DO NOTHING RETURNING id, email`,
        [body.email, hash],
      );
      const user = inserted.rows[0];
      if (!user) return null;
      const { updated } = await putStatuses(tx, user.id, items, 'max');
      return { user, imported: updated, token: await createSession(tx, user.id) };
    }, db);
    if (!created) {
      res.status(409).json({ error: 'email_taken' });
      return;
    }
    const { user, imported, token } = created;
    setSessionCookie(res, token);
    res.status(201).json({ user, imported });
  });

  api.post('/auth/login', authLimiter, async (req, res) => {
    const body = credentials.parse(req.body);
    const r = await db.query<{ id: number; email: string; password_hash: string }>(
      'SELECT id, email, password_hash FROM users WHERE lower(email) = $1',
      [body.email],
    );
    const row = r.rows[0];
    const ok = row
      ? await argon2.verify(row.password_hash, body.password)
      : (await argon2.verify(await DUMMY_HASH, body.password), false);
    if (!row || !ok) {
      res.status(401).json({ error: 'invalid_credentials' });
      return;
    }
    setSessionCookie(res, await createSession(db, row.id));
    res.json({ user: { id: row.id, email: row.email } });
  });

  api.post('/auth/logout', async (req, res) => {
    await destroySession(db, req, res);
    res.json({ ok: true });
  });

  api.get('/auth/me', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    res.json({ user: req.user ?? null });
  });

  api.get('/me/status', requireUser, async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    res.json({ statuses: await getStatuses(db, req.user!.id) });
  });

  api.put('/me/status', requireUser, async (req, res) => {
    const body = statusPutBody.parse(req.body);
    const result =
      'items' in body
        ? await putStatuses(db, req.user!.id, body.items, body.merge ?? 'overwrite')
        : await putStatuses(db, req.user!.id, [body]);
    res.json(result);
  });

  api.get('/me/filters', requireUser, async (req, res) => {
    const r = await db.query<{ name: string; query: string }>(
      'SELECT name, query FROM filter_presets WHERE user_id = $1 ORDER BY lower(name)',
      [req.user!.id],
    );
    res.set('Cache-Control', 'private, no-store');
    res.json({ presets: r.rows });
  });

  api.put('/me/filters', requireUser, async (req, res) => {
    const body = presetsPutBody.parse(req.body);
    // validate every preset's query with the same rules as GET /api/shinies, then store its canonical form
    const presets = body.presets.map((p) => {
      parseFiltersStrict(Object.fromEntries(new URLSearchParams(p.query)));
      return { name: p.name, query: serializeFilters(parseFiltersLenient(p.query)).toString() };
    });
    const names = presets.map((p) => p.name);
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
      res.status(400).json({ error: 'duplicate_preset_name' });
      return;
    }
    const userId = req.user!.id;
    await db.query('DELETE FROM filter_presets WHERE user_id = $1 AND NOT (name = ANY($2::text[]))', [userId, names]);
    if (presets.length) {
      await db.query(
        `INSERT INTO filter_presets (user_id, name, query)
         SELECT $1, n, q FROM unnest($2::text[], $3::text[]) AS v(n, q)
         ON CONFLICT (user_id, name) DO UPDATE SET query = EXCLUDED.query, updated_at = now()`,
        [userId, names, presets.map((p) => p.query)],
      );
    }
    res.json({ presets });
  });

  api.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });

  app.use('/api', api);

  const webDist = opts.webDist === undefined ? defaultWebDist() : opts.webDist;
  if (webDist) {
    app.use(express.static(webDist, { index: false, maxAge: '1h' }));
    app.use('/assets', express.static(path.join(webDist, 'assets'), { immutable: true, maxAge: '1y' }));
    // SPA fallback: filters live in the query string, so any GET path renders the app
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'invalid_request',
        issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'invalid_json' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}

export { config };
