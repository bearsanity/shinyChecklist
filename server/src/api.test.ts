/**
 * API integration tests against a real Postgres. Set TEST_DATABASE_URL to run them, e.g.
 *   TEST_DATABASE_URL=postgres://shiny:shiny@localhost:5432/shiny_test npm test
 * The database is reset (schema dropped) before the run.
 */
import pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ShiniesResponse } from '@shiny/shared';
import { createApp } from './app';
import { seed } from './data/seed';
import { readSpeciesFlags } from './data/speciesFlags';
import { readTypesCache } from './data/types';
import { migrate } from './migrate';

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

d('API (integration)', () => {
  let pool: pg.Pool;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: url });
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await migrate('up', url);
    const client = await pool.connect();
    try {
      await seed(client, readTypesCache()!, readSpeciesFlags());
      // second run must be a no-op (idempotent upsert)
      await seed(client, readTypesCache()!, readSpeciesFlags());
    } finally {
      client.release();
    }
    app = createApp({ db: pool, sessionSecret: 'test-secret-test-secret-test-secret!', authRateLimit: 1000, webDist: null });
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  const get = async (qs = '') => (await request(app).get(`/api/shinies${qs}`).expect(200)).body as ShiniesResponse;
  const pids = (r: ShiniesResponse) => r.groups.flatMap((g) => g.items.map((i) => i.pid));

  it('healthz', async () => {
    await request(app).get('/healthz').expect(200, { ok: true });
  });

  it('seed is idempotent and drops blank debuts', async () => {
    const r = await pool.query('SELECT count(*)::int AS n FROM shinies');
    expect(r.rows[0].n).toBe(1426);
    const blank = await pool.query("SELECT 1 FROM shinies WHERE pid = 'pm489'");
    expect(blank.rowCount).toBe(0);
  });

  it('lists everything grouped by family then group', async () => {
    const r = await get();
    expect(r.total).toBe(1426);
    expect(r.groups[0]).toMatchObject({ familyDex: 1, label: 'Bulbasaur' });
    expect(r.groups[0].items.map((i) => i.pid)).toEqual(['pm1', 'pm2', 'pm3', 'pm3.fMEGA', 'pm3.fGIGANTAMAX']);
    expect(r.groups[0].items[0].names.ja).toBe('フシギダネ');
    expect(r.groups[0].items[0].type1).toBe('grass');
    // within family 1, groups follow the original's `${family}.${group}` collation
    expect(r.groups.filter((g) => g.familyDex === 1).map((g) => g.label)).toEqual([
      'Bulbasaur', 'Bulbasaur_c19', 'Bulbasaur_c20_1', 'Bulbasaur_c20_2',
    ]);
  });

  it('migration turns "met" into none and keeps caught and lucky', async () => {
    const saved = async () =>
      (await pool.query('SELECT status FROM user_shiny_status ORDER BY status')).rows.map((x) => x.status);
    await migrate('down', url); // checklists
    await migrate('down', url); // retire_met_status
    await pool.query(`WITH u AS (INSERT INTO users (email, password_hash) VALUES ('m@example.com', 'x') RETURNING id)
      INSERT INTO user_shiny_status (user_id, shiny_id, status)
      SELECT u.id, s.id, v.status FROM u, (VALUES ('pm1', 1), ('pm4', 1), ('pm7', 2), ('pm25', 2), ('pm133', 3)) v(pid, status)
      JOIN shinies s USING (pid)`);
    expect(await saved()).toEqual([1, 1, 2, 2, 3]);
    await migrate('up', url);
    expect(await saved()).toEqual([2, 2, 3]);
    const lists = await pool.query('SELECT DISTINCT checklist FROM user_shiny_status');
    expect(lists.rows).toEqual([{ checklist: 'normal' }]);
    await expect(pool.query('UPDATE user_shiny_status SET status = 1')).rejects.toThrow(/check constraint/);
    await pool.query("DELETE FROM users WHERE email = 'm@example.com'");
  });

  it('reports facet counts', async () => {
    const r = await get();
    expect(r.facets.cat.costume).toBe(288);
    expect(r.facets.cat.mega).toBe(54); // 52 Megas + 2 Primals
    expect(r.facets.cat.regional).toBe(52);
    expect(Object.values(r.facets.gen).reduce((a, b) => a + b, 0)).toBe(1426);
  });

  it('hides categories', async () => {
    const r = await get('?costume=hide&mega=hide');
    expect(r.total).toBe(1426 - 288 - 54);
    expect(pids(r)).not.toContain('pm3.fMEGA');
    expect(pids(r)).not.toContain('pm382.fPRIMAL');
    // facet for a hidden category still says how many it hides
    expect(r.facets.cat.costume).toBe(288);
    expect(r.facets.cat.mega).toBe(54);
  });

  it('only-mode ORs categories together', async () => {
    const r = await get('?mega=only&baby=only');
    expect(r.total).toBe(54 + 32);
    expect(r.groups.flatMap((g) => g.items).every((i) => i.flags.mega || i.flags.baby)).toBe(true);
  });

  it('counts Primals as Megas', async () => {
    const r = await get('?mega=only');
    expect(r.total).toBe(54);
    expect(pids(r)).toEqual(expect.arrayContaining(['pm382.fPRIMAL', 'pm383.fPRIMAL']));
    const items = r.groups.flatMap((g) => g.items);
    expect(items.every((i) => i.flags.mega)).toBe(true);
    expect(items[0].flags).not.toHaveProperty('primal');
  });

  it('filters legendary, mythical and Ultra Beast species, in every form', async () => {
    const all = await get();
    const flagged = (dex: number) => {
      const f = all.groups.flatMap((g) => g.items).find((i) => i.dex === dex)!.flags;
      return (['legendary', 'mythical', 'ultrabeast'] as const).filter((k) => f[k]);
    };
    expect([150, 151, 793, 25].map(flagged)).toEqual([['legendary'], ['mythical'], ['ultrabeast'], []]);

    for (const c of ['legendary', 'mythical', 'ultrabeast'] as const) {
      const only = await get(`?${c}=only`);
      expect(only.total).toBeGreaterThan(0);
      expect(only.total).toBe(all.facets.cat[c]);
      expect((await get(`?${c}=hide`)).total).toBe(all.total - only.total);
    }
    // costumes and Megas of a legendary are legendary too
    const mewtwo = pids(all).filter((p) => /^pm150(\.|$)/.test(p));
    expect(mewtwo.length).toBeGreaterThan(1);
    expect(pids(await get('?legendary=only'))).toEqual(expect.arrayContaining(mewtwo));
  });

  it('per-region filters', async () => {
    expect((await get('?alola=only')).total).toBe(18);
    const noGalar = await get('?galarian=hide');
    expect(pids(noGalar)).not.toContain('pm52.fGALARIAN');
    expect(pids(noGalar)).toContain('pm52.fALOLA');
  });

  it('filters by generation and type (form types included)', async () => {
    const g1 = await get('?gen=1&costume=hide');
    expect(g1.groups.flatMap((g) => g.items).every((i) => i.gen === 1)).toBe(true);
    const psychic = pids(await get('?type=psychic'));
    expect(psychic).toContain('pm26.fALOLA'); // Alolan Raichu is electric/psychic
    expect(psychic).not.toContain('pm26');
    const r = await get('?type=fire&gen=1');
    expect(r.facets.gen['2']).toBeGreaterThan(0); // gen facet ignores the gen filter
  });

  it('searches names in any language, and by dex', async () => {
    expect(pids(await get('?q=' + encodeURIComponent('ピカチュウ')))).toContain('pm25');
    expect(pids(await get('?q=bisasam&costume=hide'))).toEqual(['pm1']);
    expect(pids(await get('?q=%23133&costume=hide'))).toContain('pm133');
    // LIKE wildcards are escaped
    expect((await get('?q=%25')).total).toBe(0);
  });

  it('searches several names or numbers at once', async () => {
    const dexes = async (q: string) => {
      const r = await get('?q=' + encodeURIComponent(q));
      return [...new Set(r.groups.flatMap((g) => g.items.map((i) => i.dex)))].sort((a, b) => a - b);
    };
    expect(await dexes('2')).toEqual([2]); // not 12, 20, 25…
    expect(await dexes('2,8')).toEqual([2, 8]);
    expect(await dexes('#2, 8, bisasam,')).toEqual([1, 2, 8]);
    expect((await get('?q=2019')).total).toBeGreaterThan(0); // costumes named after a year
    expect(await dexes('99999999999999999999')).toEqual([]);
  });

  it('accepts a search of up to 5,000 characters', async () => {
    const numbers = Array.from({ length: 1025 }, (_, i) => `#${i + 1}`).join(', ').slice(0, 5000);
    expect((await get('?q=' + encodeURIComponent(numbers))).total).toBeGreaterThan(1000);
    await request(app).get(`/api/shinies?q=${'a'.repeat(5001)}`).expect(400);
  });

  it('places families by their first Pokémon of the selected generation', async () => {
    const families = (r: ShiniesResponse) => {
      const first = new Map<number, number>();
      for (const g of r.groups) {
        const dex = Math.min(...g.items.map((i) => i.dex));
        first.set(g.familyDex!, Math.min(first.get(g.familyDex!) ?? Infinity, dex));
      }
      return [...first.values()];
    };
    for (const gen of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const order = families(await get(`?gen=${gen}`));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    const gen2 = pids(await get('?gen=2'));
    expect(gen2.slice(0, 3)).toEqual(['pm152', 'pm153', 'pm154']);
    expect(gen2.indexOf('pm169')).toBeGreaterThan(gen2.indexOf('pm152')); // Crobat
    expect(gen2.indexOf('pm172')).toBeGreaterThan(gen2.indexOf('pm169')); // Pichu
    // with both generations listed, Pichu stays with Pikachu
    const both = pids(await get('?gen=1,2'));
    expect(both.indexOf('pm172')).toBeLessThan(both.indexOf('pm152'));
  });

  it('never sorts by or returns the release date', async () => {
    const r = await get('?gen=1&sort=debut'); // an old link
    expect(r.groups).toEqual((await get('?gen=1')).groups);
    expect(r.groups[0]).toMatchObject({ familyDex: 1, label: 'Bulbasaur' });
    expect(r.groups[0].items[0]).not.toHaveProperty('debut');
  });

  it('sorts by dex grouped by generation', async () => {
    const r = await get('?sort=dex');
    expect(r.groups[0].label).toBe('Generation 1');
    const dex = r.groups.flatMap((g) => g.items.map((i) => i.dex));
    expect([...dex].sort((a, b) => a - b)).toEqual(dex);
  });

  it('always hides future debuts and tombstones', async () => {
    await pool.query("UPDATE shinies SET debut = '2999-01-01' WHERE pid = 'pm1'");
    await pool.query("UPDATE shinies SET is_tombstone = true WHERE pid = 'pm2'");
    try {
      for (const qs of ['', '?future=1']) {
        const listed = pids(await get(qs));
        expect(listed).not.toContain('pm1');
        expect(listed).not.toContain('pm2');
      }
    } finally {
      await pool.query("UPDATE shinies SET debut = '2018-03-25' WHERE pid = 'pm1'");
      await pool.query("UPDATE shinies SET is_tombstone = false WHERE pid = 'pm2'");
    }
  });

  it('rejects invalid query params', async () => {
    const r = await request(app).get('/api/shinies?gen=12').expect(400);
    expect(r.body.error).toBe('invalid_request');
    await request(app).get('/api/shinies?costume=maybe').expect(400);
    await request(app).get('/api/shinies?unknown=1').expect(400);
    await request(app).get(`/api/shinies?q=${"x');DROP TABLE users;--"}`).expect(200);
  });

  describe('auth, status and presets', () => {
    const agent = () => request.agent(app);

    it('registers with an imported local collection, then tracks status', async () => {
      const a = agent();
      const reg = await a
        .post('/api/auth/register')
        .send({ email: 'Ash@Example.com', password: 'pikachu123', items: [{ pid: 'pm25', status: 2 }, { pid: 'pm1', status: 3 }, { pid: 'pm99999', status: 3 }] })
        .expect(201);
      expect(reg.body.user.email).toBe('ash@example.com');
      expect(reg.body.imported).toBe(2);
      const cookie = reg.headers['set-cookie'][0];
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);

      expect((await a.get('/api/me/status').expect(200)).body.statuses).toEqual({ pm1: 3, pm25: 2 });

      await a.put('/api/me/status').send({ pid: 'pm25', status: 3 }).expect(200);
      const bulk = await a
        .put('/api/me/status')
        .send({ items: [{ pid: 'pm1', status: 0 }, { pid: 'pm4', status: 2 }, { pid: 'pm0', status: 2 }] })
        .expect(200);
      expect(bulk.body.unknown).toEqual(['pm0']);
      expect((await a.get('/api/me/status')).body.statuses).toEqual({ pm4: 2, pm25: 3 });

      // merge=max never downgrades
      await a.put('/api/me/status').send({ items: [{ pid: 'pm25', status: 2 }], merge: 'max' }).expect(200);
      expect((await a.get('/api/me/status')).body.statuses.pm25).toBe(3);

      // listing includes status, and status filter works server-side when signed in
      const caught = (await a.get('/api/shinies?status=2,3').expect(200)).body as ShiniesResponse;
      expect(pids(caught).sort()).toEqual(['pm25', 'pm4']);

      await a.put('/api/me/status').send({ pid: 'pm25', status: 7 }).expect(400);
      // 1 is retired
      await a.put('/api/me/status').send({ pid: 'pm25', status: 1 }).expect(400);
      await a.put('/api/me/status').send({ items: [{ pid: 'pm25', status: 1 }], merge: 'max' }).expect(400);
      expect((await a.get('/api/me/status')).body.statuses).toEqual({ pm4: 2, pm25: 3 });
      await agent()
        .post('/api/auth/register')
        .send({ email: 'met@example.com', password: 'pikachu123', items: [{ pid: 'pm25', status: 1 }] })
        .expect(400);
    });

    it('keeps the normal, XXS and XXL checklists apart', async () => {
      const a = agent();
      const list = async (qs = '') => (await a.get(`/api/me/status${qs}`).expect(200)).body.statuses;
      const reg = await a
        .post('/api/auth/register')
        .send({
          email: 'sizes@example.com',
          password: 'pikachu123',
          items: [{ pid: 'pm1', status: 2 }, { pid: 'pm1', status: 3, checklist: 'xxs' }, { pid: 'pm4', status: 2, checklist: 'xxl' }],
        })
        .expect(201);
      expect(reg.body.imported).toBe(3);
      expect(await list()).toEqual({ pm1: 2 });
      expect(await list('?checklist=xxs')).toEqual({ pm1: 3 });
      expect(await list('?checklist=xxl')).toEqual({ pm4: 2 });

      // one request may touch several lists; clearing one leaves the others
      await a
        .put('/api/me/status')
        .send({ items: [{ pid: 'pm1', status: 0 }, { pid: 'pm1', status: 2, checklist: 'xxl' }] })
        .expect(200);
      expect(await list()).toEqual({});
      expect(await list('?checklist=xxs')).toEqual({ pm1: 3 });
      expect(await list('?checklist=xxl')).toEqual({ pm1: 2, pm4: 2 });

      // several lists never duplicate rows in the grid
      expect((await a.get('/api/shinies').expect(200)).body.total).toBe(1426);
      await a.get('/api/me/status?checklist=huge').expect(400);
      await a.put('/api/me/status').send({ pid: 'pm1', status: 2, checklist: 'huge' }).expect(400);
    });

    it('accepts presets saved by older versions', async () => {
      const a = agent();
      await a.post('/api/auth/register').send({ email: 'old@example.com', password: 'pikachu123' }).expect(201);
      const r = await a
        .put('/api/me/filters')
        .send({ presets: [{ name: 'old', query: 'primal=only&status=0,1&from=2020-01-01&to=2021-01-01&future=1' }] })
        .expect(200);
      expect(r.body.presets).toEqual([{ name: 'old', query: 'mega=only&status=0' }]);
    });

    it('leaves no user behind when sign-up fails', async () => {
      const users = async (email: string) =>
        (await pool.query('SELECT 1 FROM users WHERE email = $1', [email])).rowCount;
      // invalid imported pid
      await agent()
        .post('/api/auth/register')
        .send({ email: 'badimport@example.com', password: 'pikachu123', items: [{ pid: 'not-a-pid', status: 2 }] })
        .expect(400);
      expect(await users('badimport@example.com')).toBe(0);

      // the last write (session insert) fails
      await pool.query(`CREATE FUNCTION test_fail() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN RAISE EXCEPTION 'forced failure'; END $$;
        CREATE TRIGGER test_fail BEFORE INSERT ON sessions EXECUTE FUNCTION test_fail()`);
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const r = await agent()
          .post('/api/auth/register')
          .send({ email: 'rollback@example.com', password: 'pikachu123', items: [{ pid: 'pm25', status: 2 }] })
          .expect(500);
        expect(r.headers['set-cookie']).toBeUndefined();
        expect(await users('rollback@example.com')).toBe(0);
      } finally {
        logged.mockRestore();
        await pool.query('DROP FUNCTION test_fail() CASCADE');
      }
      await agent().post('/api/auth/register').send({ email: 'rollback@example.com', password: 'pikachu123' }).expect(201);
    });

    it('rejects duplicate email, wrong password, unknown user', async () => {
      await agent().post('/api/auth/register').send({ email: 'ash@example.com', password: 'whatever1' }).expect(409);
      await agent().post('/api/auth/login').send({ email: 'ash@example.com', password: 'wrongpass' }).expect(401);
      await agent().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'wrongpass' }).expect(401);
      await agent().post('/api/auth/register').send({ email: 'not-an-email', password: 'whatever1' }).expect(400);
      await agent().post('/api/auth/register').send({ email: 'a@b.co', password: 'short' }).expect(400);
    });

    it('logs in, saves presets, logs out', async () => {
      const a = agent();
      await a.post('/api/auth/login').send({ email: 'ASH@example.com', password: 'pikachu123' }).expect(200);
      expect((await a.get('/api/auth/me')).body.user.email).toBe('ash@example.com');

      const put = await a
        .put('/api/me/filters')
        .send({ presets: [{ name: 'No costumes', query: 'gen=2,1&costume=hide' }, { name: 'Megas', query: 'mega=only' }, { name: 'UB', query: 'ultrabeast=only&legendary=hide' }] })
        .expect(200);
      expect(put.body.presets[2].query).toBe('legendary=hide&ultrabeast=only');
      expect(put.body.presets[0].query).toBe('costume=hide&gen=1%2C2');
      expect((await a.get('/api/me/filters')).body.presets.map((p: { name: string }) => p.name)).toEqual([
        'Megas',
        'No costumes',
        'UB',
      ]);
      await a.put('/api/me/filters').send({ presets: [{ name: 'bad', query: 'gen=99' }] }).expect(400);
      await a.put('/api/me/filters').send({ presets: [{ name: 'Megas', query: 'mega=only' }] }).expect(200);
      expect((await a.get('/api/me/filters')).body.presets).toHaveLength(1);

      await a.post('/api/auth/logout').send({}).expect(200);
      await a.get('/api/me/status').expect(401);
    });

    it('requires auth and JSON bodies', async () => {
      await request(app).get('/api/me/status').expect(401);
      await request(app).get('/api/me/filters').expect(401);
      await request(app).post('/api/auth/login').type('form').send('email=a@b.co&password=12345678').expect(415);
    });

    it('rate limits auth routes', async () => {
      const limited = createApp({ db: pool, sessionSecret: 'x'.repeat(40), authRateLimit: 2, webDist: null });
      for (let i = 0; i < 2; i++) {
        await request(limited).post('/api/auth/login').send({ email: 'x@y.co', password: '12345678' }).expect(401);
      }
      await request(limited).post('/api/auth/login').send({ email: 'x@y.co', password: '12345678' }).expect(429);
    });
  });
});
