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
  const joke = page.getByRole('button', { name: 'Ask Navi for a joke' });
  await joke.click();
  const setup = await page.locator('#punchline').innerText();
  await page.getByRole('button', { name: 'Tell me the punchline!' }).click();
  assert.notEqual(await page.locator('#punchline').innerText(), setup);
  const boat = page.getByRole('button', { name: 'Fraction Cove' });
  await boat.hover();
  assert.match(await page.locator('#greeting').innerText(), /sail is open/);
  await boat.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#invitations a').first().evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Escape');
  assert.equal(await boat.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#invitations a').count(), 0);
  const tablet = await browser.newPage(devices['iPad Mini']);
  t.after(() => tablet.context().close());
  await tablet.goto(hub);
  for (const [area, place, activity, path, title] of [
    ['Mountain ridge', 'Bracket Mountain', 'Start the BODMAS climb', 'bodmas.html', 'BODMAS Practice'],
    ['Waterfront', 'Fraction Cove', 'Find the bigger share', 'fractions.html?skill=bigger', 'Fraction Studio']
  ]) {
    await tablet.getByRole('button', {name:area}).tap();
    await tablet.getByRole('button', {name:place}).tap();
    await tablet.getByRole('link', {name:activity}).tap();
    await tablet.waitForURL(new URL(path, hub).href);
    assert.equal(await tablet.locator('h1').innerText(), title);
    if (title === 'Fraction Studio') assert.ok(await tablet.locator('input[value=bigger]').isChecked());
    await tablet.getByRole('link', { name: 'MathHub home' }).tap();
    await tablet.locator('.glider').waitFor();
    assert.ok((await tablet.locator('#greeting').innerText()).includes(`back from ${place}`));
  }
});

test('All nine landmarks have real activities; the small-screen scene reframes and respects reduced motion', async t => {
  const context = await browser.newContext({ ...devices['iPhone 13'], reducedMotion:'reduce' });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.setViewportSize({width:320,height:680});
  await page.goto(hub);
  const visited = new Set();
  for (const region of ['Waterfront','Mountain ridge','Village green']) {
    await page.getByRole('button',{name:region}).tap();
    for (let i=0;i<3;i++) {
      const landmark=page.locator('.landmark:visible');
      assert.equal(await landmark.count(),1);
      visited.add(await landmark.getAttribute('data-place'));
      await landmark.tap();
      assert.equal(await landmark.getAttribute('aria-pressed'),'true');
      assert.equal(await landmark.locator('.part').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
      const urls=await page.locator('#invitations a').evaluateAll(nodes=>nodes.map(el=>el.href));
      assert.ok(urls.length);
      for (const url of urls) {
        const lesson=await page.context().newPage();
        try {
          await lesson.goto(url);
          const target=new URL(url);
          if(target.searchParams.has('skill')) assert.equal(await lesson.locator('[name=skill]:checked').inputValue(),target.searchParams.get('skill'));
          else if(target.searchParams.has('activity')) assert.equal(await lesson.locator('#tiles label:has(:checked)').innerText(),target.searchParams.get('activity'));
          else await lesson.locator('#question').waitFor();
        } finally { await lesson.close(); }
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      await page.getByRole('button',{name:'Next landmark'}).tap();
    }
  }
  assert.equal(visited.size,9);
  assert.equal(await page.locator('.drifting-cloud').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await page.locator('#motion').isVisible(),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('button',{name:'Pause scenery'}).tap();
  assert.equal(await page.locator('.drifting-cloud').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.getByRole('button',{name:'Resume scenery'}).tap();
  assert.notEqual(await page.locator('.drifting-cloud').evaluate(el=>getComputedStyle(el).animationName),'none');
});

test('Fraction generators and equivalent answers agree with integer arithmetic', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.goto(hub);
  await page.evaluate(async () => {
    const { createPractice, format } = await import('./fraction-math.js');
    const next = createPractice();
    for (const mode of ['add', 'subtract', 'add-mixed', 'subtract-mixed', 'bigger', 'smaller']) {
      const seen = new Set();
      for (let i = 0; i < 500; i++) {
        const q = next(mode);
        if (!q) break;
        const { a, b, d, left, right, answer } = q;
        const key = [format(a),format(b)].sort().join(':');
        if (seen.has(key)) throw Error('Repeated ' + key);
        seen.add(key);
        if ((a.n >= a.d) !== mode.endsWith('mixed') || (b.n >= b.d) !== mode.endsWith('mixed')) throw Error('Wrong operand type');
        if (d > 12 || !Number.isInteger(left) || !Number.isInteger(right) ||
            left * a.d !== a.n * d || right * b.d !== b.n * d) throw Error('Invalid common pieces');
        const expected = mode === 'bigger' ? Math.max(left, right) : mode === 'smaller' ? Math.min(left, right) :
          mode.startsWith('add') ? left + right : left - right;
        if (expected < 0 || answer.n * d !== expected * answer.d) throw Error('Wrong answer: ' + key);
      }
      if(seen.size<50) throw Error(`Too few puzzles in ${mode}`);
      if (seen.size<500 && next(mode)!==null) throw Error('Exhausted activity replayed');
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
        if (correct) {
          await page.fill('#top', String(2 * n));
          await page.fill('#bottom', String(2 * a[1] * b[1]));
        } else await page.fill('#wholes', '0');
        await page.locator('#fraction-form button').tap();
      }
      assert.match(await page.locator('#outcome').innerText(), correct ? /^Correct!/ : /^Not correct yet/);
      if (correct) {
        assert.ok(await page.locator('.win-sticker').isVisible());
        assert.notEqual(await page.locator('#confetti i').first().evaluate(el => getComputedStyle(el).animationName), 'none');
        if (!comparison) assert.match(await page.locator('#form-tip').innerText(), /Divide the top and bottom/);
      }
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

test('Mixed-number builder keeps incomplete entries editable and coaches equivalent forms', async t => {
  const page = await browser.newPage({ ...devices['iPad Mini'], reducedMotion: 'reduce' });
  t.after(() => page.context().close());
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto(new URL('fractions.html', hub).href);
  const mixed = page.locator('input[value="add-mixed"]');
  await mixed.tap();
  assert.equal(await page.locator('#question').getAttribute('aria-label'), '1 1/6 + 1 1/2 = ?');
  const submit = page.getByRole('button', { name: 'Check answer' });
  await page.fill('#wholes', '2');
  await page.fill('#top', '4');
  await submit.tap();
  assert.ok(await page.locator('#bottom').evaluate(el => el === document.activeElement));
  await page.fill('#bottom', '0');
  await submit.tap();
  assert.equal(await page.locator('#fraction-review').isVisible(), false);
  assert.equal(await page.inputValue('#top'), '4');
  await page.fill('#bottom', '6');
  await submit.tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct!/);
  assert.match(await page.locator('#form-tip').innerText(), /2 4\/6 = 2 2\/3/);
  assert.equal(await page.locator('.win-sticker').evaluate(el => getComputedStyle(el).animationName), 'none');
  assert.equal(await page.locator('#confetti').isVisible(), false);
  await page.locator('#another').tap();
  assert.deepEqual(await page.locator('.part-grid input').evaluateAll(inputs => inputs.map(i => i.value)), ['', '', '']);

  const results = await page.evaluate(async () => {
    const { readParts } = await import('./fraction-math.js');
    return [
      readParts('', '8', '3'), readParts('2', '', ''), readParts('0', '', ''),
      readParts('', '', ''), readParts('', '', '4'), readParts('', '3/4', '4'),
      readParts('1', '1', '2')
    ];
  });
  assert.deepEqual(results[0].value, { n: 8, d: 3 });
  assert.match(results[0].tip, /Mixed number: 2 2\/3/);
  assert.deepEqual(results[1].value, { n: 2, d: 1 });
  assert.deepEqual(results[2].value, { n: 0, d: 1 });
  assert.ok(results.slice(3, 6).every(r => r.error));
  assert.deepEqual(results[6].value, { n: 3, d: 2 });
  assert.match(results[6].tip, /simplest form/);
});

test('Clues follow the current puzzle without grading it; changing a game clears the old clue', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.goto(url);
  const ask = page.getByRole('button', { name: 'Talk to Navi' }), bubble = page.locator('#navi-clue');
  await ask.click();
  const firstMove = /Try (.+?) first/.exec(await bubble.innerText())[1];
  assert.ok((await page.locator('#question').innerText()).includes(firstMove));
  assert.ok(await page.locator('#answer').isEnabled());
  assert.equal(await page.locator('#correct').innerText(), '0');
  await ask.click();
  assert.equal(await bubble.isVisible(), false);
  await page.goto(new URL('fractions.html', hub).href);
  assert.equal(await page.locator('#joke').count(), 0);
  await page.locator('#fraction-form button').click();
  assert.match(await bubble.innerText(), /work through this one together/);
  assert.equal(await page.locator('#top').evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Escape');
  assert.equal(await bubble.isVisible(), false);
  await page.locator('#fraction-form button').click();
  assert.equal(await bubble.isVisible(), false);
  await ask.click();
  assert.match(await bubble.innerText(), /Join the filled pieces/);
  await page.getByRole('button', { name: 'Close Navi’s help' }).click();
  assert.equal(await ask.evaluate(el => el === document.activeElement), true);
  await ask.click();
  await page.locator('input[value="add"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.locator('input[value="subtract"]').isChecked());
  assert.equal(await bubble.isVisible(), false);
  await ask.click();
  assert.match(await bubble.innerText(), /Cross out the second amount/);
  await page.fill('#wholes', '9999');
  await page.locator('#fraction-form button').click();
  assert.equal(await ask.isVisible(), false);
  await page.locator('#another').click();
  assert.equal(await ask.getAttribute('aria-expanded'), 'false');
});

test('Home follows the local clock across theme boundaries and links straight to the trails', async t => {
  const page = await browser.newPage({ ...devices['iPad Mini'], timezoneId: 'Australia/Sydney' });
  t.after(() => page.context().close());
  await page.clock.install({ time: new Date('2026-12-20T17:59:50Z') }); // 04:59:50 in Sydney
  await page.goto(hub);
  const backgrounds = new Set();
  for (const [elapsed, sky, label] of [[0,'night','stargazer'],[11000,'morning','morning'],
    [7*3600000,'day','afternoon'],[5*3600000,'evening','evening'],[3*3600000,'night','stargazer']]) {
    if (elapsed) await page.clock.fastForward(elapsed);
    await page.waitForFunction(value => document.documentElement.dataset.sky === value, sky);
    assert.ok((await page.locator('#day-greeting').textContent()).includes(label));
    assert.equal(await page.locator('.night-sky').isVisible(), sky === 'night');
    backgrounds.add(await page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor));
  }
  assert.equal(backgrounds.size, 4);
  await page.getByRole('link', { name: 'Choose a trail' }).tap();
  assert.equal(new URL(page.url()).hash, '#trails');
});

// Independent arithmetic oracle for the displayed expression, not its generating tree.
function solve(expression) {
  let text = expression.split(' =')[0].replace(/(\d+)²/g, (_, n) => n * n)
    .replace(/(\d+)³/g, (_, n) => n ** 3)
    .replace(/√(\d+)/g, (_, n) => Math.sqrt(n))
    .replace(/∛(\d+)/g, (_, n) => Math.cbrt(n));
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

test('Generated powers and exact roots agree with the displayed workings', async t => {
  const page = await browser.newPage();
  t.after(() => page.context().close());
  await page.addInitScript(() => {
    let seed = 41;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  });
  await page.addInitScript({ content: `window.testAnswer = ${solve};` });
  await page.goto(url);
  await page.waitForFunction(() => document.getElementById('question').textContent !== '');
  const seen = await page.evaluate(() => {
    const found = new Set(), shown = new Set();
    for (let i = 0; i < 2200; i++) {
      const read = id => document.getElementById(id);
      const text = read('question').textContent, expected = window.testAnswer(text);
      if (shown.has(text)) throw Error('Repeated climb: ' + text);
      shown.add(text);
      read('answer').value = '99999';
      read('form').requestSubmit();
      if (!Number.isInteger(expected) || expected < 0 || expected > 200 ||
          Number(read('result').textContent) !== expected) throw Error(`Bad grade: ${text}`);
      const steps = [...document.querySelectorAll('#steps strong')].map(e => e.textContent);
      for (const step of steps) {
        if (window.testAnswer(step) !== Number(step.split(' = ')[1])) throw Error(`Bad step: ${step}`);
      }
      for (const symbol of text.match(/[²³√∛]/g) || []) {
        if (!steps.some(s => s.includes(symbol))) throw Error(`No worked order for ${text}`);
        found.add(symbol);
      }
      read('next').click();
    }
    return [...found];
  });
  assert.deepEqual(new Set(seen), new Set(['²', '³', '√', '∛']));
});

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
    assert.match(await page.locator('#review-title').innerText(), /^Not correct yet/);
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
      assert.match(await page.locator('#feedback').innerText(), /^Correct!/);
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
      // Sample the empty, painted question view, not a just-detached review still awaiting paint.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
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
    await rounds(3000);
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
