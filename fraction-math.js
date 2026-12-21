function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function fraction(n, d) {
  const factor = gcd(n, d);
  return { n: n / factor, d: d / factor };
}

export function format({ n, d }) {
  const whole = Math.floor(n / d),
    rest = n % d;
  return rest ? `${whole ? whole + ' ' : ''}${rest}/${d}` : String(whole);
}

export function readParts(whole, top, bottom) {
  for (const [field, text] of [
    ['wholes', whole],
    ['top', top],
    ['bottom', bottom]
  ]) {
    if (text && !/^\d{1,5}$/.test(text)) return { field, error: 'Use only digits in this box. No slash needed.' };
  }
  if (!top && !bottom && whole) return { value: fraction(Number(whole), 1), text: whole, tip: '' };
  if (!top) return { field: 'top', error: 'How many pieces? Fill the top box, or use just the whole-number box.' };
  if (!bottom || Number(bottom) === 0)
    return {
      field: 'bottom',
      error: 'Fill the bottom box with the number of equal pieces in one whole. Use 1 or more.'
    };
  const w = Number(whole),
    n = Number(top),
    d = Number(bottom);
  const value = fraction(w * d + n, d);
  const text = `${w ? w + ' ' : ''}${n}/${d}`;
  const factor = gcd(n, d);
  const tips = [];
  if (factor > 1) tips.push(`Divide the top and bottom by ${factor}: ${n}/${d} = ${n / factor}/${d / factor}.`);
  if (n >= d || n === 0) {
    tips.push(
      value.d === 1
        ? `You can use just the whole-number box: ${format(value)}.`
        : `Fill the whole-number box with ${Math.floor(value.n / value.d)}. The leftover part is ${value.n % value.d}/${value.d}. Mixed number: ${format(value)}.`
    );
  } else if (factor === 1) {
    tips.push(
      w ? 'You wrote a mixed number with its fraction in simplest form!' : 'Your fraction is already in simplest form!'
    );
  } else if (w) {
    tips.push(`Keep the whole number: ${text} = ${format(value)}.`);
  }
  return { value, text, tip: tips.join(' ') };
}

export const compare = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
const bases = [6, 8, 10, 12];
const random = (limit) => Math.floor(Math.random() * limit);

export function createPractice() {
  // This domain is finite (four common bases, at most two wholes per operand).
  const seen = new Set();
  return function next(mode) {
    const mixed = mode.endsWith('-mixed');
    const op = mode.split('-')[0];
    const firstBase = random(bases.length);
    const leftWhole = mixed ? 1 + random(2) : 0,
      rightWhole = mixed ? 1 + random(2) : 0;
    for (let group = 0; group < bases.length * (mixed ? 4 : 1); group++) {
      const base = bases[(firstBase + group) % bases.length],
        width = base - 1;
      const offsetWhole = Math.floor(group / bases.length);
      const lw = mixed ? 1 + ((leftWhole - 1 + (offsetWhole >> 1)) % 2) : 0;
      const rw = mixed ? 1 + ((rightWhole - 1 + offsetWhole) % 2) : 0;
      const start = random(width * width);
      for (let offset = 0; offset < width * width; offset++) {
        const pair = (start + offset) % (width * width);
        let a = fraction(base * lw + 1 + Math.floor(pair / width), base);
        let b = fraction(base * rw + 1 + (pair % width), base);
        const order = compare(a, b);
        if (order === 0 && op !== 'add') continue;
        if (op === 'subtract' && order < 0) [a, b] = [b, a];
        const key = `${mode}:${[format(a), format(b)].sort().join(':')}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const d = (a.d / gcd(a.d, b.d)) * b.d;
        const left = a.n * (d / a.d),
          right = b.n * (d / b.d);
        const comparison = op === 'bigger' || op === 'smaller';
        const answer = comparison
          ? (op === 'bigger') === left > right
            ? a
            : b
          : fraction(op === 'add' ? left + right : left - right, d);
        return { a, b, d, left, right, op, comparison, answer };
      }
    }
    return null;
  };
}
