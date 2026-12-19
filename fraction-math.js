function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function fraction(n, d) {
  const factor = gcd(n, d);
  return { n: n / factor, d: d / factor };
}

export function format({ n, d }) {
  const whole = Math.floor(n / d), rest = n % d;
  return rest ? `${whole ? whole + ' ' : ''}${rest}/${d}` : String(whole);
}

export function parseAnswer(text) {
  const match = /^(?:(\d{1,5})\s+)?(\d{1,5})\s*\/\s*(\d{1,5})$/.exec(text.trim());
  if (!match) return /^\d{1,5}$/.test(text.trim()) ? fraction(Number(text), 1) : null;
  const [, whole, top, bottom] = match;
  const n = Number(top), d = Number(bottom);
  if (!d || (whole !== undefined && n >= d)) return null;
  return fraction(Number(whole || 0) * d + n, d);
}

export const compare = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
const bases = [6, 8, 10, 12];
const random = limit => Math.floor(Math.random() * limit);

export function createPractice() {
  const recent = new Set();
  return function next(mode) {
    const mixed = mode.endsWith('-mixed');
    const op = mode.split('-')[0];
    const base = bases[random(bases.length)], width = base - 1;
    const leftWhole = mixed ? 1 + random(2) : 0, rightWhole = mixed ? 1 + random(2) : 0;
    const start = random(width * width);
    // Scan from a random pair on collision. Even sixths alone have 10
    // distinct nonzero subtraction questions, more than the recent window.
    for (let offset = 0; offset < width * width; offset++) {
      const pair = (start + offset) % (width * width);
      let a = fraction(base * leftWhole + 1 + Math.floor(pair / width), base);
      let b = fraction(base * rightWhole + 1 + pair % width, base);
      const order = compare(a, b);
      if (order === 0 && op !== 'add') continue;
      if (op === 'subtract' && order < 0) [a, b] = [b, a];
      const key = `${mode}:${format(a)}:${format(b)}`;
      if (recent.has(key)) continue;
      recent.add(key);
      if (recent.size > 8) recent.delete(recent.values().next().value);
      const d = a.d / gcd(a.d, b.d) * b.d;
      const left = a.n * (d / a.d), right = b.n * (d / b.d);
      const comparison = op === 'bigger' || op === 'smaller';
      const answer = comparison ? ((op === 'bigger') === (left > right) ? a : b) :
        fraction(op === 'add' ? left + right : left - right, d);
      return { a, b, d, left, right, op, comparison, answer };
    }
    throw new Error('No unused fraction pair available');
  };
}
