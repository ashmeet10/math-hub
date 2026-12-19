const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

const engine = process.env.ENGINE || 'chromium';
const url = process.env.PRACTICE_URL || 'http://127.0.0.1:8000/';
let browser;
before(async () => {
  browser = engine === 'webkit' ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH }) :
    await chromium.launch({ executablePath: process.env.CHROME_PATH });
});
after(async () => { await browser?.close(); });

// Independent arithmetic oracle for the displayed expression, not its generating tree.
function solve(expression) {
  let text = expression.split(' =')[0].replace(/(\d+)²/g, (_, n) => n * n);
  while (text.includes('(')) {
    text = text.replace(/\(([^()]+)\)/g, (_, inner) => solve(inner));
  }
  const tokens = text.trim().split(/\s+/);
  let sum = 0, term = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const n = Number(tokens[i + 1]);
    switch (tokens[i]) {
      case '×': term *= n; break;
      case '÷': term /= n; break;
      case '+': sum += term; term = n; break;
      case '−': sum += term; term = -n; break;
      default: throw new Error('Unexpected expression: ' + expression);
    }
  }
  return sum + term;
}

for (const [device, narrow] of [['iPad Mini'], ['iPad Mini landscape'], ['iPhone 13'], ['iPhone 13', 320]]) {
  test(`Review, feedback and touch layout: ${device}${narrow ? ' narrow' : ''}`, async (t) => {
    const page = await browser.newPage({ ...devices[device], reducedMotion: 'no-preference' });
    t.after(() => page.context().close());
    if (narrow) await page.setViewportSize({ width: narrow, height: 568 });
    await page.clock.install();
    await page.goto(url);
    const question = page.locator('#question'), input = page.locator('#answer');
    const first = await question.innerText();
    async function checkLayout(button) {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const box = await button.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
    }
    await checkLayout(page.locator('#submit'));
    await input.fill('99999');
    await input.press('Enter');
    await page.clock.fastForward(60000);
    assert.equal(await question.innerText(), first);
    const answer = solve(first);
    assert.equal(await page.locator('#result').innerText(), String(answer));
    assert.equal(await page.locator('#attempt').innerText(), '99999');
    const workings = await page.locator('#steps strong').allTextContents();
    assert.ok(workings.length >= 2);
    for (const equation of workings) assert.equal(solve(equation), Number(equation.split(' = ')[1]));
    assert.equal(Number(workings.at(-1).split(' = ')[1]), answer);
    for (const line of await page.locator('#steps small').allTextContents()) {
      assert.equal(solve(line.slice('Now: '.length)), answer);
    }
    assert.equal(await page.locator('#review-title').evaluate(el => el === document.activeElement), true);
    await checkLayout(page.locator('#next'));
    await page.locator('#next').tap();
    assert.notEqual(await question.innerText(), first);
    assert.equal(await page.locator('#wrong').innerText(), '1');
    assert.equal(await page.locator('#steps li').count(), 0);

    const motions = [];
    for (let i = 0; i < 12; i++) {
      const text = await question.innerText();
      await input.fill(String(solve(text)));
      await page.locator('#submit').tap();
      const motion = await page.locator('#confetti i').first().evaluate(el => getComputedStyle(el).animationName);
      assert.notEqual(motion, 'none');
      motions.push(motion);
      await page.clock.fastForward(2000);
      assert.notEqual(await question.innerText(), text);
    }
    assert.equal(new Set(motions.slice(0, 11)).size, 11);
    assert.notEqual(motions[10], motions[11]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await input.fill(String(solve(await question.innerText())));
    await page.locator('#submit').tap();
    assert.ok(await page.locator('#feedback').isVisible());
    assert.equal(await page.locator('#confetti').isVisible(), false);
    await page.clock.fastForward(2000);
    assert.equal(await input.isEnabled(), true);
  });
}

for (const device of ['iPad Mini', 'iPhone 13']) {
  test(`Post-GC memory under mixed rounds: ${device}`, { skip: engine !== 'chromium' }, async (t) => {
    const page = await browser.newPage(devices[device]);
    t.after(() => page.context().close());
    await page.addInitScript({ content: `window.testAnswer = ${solve};` });
    await page.addInitScript(() => {
      const schedule = window.setTimeout.bind(window);
      window.setTimeout = (fn, delay, ...args) => schedule(fn, Math.min(1, delay), ...args);
    });
    await page.goto(url);
    const cdp = await page.context().newCDPSession(page);
    async function sample() {
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
      return { usedSize, nodes, jsEventListeners };
    }
    async function rounds(count) {
      await page.evaluate(async (n) => {
        const byId = id => document.getElementById(id);
        for (let i = 0; i < n; i++) {
          const right = i % 4 === 0;
          byId('answer').value = right ? window.testAnswer(byId('question').textContent) : '99999';
          byId('form').requestSubmit();
          if (right) {
            if (!byId('card').classList.contains('correct')) throw new Error('Wrong classification');
            byId('confetti').getBoundingClientRect();
            await new Promise(resolve => setTimeout(resolve, 1));
          } else {
            if (byId('review').hidden) throw new Error('Missing review');
            byId('next').click();
          }
        }
      }, count);
    }
    await rounds(3000); // Fill the generator's bounded history before measuring growth.
    const baseline = await sample();
    for (let batch = 1; batch <= 3; batch++) {
      await rounds(1000);
      const now = await sample();
      const growth = now.usedSize - baseline.usedSize;
      t.diagnostic(`${3000 + batch * 1000} rounds: heap ${now.usedSize} B (${growth} B vs warm), ` +
        `${now.nodes} DOM nodes, ${now.jsEventListeners} listeners`);
      assert.ok(growth < 1024 * 1024, 'Retained JS heap grew by at least 1 MiB');
      assert.ok(now.nodes <= baseline.nodes + 5, 'DOM nodes accumulating');
      assert.ok(now.jsEventListeners <= baseline.jsEventListeners + 2, 'Event listeners accumulating');
    }
    assert.equal(await page.locator('#round').textContent(), '6001');
  });
}
