import { rand, pick, number, svg, line, text, circle } from './tools.js';

const places = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions'];
const fmt = (v) => v.toLocaleString('en-AU');
function place(i) {
  const size = 3 + (i % 5),
    n = rand(10 ** (size - 1), 2 * 10 ** (size - 1) - 1) + rand(0, 7) * 10 ** (size - 1);
  const power = i % 2 === 0 ? size - 1 : rand(0, size - 1),
    base = 10 ** power,
    digit = Math.floor(n / base) % 10;
  if (i % 2 === 0)
    return {
      ...number(
        `In ${fmt(n)}, what is the value of the digit in the ${places[power]} place?`,
        digit * base,
        '',
        'Count columns from the right, starting with ones.',
        `${digit} × ${fmt(base)} = ${fmt(digit * base)}.`
      ),
      step: `One counter in that column is worth ${fmt(base)}. You have ${digit} such counters.`
    };
  const missing = n - digit * base;
  return {
    ...number(
      `A place-value puzzle: ${fmt(missing)} + ? = ${fmt(n)}. What amount is missing?`,
      digit * base,
      '',
      'Compare the two numbers column by column.',
      `Only the ${places[power]} column needs ${digit} more: ${fmt(digit * base)}.`
    ),
    step: `Subtract the smaller number from the larger. Start with the ${places[power]} column.`
  };
}
function integers(i) {
  const unit = pick([1, 2, 5, 10]),
    start = -rand(1, 6) * unit,
    slot = rand(1, 7),
    end = start + slot * unit;
  let drawing = line(16, 54, 258, 54);
  for (let j = 0; j <= 8; j++) {
    const x = 24 + j * 28;
    drawing += line(x, 47, x, 59);
    if (j === 0 || j === 8 || (j === 1 && slot !== 1)) drawing += text(x, 77, start + j * unit, 12);
  }
  drawing += circle(24 + slot * 28, 49, 5, '#ba4761') + text(24 + slot * 28, 34, 'P');
  const visual = svg(275, 88, `Eight equal jumps from ${start} to ${start + 8 * unit}. P is at jump ${slot}.`, drawing);
  if (i % 2 === 0)
    return {
      ...number(
        'Which integer is at P on this number line?',
        end,
        '',
        'Find the size of one jump before counting.',
        `Each jump is ${unit}. Start at ${start} and move right ${slot} jumps to ${end}.`,
        visual
      ),
      signed: true,
      step: `The whole span is ${8 * unit} over 8 jumps. One jump is ${unit}; now count to P.`
    };
  const drop = rand(2, 13);
  return {
    ...number(
      `The temperature starts at P and falls ${drop} degrees. What is the new temperature?`,
      end - drop,
      '°C',
      'A fall means moving left, even after you cross zero.',
      `P is ${end}. ${end} − ${drop} = ${end - drop} °C.`,
      visual
    ),
    signed: true,
    step: `Start at ${start}, then take ${slot} jumps of ${unit} to reach P. Now subtract the drop.`
  };
}
function rounding(i) {
  const base = pick([10, 100, 1000, 10000]),
    target = rand(3, 79) * base,
    extra = rand(1, base - 1);
  const prompt =
    i % 3 === 0
      ? `Round ${fmt(target + extra)} to the nearest ${fmt(base)}.`
      : `Using round-half-up, what is the ${i % 3 === 1 ? 'smallest' : 'largest'} whole number that rounds to ${fmt(target)} to the nearest ${fmt(base)}?`;
  const answer =
    i % 3 === 0 ? target + (extra >= base / 2 ? base : 0) : target + (i % 3 === 1 ? -base / 2 : base / 2 - 1);
  return {
    ...number(
      prompt,
      answer,
      '',
      'Mark the neighbouring multiples. A halfway value rounds up.',
      i % 3 === 0
        ? `The halfway mark is ${fmt(target + base / 2)}. ${fmt(target + extra)} rounds to ${fmt(answer)}.`
        : `The whole numbers from ${fmt(target - base / 2)} through ${fmt(target + base / 2 - 1)} round to ${fmt(target)}.`
    ),
    step: `Half of ${fmt(base)} is ${fmt(base / 2)}. Use that distance to locate the boundary.`
  };
}
function properties(i) {
  const n = rand(1, 110),
    factors = [];
  for (let f = 1; f <= n; f++) if (n % f === 0) factors.push(f);
  if (i % 2 === 0) {
    const options = ['Even', 'Odd', 'Prime', 'Composite', 'Square'];
    const answer = [n % 2 ? 'Odd' : 'Even'];
    if (factors.length === 2) answer.push('Prime');
    if (factors.length > 2) answer.push('Composite');
    if (Number.isInteger(Math.sqrt(n))) answer.push('Square');
    return {
      kind: 'multi',
      prompt: `Select every property that belongs to ${n}.`,
      options,
      answer,
      hint: 'Check pairs for even/odd, count positive factors for prime/composite, and try a square array.',
      step: `Try factor pairs from 1 upwards. Stop when the pairs start repeating. Does any pair use the same factor twice?`,
      why: `Positive factors: ${factors.join(', ')}. ${n} is ${answer.join(', ').toLowerCase()}.`
    };
  }
  const a = rand(2, 12),
    b = rand(2, 12),
    shift = rand(1, 5);
  let common = a;
  while (common % b !== 0) common += a;
  return {
    ...number(
      `One bell rings every ${a} minutes, another every ${b}. Both ring now. After ${shift * common} minutes, how many times have they rung together, not counting now?`,
      shift,
      'times',
      'Find the first positive multiple shared by both schedules.',
      `They meet every ${common} minutes. ${shift * common} ÷ ${common} = ${shift}.`
    ),
    step: `List ${a}, ${2 * a}, ${3 * a}… and multiples of ${b}. The first match is your repeating block.`
  };
}
function factors(i) {
  const a = rand(2, 11),
    b = rand(2, 12),
    n = a * b;
  if (i % 2 === 0)
    return {
      ...number(
        `Arrange ${n} tiles in a rectangle with ${a} equal rows. Which factor is the number of columns?`,
        b,
        'columns',
        'Find the missing partner in a factor pair.',
        `${a} × ${b} = ${n}, so ${b} is the other factor.`
      ),
      step: `Count in ${a}s until you reach ${n}. How many jumps did you use?`
    };
  const min = rand(12, 45),
    first = Math.ceil(min / a) * a;
  return {
    ...number(
      `Find the smallest multiple of ${a} that is at least ${min}.`,
      first,
      '',
      'At least includes the given number.',
      `${first - a} < ${min}, but ${first} = ${first / a} × ${a} is large enough.`
    ),
    step: `Start near ${min}: ${Math.floor(min / a)} × ${a} = ${Math.floor(min / a) * a}. Decide whether to take another jump.`
  };
}
export const numbers = [
  ['Build big numbers', place],
  ['Signed number lines', integers],
  ['Rounding boundaries', rounding],
  ['Factor pairs & multiples', factors],
  ['Number detectives', properties]
];
