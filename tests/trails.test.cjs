const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

const hub = process.env.PRACTICE_URL || 'http://127.0.0.1:8000/';
let browser;
before(async () => {
  browser =
    process.env.ENGINE === 'webkit'
      ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
      : await chromium.launch({ executablePath: process.env.CHROME_PATH });
});
after(async () => {
  await browser?.close();
});
async function visit(t, trail, device = 'iPad Mini') {
  const page = await browser.newPage(devices[device]);
  t.after(() => page.context().close());
  if (device === 'iPhone 13') await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(hub);
  if (trail) {
    await page.getByRole('link', { name: `Open ${trail}` }).tap();
    await page.locator('#prompt').waitFor();
  }
  return page;
}

for (const trail of ['measurement', 'space', 'statistics', 'probability']) {
  test(`Map → ${trail}: every activity opens, has a clue and fits a narrow phone`, async (t) => {
    const page = await visit(t, trail, 'iPhone 13');
    const tiles = page.locator('#tiles input');
    assert.ok((await tiles.count()) >= 4);
    for (const tile of await tiles.all()) {
      await tile.tap();
      assert.ok(await tile.isChecked());
      assert.ok((await page.locator('#prompt').innerText()).length > 8);
      await page.locator('#ask-navi').tap();
      assert.ok(await page.locator('#navi-clue').isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.getByRole('link', { name: 'MathHub home' }).tap();
    await page.locator('.welcome').waitFor();
    assert.equal(await page.locator('.lesson-link').count(), 6);
  });
}

test('Generated maths agrees with garden diagrams, timetables, plotted points, tables and bag tokens', async (t) => {
  const page = await visit(t, null);
  await page.evaluate(async () => {
    const check = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
    const { measurement } = await import('./trails/measurement.js');
    const { space } = await import('./trails/space.js');
    const { statistics } = await import('./trails/statistics.js');
    const { probability } = await import('./trails/probability.js');
    for (const [label, gen] of [...measurement, ...space, ...statistics, ...probability]) {
      for (let i = 0; i < 48; i++) {
        const q = gen(i),
          doc = parse(q.visual || '');
        check(q.prompt && q.hint && (q.collect || q.why), label);
        check(!/NaN|undefined|Infinity/.test(q.prompt + q.why + (q.visual || '')), label);
        if (q.kind === 'choice')
          check(
            q.options.includes(q.answer) && new Set(q.options).size === q.options.length && q.options.length > 1,
            label
          );
        if (q.kind === 'number') check(Number.isFinite(q.answer), label);
        if (label === 'Garden area & fence') {
          const pts = doc
            .querySelector('polygon')
            .getAttribute('points')
            .split(' ')
            .map((p) => p.split(',').map(Number));
          // Read the unit spacing from the vertical grid lines, not the generator's dimensions.
          const lines = [...doc.querySelectorAll('g line')];
          const unit = Math.abs(+lines[1].getAttribute('x1') - +lines[0].getAttribute('x1'));
          let twiceArea = 0,
            perimeter = 0;
          pts.forEach(([x, y], j) => {
            const [a, b] = pts[(j + 1) % pts.length];
            twiceArea += x * b - a * y;
            perimeter += Math.hypot(a - x, b - y);
          });
          check(q.answer === (q.unit === 'm²' ? Math.abs(twiceArea) / (2 * unit * unit) : perimeter / unit), q.prompt);
        }
        if (label === 'Metric toolkit' && q.kind === 'number') {
          const factor = { mm: 1, cm: 10, m: 1000, km: 1e6, g: 1, kg: 1000, mL: 1, L: 1000 };
          const [, amount, from, to] = q.prompt.match(/Convert ([\d.]+) (\w+) into (\w+)\./);
          check(Math.abs((amount * factor[from]) / factor[to] - q.answer) < 1e-8, q.prompt);
        }
        if (label === 'Shuttle timetable') {
          const times = q.visual
            ? [...doc.querySelectorAll('td')].map((e) => e.textContent)
            : q.prompt.match(/\d\d:\d\d/g);
          const minutes = times.map((time) => time.split(':').reduce((a, b) => a * 60 + Number(b), 0));
          check(q.answer === (1440 + minutes.at(-1) - minutes[0]) % 1440, q.prompt);
        }
        if (label === 'Clock switch' && i % 3) {
          const minutes = (str) => {
            const [, hh, mm, suffix] = str.match(/(\d\d?):(\d\d)(?: (am|pm))?/);
            return (suffix ? (Number(hh) % 12) + (suffix === 'pm' ? 12 : 0) : Number(hh)) * 60 + Number(mm);
          };
          check(minutes(q.prompt) === minutes(q.answer), q.prompt);
        }
        if (label === 'Four-quadrant explorer' || label === 'Move a point') {
          const svg = doc.querySelector('svg'),
            dot = svg.querySelector('circle'),
            lines = [...svg.querySelectorAll('line')];
          const v = lines.filter((l) => l.getAttribute('x1') === l.getAttribute('x2'));
          const h = lines.filter((l) => l.getAttribute('y1') === l.getAttribute('y2'));
          const scale = +v[1].getAttribute('x1') - v[0].getAttribute('x1');
          const x = (+dot.getAttribute('cx') - v[5].getAttribute('x1')) / scale,
            y = (h[5].getAttribute('y1') - dot.getAttribute('cy')) / scale;
          let expected = [x, y];
          if (q.prompt.includes('Translate')) {
            const [, a, lr, b, ud] = q.prompt.match(/(\d+) units (left|right) and (\d+) (up|down)/);
            expected = [x + a * (lr === 'right' ? 1 : -1), y + b * (ud === 'up' ? 1 : -1)];
          } else if (q.prompt.includes('Reflect')) expected = q.prompt.includes('x-axis') ? [x, -y] : [-x, y];
          else if (q.prompt.includes('Rotate')) expected = q.prompt.includes('anticlockwise') ? [-y, x] : [y, -x];
          check(
            expected.every((n, index) => n === q.answer[index]),
            q.prompt
          );
        }
        if (label === 'Data detectives') {
          const values = [...doc.querySelectorAll('td')].map((e) => Number(e.textContent)).sort((a, b) => a - b);
          const mean = values.reduce((a, b) => a + b) / values.length;
          const median = (values[Math.floor(values.length / 2)] + values[Math.ceil(values.length / 2) - 1]) / 2;
          const mode = values.find((n, j) => j > 0 && n === values[j - 1]);
          check(q.answer === [mode, values.at(-1) - values[0], median, mean][i % 4], q.prompt);
        }
        if (label === 'Chance scale' || label === 'Chance words' || label === 'Fair or uneven?') {
          const tokens = [...doc.querySelector('svg').querySelectorAll('text')],
            stars = tokens.filter((n) => n.textContent === '★').length;
          const p = stars / tokens.length;
          if (label === 'Chance scale') check(q.answer === (q.unit === '%' ? 100 * p : p), q.prompt);
          if (label === 'Chance words')
            check(
              q.answer ===
                (p === 0
                  ? 'Impossible'
                  : p === 1
                    ? 'Certain'
                    : p === 0.5
                      ? 'Even chance'
                      : p > 0.5
                        ? 'Likely'
                        : 'Unlikely'),
              q.prompt
            );
          if (label === 'Fair or uneven?')
            check(
              q.answer === (p === 0.5 ? 'Equally likely' : p > 0.5 ? 'Star is more likely' : 'Moon is more likely'),
              q.prompt
            );
        }
      }
    }
  });
});

test('Angle construction and estimation give visual, untimed feedback', async (t) => {
  const page = await visit(t, 'measurement');
  await page.getByRole('radio', { name: 'Build an angle' }).check();
  const target = Number((await page.locator('#prompt').innerText()).match(/\d+/)[0]);
  await page.locator('#turn').press('Home');
  for (let n = 0; n < target; n += 5) await page.locator('#turn').press('ArrowRight');
  assert.equal(await page.locator('#degrees').innerText(), `${target}°`);
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct/);
  assert.ok(await page.locator('.answer-diagram svg').isVisible());
  await page.locator('#next').tap();
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Not correct/);
  await page.clock.install();
  await page.clock.fastForward(60000);
  assert.ok(await page.locator('#next').isVisible());
  await page.getByRole('radio', { name: 'Angle detective' }).check();
  await page.locator('#inputs input').first().check();
  await page.locator('#check').tap();
  const degrees = Number((await page.locator('#why').innerText()).match(/\d+/)[0]);
  assert.ok(degrees > 0 && degrees < 90);
  await page.locator('#next').tap();
  const targetAngle = await page.locator('#visual svg path').evaluate((el) => {
    const path = el.getAttribute('d');
    const [, x, y] = path.match(/0 ([\d.e+-]+) ([\d.e+-]+)Z$/);
    return Math.round((Math.atan2(105 - Number(y), Number(x) - 118) * 180) / Math.PI);
  });
  await page.locator('#quantity').fill(String(targetAngle + 10));
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct/);
});

test('Collection counts actual taps and resets the table and graph on advance', async (t) => {
  const page = await visit(t, 'statistics');
  const n = Number((await page.locator('#survey-count').innerText()).split(' ')[2]);
  assert.ok(await page.locator('#check').isDisabled());
  for (let i = 0; i < n; i++)
    await page
      .locator('#survey button')
      .nth(i ? 1 : 0)
      .tap();
  assert.deepEqual(await page.locator('#visual td').allTextContents(), ['1', String(n - 1), '0']);
  await page.locator('#quantity').fill('1');
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct/);
  await page.locator('#next').tap();
  assert.deepEqual(await page.locator('#visual td').allTextContents(), ['0', '0', '0']);
});

test('Chance accepts equivalent fractions, rejects a zero denominator and incomplete sample spaces', async (t) => {
  const page = await visit(t, 'probability');
  await page.getByRole('radio', { name: 'Chance scale' }).check();
  const [stars, moons] = (await page.locator('#visual svg').first().getAttribute('aria-label'))
    .match(/\d+/g)
    .map(Number);
  await page.locator('#top').fill(String(2 * stars));
  await page.locator('#bottom').fill('0');
  await page.locator('#check').tap();
  assert.ok(await page.locator('#error').isVisible());
  assert.equal(await page.locator('#review').isVisible(), false);
  await page.locator('#bottom').fill(String(2 * (stars + moons)));
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct/);
  await page.getByRole('radio', { name: 'Build a sample space' }).check();
  await page.locator('#inputs input').first().check();
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Not correct/);
  await page.locator('#next').tap();
  const numbers = (await page.locator('#prompt').innerText()).split('card from ')[1].split('.')[0].match(/\d+/g);
  for (const letter of ['A', 'B'])
    for (const n of numbers) await page.getByRole('checkbox', { name: letter + n, exact: true }).check();
  await page.locator('#check').tap();
  assert.match(await page.locator('#outcome').innerText(), /^Correct/);
});
