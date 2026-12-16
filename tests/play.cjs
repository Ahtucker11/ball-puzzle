const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require('playwright');

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome' });
});
after(async () => {
  await browser?.close();
});

async function setup(t, { touch = false, width = 1180, height = 720, noStorage = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(3500);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  // Drive real rendered frames at a chosen refresh rate without waiting in real time.
  await page.addInitScript((unavailable) => {
    if (unavailable)
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('Blocked');
        },
      });
    let next,
      now = 0;
    window.requestAnimationFrame = (func) => {
      next = func;
    };
    window.step = (frames, hz) => {
      for (let i = 0; i < frames; i++) next((now += 1000 / hz));
    };
  }, noStorage);
  const file = pathToFileURL(path.resolve(__dirname, '../index.html'));
  await page.goto(file.href);
  await page.waitForURL('**/ball-puzzle.html');
  const step = (frames, hz = 60) => page.evaluate(([frames, hz]) => window.step(frames, hz), [frames, hz]);
  const click = (selector) => page.locator(selector)[touch ? 'tap' : 'click']();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('ballpuzzle')));
  async function point(x, y) {
    const r = await page.locator('#game').boundingBox();
    return [r.x + (x * r.width) / 760, r.y + (y * r.height) / 520];
  }
  async function tap(x, y) {
    const pos = await point(x, y);
    if (touch) await page.touchscreen.tap(...pos);
    else await page.mouse.click(...pos);
  }
  async function place(type, x, y) {
    await click('[data-type="' + type + '"]');
    await tap(x, y);
  }
  await step(1);
  return { page, step, click, saved, point, tap, place };
}

test('a touch player can build and finish all five levels and keep their progress', async (t) => {
  const { page, step, click, saved, place } = await setup(t, { width: 390, height: 844, touch: true });
  await click('#playBtn');
  await click('#levelsBtn');
  assert.equal(await page.locator('#levelList button:disabled').count(), 4);
  await click('#levels [data-close]');
  for (let i = 0; i < 5; i++) {
    assert.equal(await page.locator('#levelNum').textContent(), 'Level ' + (i + 1) + ' of 5');
    if (i < 2) {
      await place('ramp', 38, 124);
      // Hot Floor – ramp below the start, fan next to the middle platform.
      if (i === 1) await place('fan', 480, 240);
    } else {
      await place('portal', 40, 120);
      await place('portal', 720, i === 4 ? 400 : 440);
    }
    await click('#testBtn');
    await step(330);
    assert.ok(await page.locator('#result').isVisible());
    const progress = await saved();
    assert.equal(progress.score, [110, 230, 330, 430, 530][i]);
    assert.equal(progress.completed.length, i + 1);
    await step(15);
    assert.deepEqual(await saved(), progress);
    await click('#next');
  }
  assert.equal(await page.locator('#levelList button:disabled').count(), 0);
  await page.reload();
  await click('#playBtn');
  assert.equal(await page.locator('#levelName').textContent(), 'The Gauntlet');
  assert.equal((await saved()).tracks[1].length, 2);
});

test('stopping or failing keeps the track, with no points for a partial run', async (t) => {
  const { page, click, step, saved, place } = await setup(t);
  await click('#playBtn');
  await place('ramp', 60, 100);
  await click('#testBtn');
  await step(90);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pauseBtn').innerText(), 'Resume');
  assert.ok(await page.locator('#shopBtn').isDisabled());
  assert.ok(await page.locator('#levelsBtn').isDisabled());
  await step(340);
  assert.equal(await page.locator('#coinCount').textContent(), '1 / 3 coins');
  await click('#testBtn');
  assert.equal((await saved()).score, 0);
  await click('#testBtn');
  await step(645, 120);
  await click('#next');
  await place('ramp', 60, 100);
  await click('#testBtn');
  await step(165, 30);
  assert.equal(await page.locator('#testBtn').innerText(), 'Test');
  assert.equal((await saved()).score, 110);
  assert.equal((await saved()).tracks[1].length, 1);
  await place('fan', 480, 240);
  await click('#testBtn');
  await step(150, 30);
  assert.equal((await saved()).score, 230);
});

test('cancel and undo restore pieces, drag moves them and blocked tiles stay clear', async (t) => {
  const { page, click, step, saved, tap, place, point } = await setup(t);
  await click('#playBtn');
  await place('ramp', 60, 100);
  const initial = (await saved()).tracks[0];
  await tap(60, 100);
  await click('#rotateBtn');
  await tap(200, 160);
  assert.match(await page.locator('#hint').innerText(), /taken/);
  await page.keyboard.press('Escape');
  await click('#testBtn');
  await step(10);
  await click('#testBtn');
  assert.deepEqual((await saved()).tracks[0], initial);
  await page.mouse.move(...(await point(60, 100)));
  await page.mouse.down();
  await page.mouse.move(...(await point(340, 100)), { steps: 4 });
  await page.mouse.up();
  assert.equal((await saved()).tracks[0][0].col, 7);
  await click('#undoBtn');
  assert.deepEqual((await saved()).tracks[0], initial);
  await tap(60, 100);
  await click('#removeBtn');
  assert.equal((await saved()).tracks[0].length, 0);
  await click('#undoBtn');
  await click('#clearBtn');
  await click('#undoBtn');
  assert.deepEqual((await saved()).tracks[0], initial);
  await place('fan', 720, 480);
  assert.match(await page.locator('#hint').innerText(), /taken/);
  await click('#cancelBtn');
  await place('spring', 40, 40);
  assert.match(await page.locator('#hint').innerText(), /taken/);
});

test('old saves, purchases and reversible upgrades survive a reload', async (t) => {
  const { page, click, saved } = await setup(t);
  await page.evaluate(() =>
    localStorage.setItem(
      'ballpuzzle',
      JSON.stringify({
        score: 130,
        completed: [0],
        unlocked: 1,
        ownedUP: ['magnet'],
        ownedSkins: ['default', 'ice'],
        activeSkin: 'ice',
      }),
    ),
  );
  await page.reload();
  await click('#playBtn');
  assert.equal(await page.locator('#levelName').innerText(), 'Hot Floor');
  await click('#shopBtn');
  await click('[aria-label="50 pts · Fire Ball"]');
  await click('[aria-label="80 pts · Super Bounce"]');
  await click('[aria-label="Turn off · Super Bounce"]');
  await page.reload();
  await click('#playBtn');
  const progress = await saved();
  assert.equal(progress.score, 0);
  assert.equal(progress.activeSkin, 'fire');
  assert.deepEqual(progress.ownedSkins.sort(), ['default', 'fire', 'ice']);
  assert.deepEqual(progress.ownedUP.sort(), ['bounce', 'magnet']);
  assert.deepEqual(progress.inactive, ['bounce']);
  await click('#shopBtn');
  assert.ok(await page.locator('[aria-label="Active · Fire Ball"]').isDisabled());
  assert.ok(await page.locator('[aria-label="Equip · Ice Ball"]').isEnabled());
  await click('[aria-label="Turn on · Super Bounce"]');
  assert.equal((await saved()).score, 0);
  assert.deepEqual((await saved()).inactive, []);
});

test('broken saved boards cannot block play', async (t) => {
  const { page, click, place, saved } = await setup(t);
  await page.evaluate(() =>
    localStorage.setItem(
      'ballpuzzle',
      JSON.stringify({
        score: 'a',
        current: 50,
        unlocked: -1,
        tracks: [[null, { type: 'bad' }, { type: 'portal', row: 0, col: 0, rotation: 0 }]],
      }),
    ),
  );
  await page.reload();
  await click('#playBtn');
  await place('fan', 100, 100);
  assert.equal((await saved()).tracks[0].length, 1);
  assert.equal((await saved()).score, 0);
});

test('free build works with keyboard input even when storage is blocked', async (t) => {
  const { page, click, step } = await setup(t, { noStorage: true });
  await click('#freeBtn');
  assert.equal(await page.locator('#levelName').innerText(), 'Free build');
  await page.locator('[data-type=fan]').focus();
  for (const key of ['Enter', 'ArrowRight', 'r', 'Enter', 't']) await page.keyboard.press(key);
  await step(15);
  assert.equal(await page.locator('#testBtn').innerText(), 'Stop');
  assert.equal(await page.locator('#storage').isVisible(), true);
  await click('#testBtn');
  assert.ok(await page.locator('#undoBtn').isEnabled());
});

test('canvas and controls fit a small phone in both orientations', async (t) => {
  const { page, click, tap, saved, place } = await setup(t, { touch: true, width: 320, height: 568 });
  await click('#playBtn');
  await place('fan', 120, 80);
  await tap(120, 80);
  await click('#rotateBtn');
  await tap(160, 80);
  assert.equal((await saved()).tracks[0][0].rotation, 1);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => document.documentElement.clientWidth === w, width, { polling: 25 });
    for (const selector of ['#game', '#testBtn', '#rotateBtn', '#shopBtn']) {
      const r = await page.locator(selector).boundingBox();
      assert.ok(
        r.width > 0 &&
          r.height > 0 &&
          r.x >= 0 &&
          r.y >= 0 &&
          r.x + r.width <= width + 1 &&
          r.y + r.height <= height + 1,
        selector + ' at ' + width,
      );
    }
  }
});
