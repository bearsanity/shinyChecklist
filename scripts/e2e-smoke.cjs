/**
 * Browser smoke test (anonymous tracking, filters in URL, sign-up import, optimistic sync, presets,
 * sign-out). Needs a running, seeded server and Playwright with Chromium installed:
 *   E2E_BASE_URL=http://localhost:3000 node scripts/e2e-smoke.cjs
 */
const { chromium } = require('playwright');
const assert = (c, m) => { if (!c) { throw new Error('ASSERT: ' + m); } else console.log('ok -', m); };
(async () => {
  const base = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '/');
  await page.waitForSelector('[data-pid]');
  const t1 = page.locator('[data-pid="pm1"]');
  await t1.click();                                  // none -> caught (2)
  assert(await t1.getAttribute('data-status') === '2', 'click sets caught');
  await page.locator('[data-pid="pm4"]').focus();
  await page.keyboard.press('Enter');                // -> caught
  await page.keyboard.press('2');                    // -> lucky (3)
  assert(await page.locator('[data-pid="pm4"]').getAttribute('data-status') === '3', 'keyboard Enter + digit');
  assert((await page.locator('[data-pid="pm4"]').getAttribute('aria-label')).includes('Status: Lucky.'), 'aria label has status');
  const pm4 = page.locator('[data-pid="pm4"]');
  const cls = async () => pm4.getAttribute('data-status');
  const seen = [];
  await page.keyboard.press('3'); seen.push(await cls());   // not a shortcut any more
  await page.keyboard.press('0'); seen.push(await cls());
  for (let i = 0; i < 3; i++) { await pm4.click(); seen.push(await cls()); }
  await page.keyboard.press('1'); seen.push(await cls());
  await page.keyboard.press('2'); seen.push(await cls());
  assert(seen.join() === '3,0,2,3,0,2,3', 'click cycle and keys 0-2: ' + seen);
  const ls = await page.evaluate(() => JSON.parse(localStorage.getItem('shiny.status')).state.checklists.normal);
  assert(ls.pm1 === 2 && ls.pm4 === 3, 'anonymous statuses in localStorage');
  const stats = (await page.locator('dl').innerText()).replace(/\s+/g, ' ');
  assert(/Caught 2\/1426 0\.1%/.test(stats) && /Lucky 1\/1426 0\.1%/.test(stats), 'header counts lucky as caught too');
  assert((await page.title()).endsWith('2/1426'), 'title shows the caught count');

  // comma-separated search
  const search = page.getByRole('searchbox');
  await search.fill('2, 8');
  await page.waitForFunction(() => { const t = [...document.querySelectorAll('[data-pid]')].map(e => e.dataset.pid.split('.')[0]); return t.length && t.every(p => p === 'pm2' || p === 'pm8') && t.includes('pm2') && t.includes('pm8'); });
  assert(true, 'searching "2, 8" lists #2 and #8 only');
  const long = Array.from({ length: 1000 }, (_, i) => `#${i + 1}`).join(', ').slice(0, 5000);
  await search.fill(long);
  await page.waitForFunction(() => location.search.length > 5000);
  await page.reload();
  await page.waitForSelector('[data-pid="pm1"]');
  assert(await search.inputValue() === long, '5000-character search works and survives a reload');
  await search.fill('');
  await page.waitForSelector('[data-pid="pm1"]');

  // XXS and XXL are separate copies of the checklist
  const pick = page.getByRole('combobox', { name: 'Checklist' });
  const at = async pid => page.locator(`[data-pid="${pid}"]`).getAttribute('data-status');
  await pick.selectOption('XXS');
  assert(await at('pm1') === '0' && await at('pm4') === '0', 'XXS checklist starts empty');
  await page.locator('[data-pid="pm1"]').click(); await page.locator('[data-pid="pm1"]').click();
  await pick.selectOption('XXL');
  assert(await at('pm1') === '0', 'XXL checklist is separate from XXS');
  await page.reload(); await page.waitForSelector('[data-pid]:not(:disabled)');
  assert(await pick.inputValue() === 'xxl', 'chosen checklist is remembered');
  await pick.selectOption('Shiny');
  assert(await at('pm1') === '2' && await at('pm4') === '3', 'normal checklist is unchanged');

  // filter via panel: hide costumes
  await page.getByRole('radiogroup', { name: /^Costumes/ }).getByText('Hide', { exact: true }).click();
  await page.waitForFunction(() => location.search.includes('costume=hide'));
  await page.waitForFunction(() => !document.querySelector('[data-pid="pm1.fFALL_2019"]'));
  assert(true, 'costume=hide written to URL and applied');
  // missing only
  const chip = name => page.locator('#filters label').filter({ hasText: name });
  await chip('Caught').click();
  await chip('Lucky').click();
  await page.waitForFunction(() => !document.querySelector('[data-pid="pm1"]'));
  assert((await page.evaluate(() => location.search)).endsWith('status=0'), 'missing only hides caught');
  await page.getByRole('button', { name: 'All', exact: true }).click();

  // links made by older versions still open
  await page.goto(base + '/?primal=only&status=0,1&from=2020-01-01&future=1&sort=debut');
  await page.waitForSelector('[data-pid="pm382.fPRIMAL"]');
  assert(await page.getByRole('radiogroup', { name: /^Mega/ }).getByRole('radio', { name: 'Only' }).isChecked(), 'old primal link opens as mega');
  assert(await chip('Missing').locator('input').isChecked() && !(await chip('Caught').locator('input').isChecked()), 'old status=0,1 opens as missing only');
  assert(!(await page.getByRole('heading', { level: 2 }).allInnerTexts()).some(h => /^20\d\d/.test(h)), 'old release-year sort is ignored');
  await page.goto(base + '/?costume=hide');
  await page.waitForSelector('[data-pid]');

  // register with import
  const email = `e2e${Date.now()}@example.com`;
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('supersecret1');
  assert(await page.getByText('Import my 3 locally tracked statuses').isVisible(), 'import checkbox offered');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('button', { name: 'Sign out' }).waitFor();
  const server = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(server.statuses.pm1 === 2 && server.statuses.pm4 === 3, 'local statuses imported on sign-up');

  const xxs = async () => (await page.evaluate(() => fetch('/api/me/status?checklist=xxs').then(r => r.json()))).statuses;
  assert((await xxs()).pm1 === 3, 'XXS checklist imported on sign-up');
  await page.waitForSelector('[data-pid]:not(:disabled)');
  await pick.selectOption('XXS');
  assert(await at('pm1') === '3', 'signed-in XXS checklist shows its own statuses');
  await page.locator('[data-pid="pm4"]').click();
  await pick.selectOption('Shiny');   // switching right after a click must not misfile it
  assert(await at('pm4') === '3', 'signed-in normal checklist is unchanged');
  await page.waitForTimeout(800);
  assert((await xxs()).pm4 === 2, 'click is saved to the checklist it was made on');

  // signed-in click is optimistic and synced
  const t7 = page.locator('[data-pid="pm7"]');
  await t7.click();
  await page.waitForSelector('[data-pid="pm7"][data-status="2"]', { timeout: 250 });
  assert(true, 'optimistic update (<250ms, before the batched PUT)');
  await page.waitForTimeout(800);
  const server2 = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(server2.statuses.pm7 === 2, 'batched PUT synced');

  // a click just before leaving the page is still saved
  await t7.click();
  await page.goto('about:blank');
  await page.waitForTimeout(500);
  await page.goto(base + '/');
  await page.waitForSelector('[data-pid]:not(:disabled)');
  const afterLeave = (await page.evaluate(() => fetch('/api/me/status').then(r => r.json()))).statuses.pm7;
  assert(afterLeave === 3, 'click right before leaving is saved');

  // tiles are locked while the account and its collection load
  let failStatus = true;
  const slow = async route => { await new Promise(r => setTimeout(r, 700)); await route.continue(); };
  await page.route('**/api/auth/me', slow);
  await page.route('**/api/me/status*', route => failStatus ? route.fulfill({ status: 500, json: { error: 'x' } }) : slow(route));
  const before = await page.evaluate(() => localStorage.getItem('shiny.status'));
  await page.goto(base + '/?costume=hide');
  await page.waitForSelector('[data-pid="pm7"]:disabled');
  await t7.click({ force: true });
  await t7.dispatchEvent('keydown', { key: '1' });
  const alert = page.getByRole('alert').filter({ hasText: 'Could not load your collection' });
  await alert.waitFor({ timeout: 20000 });
  assert(await t7.isDisabled(), 'tiles stay locked when the collection fails to load');
  failStatus = false;
  await alert.getByRole('button', { name: 'Retry' }).click();
  await page.waitForSelector('[data-pid="pm7"]:disabled');
  await t7.click({ force: true });
  await page.waitForSelector('[data-pid="pm7"][data-status="3"]:not(:disabled)');
  await page.waitForTimeout(600);
  const kept = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(kept.statuses.pm7 === 3 && kept.statuses.pm1 === 2, 'clicks while loading change nothing on the server');
  assert(await page.evaluate(() => localStorage.getItem('shiny.status')) === before, 'clicks while loading do not reach localStorage');
  await page.unroute('**/api/auth/me'); await page.unroute('**/api/me/status*');

  // preset
  await page.getByLabel('Preset name').fill('No costumes');
  await page.getByRole('button', { name: 'Save current filters' }).click();
  await page.waitForTimeout(500);
  const presets = await page.evaluate(() => fetch('/api/me/filters').then(r => r.json()));
  assert(presets.presets[0].query === 'costume=hide', 'preset saved to server');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.waitForFunction(() => location.search === '?costume=hide');
  assert(true, 'preset applies');

  // reload keeps server state; cookie flags
  await page.reload(); await page.waitForSelector('[data-pid="pm7"][data-status="3"]');
  assert(true, 'status persists after reload');
  const cookies = await ctx.cookies();
  assert(cookies.find(c => c.name === 'sid')?.httpOnly, 'session cookie is httpOnly');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('button', { name: 'Sign in' }).waitFor();
  assert(true, 'sign out');
  
  assert(errors.length === 0, 'no page errors ' + errors.join(';'));
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
