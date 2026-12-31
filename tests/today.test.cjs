const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

const hub = process.env.PRACTICE_URL || 'http://127.0.0.1:8000/';
let browser;
before(async () => {
  browser = process.env.ENGINE === 'webkit' ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH }) :
    await chromium.launch({ executablePath: process.env.CHROME_PATH });
});
after(async () => browser?.close());
async function open(t) {
  const page = await browser.newPage({ ...devices['iPad Mini'], timezoneId: 'Australia/Sydney' });
  t.after(() => page.context().close());
  await page.clock.install({ time: new Date('2027-01-01T00:00:00Z') });
  await page.goto(hub);
  await page.getByRole('link', { name: 'Open today’s session' }).tap();
  await page.locator('#start:not(:disabled)').waitFor();
  return page;
}

test('All nine picture tiles are direct links above the optional map on a narrow phone', async t => {
  const page = await browser.newPage({ ...devices['iPhone 13'], javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  t.after(() => page.context().close());
  await page.goto(hub);
  const cta = await page.locator('.daily-start').boundingBox(), grid = await page.locator('.direct-trails').boundingBox();
  const world = await page.locator('.welcome').boundingBox();
  assert.ok(cta.y + cta.height < grid.y && grid.y + grid.height <= world.y);
  assert.equal(await page.locator('.lesson-link:visible svg').count(), 9);
  assert.equal(await page.locator('.lesson-link').evaluateAll(links => new Set(links.map(a => a.href)).size), 9);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('Rotating local-date packs use working generators and no puzzle repeats across phases', async t => {
  const page = await open(t);
  const packs = await page.evaluate(async () => {
    const { dailySkills, dailyRun } = await import('./daily-plan.js');
    const { puzzleKey } = await import('./practice-run.js');
    const route = [];
    for (let d = 1; d <= 27; d++) {
      const skills = await dailySkills(new Date(2027, 0, d));
      route.push(skills.map(s => s.name).join('|'));
      const seen = new Set(), run = dailyRun(skills);
      for (let phase = 0; phase < 3; phase++) {
        run.begin();
        for (let i = 0; i < 12; i++) {
          const item = run.draw();
          if (!item || !item.q.why) throw Error('Missing fresh puzzle or working');
          const key = puzzleKey(item.q);
          if (seen.has(key)) throw Error('Question repeated between stages');
          seen.add(key);
          if (phase === 2 && !i && item.id !== 1) throw Error('Did not revisit the missed skill first');
          run.record(phase !== 1 || item.id !== 1, 'sample');
        }
      }
    }
    return route;
  });
  assert.equal(new Set(packs).size, 27);
});

test('10 + 5 + 5 active minutes, child-started tests, deferred scoring and targeted fresh retries', async t => {
  const page = await open(t);
  await page.setViewportSize({ width: 320, height: 680 });
  const clock = page.locator('#clock'), prompt = page.locator('#prompt'), assist = page.locator('#ask-navi');
  await page.clock.fastForward(600000); // Reading the pack must not start the session.
  await page.locator('#start').tap();
  assert.equal(await clock.innerText(), '10:00');
  await page.clock.fastForward(60000);
  await page.locator('#pause').tap();
  const pausedTime = await clock.innerText();
  await page.clock.fastForward(900000);
  assert.equal(await clock.innerText(), pausedTime);
  assert.equal(await prompt.isVisible(), false);
  await page.locator('#pause').tap();

  const revised = [], puzzles = new Set();
  async function recordPuzzle() {
    const key = (await prompt.innerText()) + await page.locator('#visual').innerHTML();
    assert.equal(puzzles.has(key), false);
    puzzles.add(key);
  }
  for (let i = 0; i < 3; i++) {
    revised.push(await page.locator('#skill').innerText());
    await recordPuzzle();
    assert.ok(await assist.isVisible());
    if (i === 2) {
      await page.fill('#top', '999');
      await page.fill('#bottom', '1');
    } else await page.fill('#quantity', '999999');
    await page.locator('#submit').tap();
    assert.match(await page.locator('#verdict').innerText(), /Not correct/);
    await page.locator('#next').tap();
  }
  // Drive the same visibility path used when a device locks or switches tabs.
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable:true, value:true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hiddenTime = await clock.innerText();
  await page.clock.fastForward(600000);
  assert.equal(await clock.innerText(), hiddenTime);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.clock.fastForward(540000);
  assert.match(await page.locator('#review-title').innerText(), /Revision.*complete/);
  assert.equal(await page.locator('#results details').count(), 3);
  await page.clock.fastForward(900000);
  assert.ok(await page.locator('#break').isVisible());
  await page.locator('#advance').tap();
  assert.equal(await clock.innerText(), '5:00');
  assert.equal(await assist.isVisible(), false);
  for (let i = 0; i < 3; i++) {
    assert.equal(await page.locator('#skill').innerText(), revised[i]);
    await recordPuzzle();
    if (!i) {
      const [a,b] = (await prompt.innerText()).match(/\d+(?:\.\d+)?/g).map(Number);
      await page.fill('#quantity', ((Math.round(a*100)+Math.round(b*100))/100).toString());
    } else if (i === 1) await page.fill('#quantity', '999999');
    else {
      const [stars,moons] = (await page.locator('#visual svg').first().getAttribute('aria-label')).match(/\d+/g).map(Number);
      await page.fill('#top', String(stars-1));
      await page.fill('#bottom', String(stars+moons-1));
    }
    await page.locator('#submit').tap();
    assert.equal(await page.locator('#feedback').isVisible(), false);
  }
  await page.clock.fastForward(300000);
  assert.match(await page.locator('#results').innerText(), /2 correct out of 3 answered/);
  assert.match(await page.locator('#next-note').innerText(), /Metric length/);
  await page.clock.fastForward(900000);
  await page.locator('#advance').tap();
  assert.equal(await page.locator('#skill').innerText(), revised[1]);
  await recordPuzzle();
  await page.locator('#submit').tap(); // Invalid and unanswered questions do not count.
  assert.match(await page.locator('#error').innerText(), /number/);
  await page.clock.fastForward(300000);
  assert.match(await page.locator('#review-title').innerText(), /Session complete/);
  assert.match(await page.locator('#results').innerText(), /Quick Test 2: No answers submitted/);
  assert.equal(await page.locator('#advance').isVisible(), false);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('A quiet revision and an empty first test still produce a fair, fresh second test', async t => {
  const page = await open(t);
  await page.locator('#start').tap();
  const skill = await page.locator('#skill').innerText();
  const prompts = [await page.locator('#prompt').innerText()];
  for (const duration of [600000, 300000]) {
    await page.clock.fastForward(duration);
    assert.match(await page.locator('#results').innerText(), /No answers submitted/);
    await page.locator('#advance').tap();
    assert.equal(await page.locator('#skill').innerText(), skill);
    prompts.push(await page.locator('#prompt').innerText());
  }
  assert.equal(new Set(prompts).size, 3);
});
