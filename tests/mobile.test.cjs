const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

const engine = process.env.ENGINE || 'chromium';
const hub = process.env.PRACTICE_URL || 'http://127.0.0.1:8000/';
const url = new URL('bodmas.html', hub).href;
let browser;
before(async () => {
  browser = engine === 'webkit' ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH }) :
    await chromium.launch({ executablePath: process.env.CHROME_PATH });
});
after(async () => { await browser?.close(); });

test('Navi high-fives and previews lessons with a mouse, keyboard or touch; both lessons link home', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.goto(hub);
  const highFive = page.getByRole('button', { name: 'Give Navi a high five' });
  await highFive.focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#greeting').innerText(), /how many pairs/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#high-five .navi-hand').evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
  await page.keyboard.press('Space');
  assert.match(await page.locator('#greeting').innerText(), /Two pairs/);
  assert.equal(await page.locator('#high-five .navi-hand').evaluate(el => el.getAnimations().length), 0);
  const previews = page.locator('.preview');
  await page.getByRole('link', { name: 'Open BODMAS' }).hover();
  assert.ok(await page.locator('#bodmas-peek').isVisible());
  await previews.nth(1).focus();
  assert.ok(await page.locator('#fraction-peek').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#fraction-peek').isVisible(), false);
  const tablet = await browser.newPage(devices['iPad Mini']);
  t.after(() => tablet.context().close());
  await tablet.goto(hub);
  for (const [i, title] of ['BODMAS Practice', 'Fraction Studio'].entries()) {
    await tablet.locator('.preview').nth(i).tap();
    assert.ok(await tablet.locator('.peek').nth(i).isVisible());
    await tablet.locator('.lesson-link').nth(i).tap();
    await tablet.waitForURL(new URL(i ? 'fractions.html' : 'bodmas.html', hub).href);
    assert.equal(await tablet.locator('h1').innerText(), title);
    await tablet.getByRole('link', { name: 'MathHub home' }).tap();
    await tablet.locator('.welcome').waitFor();
  }
});

test('Fraction generators and equivalent answers agree with integer arithmetic', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.goto(hub);
  await page.evaluate(async () => {
    const { compare, parseAnswer, createPractice, format } = await import('./fraction-math.js');
    const next = createPractice();
    for (const mode of ['add', 'subtract', 'add-mixed', 'subtract-mixed', 'bigger', 'smaller']) {
      const recent = [];
      for (let i = 0; i < 500; i++) {
        const { a, b, d, left, right, answer } = next(mode);
        const key = `${format(a)}:${format(b)}`;
        if (recent.includes(key)) throw Error('Repeated ' + key);
        recent.push(key);
        if (recent.length > 8) recent.shift();
        if ((a.n >= a.d) !== mode.endsWith('mixed') || (b.n >= b.d) !== mode.endsWith('mixed')) throw Error('Wrong operand type');
        if (d > 12 || !Number.isInteger(left) || !Number.isInteger(right) ||
            left * a.d !== a.n * d || right * b.d !== b.n * d) throw Error('Invalid common pieces');
        const expected = mode === 'bigger' ? Math.max(left, right) : mode === 'smaller' ? Math.min(left, right) :
          mode.startsWith('add') ? left + right : left - right;
        if (expected < 0 || answer.n * d !== expected * answer.d ||
            compare(parseAnswer(format(answer)), answer)) throw Error('Wrong answer: ' + key);
      }
    }
    for (const invalid of ['1/0', '1 /', '1 3/2', '1.2', 'hello', '']) {
      if (parseAnswer(invalid) !== null) throw Error('Accepted ' + invalid);
    }
    for (const valid of ['1 1/2', '6/4', ' 3 / 2 ']) {
      if (compare(parseAnswer(valid), { n: 3, d: 2 })) throw Error('Rejected ' + valid);
    }
  });
});

test('Fraction Studio grades all six skills and draws the student’s review at phone width', async t => {
  const page = await browser.newPage(devices['iPhone 13']);
  t.after(() => page.context().close());
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.install();
  await page.goto(new URL('fractions.html', hub).href);
  const count = text => {
    const [whole, part] = text.split(' ').length === 2 ? text.split(' ') : ['0', text];
    const [n, d] = part.split('/').map(Number);
    return [Number(whole) * d + n, d];
  };
  for (const mode of ['add', 'subtract', 'add-mixed', 'subtract-mixed', 'bigger', 'smaller']) {
    const tile = page.locator(`input[name="skill"][value="${mode}"]`);
    await tile.tap();
    assert.ok(await tile.isChecked());
    const box = await tile.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    const comparison = mode === 'bigger' || mode === 'smaller';
    for (const correct of [false, true]) {
      const question = await page.locator('#question').getAttribute('aria-label');
      const [a, b] = question.match(/(?:\d+ )?\d+\/\d+/g).map(count);
      if (comparison) {
        const leftBigger = a[0] * b[1] > b[0] * a[1];
        const leftCorrect = leftBigger === (mode === 'bigger');
        await page.locator(leftCorrect === correct ? '#left-choice' : '#right-choice').tap();
      } else {
        const sign = mode.startsWith('add') ? 1 : -1;
        const n = a[0] * b[1] + sign * b[0] * a[1];
        await page.fill('#value', correct ? `${2 * n}/${2 * a[1] * b[1]}` : '0');
        await page.locator('#fraction-form button').tap();
      }
      assert.equal(await page.locator('#outcome').innerText(), correct ? 'You’ve got it!' : 'Let’s look at the pieces.');
      const rows = page.locator('#models figure');
      for (const [i, [n, d]] of [a, b].entries()) {
        const scale = await rows.nth(i).locator('.whole').first().locator('i').count();
        assert.equal(await rows.nth(i).locator('.filled').count(), n * scale / d);
      }
      if (!comparison) {
        const d = await rows.nth(2).locator('.whole').first().locator('i').count();
        const addition = mode.startsWith('add');
        assert.equal(await rows.nth(2).locator(addition ? '.extra' : '.removed').count(), b[0] * d / b[1]);
        assert.equal(await rows.nth(2).locator('.filled').count(), a[0] * d / a[1] - (addition ? 0 : b[0] * d / b[1]));
      }
      if (await page.locator('#cuts').isVisible()) {
        await page.locator('#cuts').tap();
        for (const [i, [n, d]] of [a, b].entries()) {
          assert.equal(await rows.nth(i).locator('.whole').first().locator('i').count(), d);
          assert.equal(await rows.nth(i).locator('.filled').count(), n);
        }
      }
      await page.clock.fastForward(60000);
      assert.equal(await page.locator('#question').getAttribute('aria-label'), question);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#another').tap();
      assert.equal(await rows.count(), 0);
    }
  }
});

test('Clues follow the current puzzle without grading it; changing a game clears the old clue', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.goto(url);
  const ask = page.getByRole('button', { name: 'Ask Navi for a clue' }), bubble = page.locator('#navi-clue');
  await ask.click();
  const firstMove = /Try (.+?) first/.exec(await bubble.innerText())[1];
  assert.ok((await page.locator('#question').innerText()).includes(firstMove));
  assert.ok(await page.locator('#answer').isEnabled());
  assert.equal(await page.locator('#correct').innerText(), '0');
  await ask.click();
  assert.equal(await bubble.isVisible(), false);
  await page.goto(new URL('fractions.html', hub).href);
  await ask.click();
  assert.match(await bubble.innerText(), /Join the filled pieces/);
  await page.locator('input[value="add"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.locator('input[value="subtract"]').isChecked());
  assert.equal(await bubble.isVisible(), false);
  await ask.click();
  assert.match(await bubble.innerText(), /Cross out the second amount/);
  await page.fill('#value', '9999');
  await page.locator('#fraction-form button').click();
  assert.equal(await ask.isVisible(), false);
  await page.locator('#another').click();
  assert.equal(await ask.getAttribute('aria-expanded'), 'false');
});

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
