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
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '/');
  await page.waitForSelector('.tile');
  const t1 = page.locator('.tile[data-pid="pm1"]');
  await t1.click(); await t1.click();               // -> 2 (own)
  assert((await t1.getAttribute('class')).includes('status-2'), 'click cycles to own');
  await page.locator('.tile[data-pid="pm4"]').focus();
  await page.keyboard.press('Enter');                // -> 1
  await page.keyboard.press('3');                    // -> 3
  assert((await page.locator('.tile[data-pid="pm4"]').getAttribute('class')).includes('status-3'), 'keyboard Enter + digit');
  assert((await page.locator('.tile[data-pid="pm4"]').getAttribute('aria-label')).includes('extra'), 'aria label has status');
  const ls = await page.evaluate(() => JSON.parse(localStorage.getItem('shiny.status')).state.statuses);
  assert(ls.pm1 === 2 && ls.pm4 === 3, 'anonymous statuses in localStorage');
  assert((await page.locator('.stats').innerText()).includes('2/1426'), 'header counts update');

  // filter via panel: hide costumes
  await page.getByRole('radiogroup', { name: /^Costumes/ }).getByRole('radio', { name: 'Hide' }).check();
  await page.waitForFunction(() => location.search.includes('costume=hide'));
  await page.waitForFunction(() => !document.querySelector('.tile[data-pid="pm1.fFALL_2019"]'));
  assert(true, 'costume=hide written to URL and applied');
  // missing only
  await page.getByRole('button', { name: 'Missing only' }).click();
  await page.waitForFunction(() => !document.querySelector('.tile[data-pid="pm1"]'));
  assert((await page.evaluate(() => location.search)).includes('status=0%2C1'), 'missing only hides owned');
  await page.getByRole('button', { name: 'All', exact: true }).click();

  // register with import
  const email = `e2e${Date.now()}@example.com`;
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('supersecret1');
  assert(await page.getByText('Import my 2 locally tracked statuses').isVisible(), 'import checkbox offered');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('button', { name: 'Sign out' }).waitFor();
  const server = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(server.statuses.pm1 === 2 && server.statuses.pm4 === 3, 'local statuses imported on sign-up');

  // signed-in click is optimistic and synced
  const t7 = page.locator('.tile[data-pid="pm7"]');
  await t7.click();
  await page.waitForSelector('.tile[data-pid="pm7"].status-1', { timeout: 250 });
  assert(true, 'optimistic update (<250ms, before the batched PUT)');
  await page.waitForTimeout(800);
  const server2 = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(server2.statuses.pm7 === 1, 'batched PUT synced');

  // a click just before leaving the page is still saved
  await t7.click();
  await page.goto('about:blank');
  await page.waitForTimeout(500);
  await page.goto(base + '/');
  await page.waitForSelector('.tile:not(:disabled)');
  const afterLeave = (await page.evaluate(() => fetch('/api/me/status').then(r => r.json()))).statuses.pm7;
  assert(afterLeave === 2, 'click right before leaving is saved');

  // tiles are locked while the account and its collection load
  let failStatus = true;
  const slow = async route => { await new Promise(r => setTimeout(r, 700)); await route.continue(); };
  await page.route('**/api/auth/me', slow);
  await page.route('**/api/me/status', route => failStatus ? route.fulfill({ status: 500, json: { error: 'x' } }) : slow(route));
  const before = await page.evaluate(() => localStorage.getItem('shiny.status'));
  await page.goto(base + '/?costume=hide');
  await page.waitForSelector('.tile[data-pid="pm7"]:disabled');
  await t7.click({ force: true });
  await t7.dispatchEvent('keydown', { key: '2' });
  const alert = page.getByRole('alert').filter({ hasText: 'Could not load your collection' });
  await alert.waitFor({ timeout: 20000 });
  assert(await t7.isDisabled(), 'tiles stay locked when the collection fails to load');
  failStatus = false;
  await alert.getByRole('button', { name: 'Retry' }).click();
  await page.waitForSelector('.tile[data-pid="pm7"]:disabled');
  await t7.click({ force: true });
  await page.waitForSelector('.tile[data-pid="pm7"].status-2:not(:disabled)');
  await page.waitForTimeout(600);
  const kept = await page.evaluate(() => fetch('/api/me/status').then(r => r.json()));
  assert(kept.statuses.pm7 === 2 && kept.statuses.pm1 === 2, 'clicks while loading change nothing on the server');
  assert(await page.evaluate(() => localStorage.getItem('shiny.status')) === before, 'clicks while loading do not reach localStorage');
  await page.unroute('**/api/auth/me'); await page.unroute('**/api/me/status');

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
  await page.reload(); await page.waitForSelector('.tile[data-pid="pm7"].status-2');
  assert(true, 'status persists after reload');
  const cookies = await ctx.cookies();
  assert(cookies.find(c => c.name === 'sid')?.httpOnly, 'session cookie is httpOnly');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('button', { name: 'Sign in' }).waitFor();
  assert(true, 'sign out');
  
  assert(errors.length === 0, 'no page errors ' + errors.join(';'));
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
