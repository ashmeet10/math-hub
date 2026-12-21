import { rand, pick, number, choice, table, svg } from './tools.js';

const places = ['tenths', 'hundredths', 'thousandths'];
const parts = [
  ['1/10', 10],
  ['1/4', 25],
  ['1/2', 50],
  ['3/4', 75]
];
const coached = (q, step) => ({ ...q, step });
function place(i) {
  const p = i % 3,
    whole = rand(1, 12),
    digits = Array.from({ length: 3 }, () => rand(0, 9));
  const decimal = `${whole}.${digits.join('')}`,
    unit = 10 ** (p + 1);
  if (i % 2) {
    const change = rand(1, 9);
    return coached(
      number(
        `Start at ${decimal}. Add ${change} ${places[p]}. Where do you land?`,
        (whole * 1000 + Number(digits.join('')) + change * (1000 / unit)) / 1000,
        '',
        'Keep the digits lined up. Ten pieces in one column trade for one in the next.',
        `${change} ${places[p]} is ${change / unit}. Add it in the ${places[p]} column.`
      ),
      `Think in thousandths: start with ${whole * 1000 + Number(digits.join(''))} and add ${change * (1000 / unit)}.`
    );
  }
  return coached(
    number(
      `In ${decimal}, what is the value of the digit in the ${places[p]} place?`,
      digits[p] / unit,
      '',
      'Count the places to the right of the decimal point. Give the value, not just the digit.',
      `${digits[p]} ${places[p]} = ${digits[p]}/${unit} = ${digits[p] / unit}.`,
      table('Place-value lab', ['Ones and larger', 'Tenths', 'Hundredths', 'Thousandths'], [[whole, ...digits]])
    ),
    `One ${places[p].slice(0, -1)} is ${1 / unit}. How much are ${digits[p]} of them?`
  );
}
function compareDecimals(i) {
  const w = rand(0, 8),
    n = rand(1, 8),
    r = rand(1, 9),
    a = `${w}.${n}`,
    b = `${w}.0${n}${r}`,
    c = `${w}.${n}0${r}`;
  if (i % 2 === 0)
    return coached(
      choice(
        `Navi thinks ${b} is larger than ${a} because it has more digits. Which explanation is right?`,
        `${a} has more tenths`,
        [`${b} has more tenths`, 'They are equal'],
        'Compare the first different place, not the length of the number.',
        `${a} = ${a}00; it has ${n} tenths. ${b} has zero tenths.`
      ),
      `Write the decimals as ${a}00 and ${b}. Compare the digit immediately after each point.`
    );
  return coached(
    choice(
      `Order ${a}, ${c} and ${b} from smallest to largest.`,
      `${b} < ${a} < ${c}`,
      [`${a} < ${b} < ${c}`, `${c} < ${b} < ${a}`],
      'Pad with zeros until each number has three decimal places.',
      `${b} < ${a}00 < ${c}. The last two differ by ${r} thousandths.`
    ),
    `The whole parts match. ${b} has no tenths, so it goes first. Compare the thousandths of the other two.`
  );
}
function strips(n, d) {
  let bars = '';
  for (let j = 0; j < d; j++)
    bars += `<rect x="${10 + (j * 240) / d}" y="12" width="${240 / d}" height="31" stroke="#365567" fill="${j < n ? '#77beb2' : '#fffdf5'}"/>`;
  return svg(260, 61, `One whole in ${d} equal parts, ${n} shaded.`, bars);
}
function fractions(i) {
  const d = pick([2, 3, 4, 5, 6, 8, 10, 12]),
    k = rand(2, 7);
  if (i % 3 === 0)
    return coached(
      choice(
        `One strip is cut into ${d} equal pieces. Which fraction names one piece?`,
        `1/${d}`,
        [`${d}/1`, `1/${d + 1}`],
        'A unit fraction has exactly one part on top.',
        `There is 1 shaded part out of ${d} equal parts: 1/${d}.`,
        strips(1, d)
      ),
      `The bottom number tells how many parts make the whole strip. How many are shaded?`
    );
  const a = rand(1, d - 1);
  if (i % 3 === 1)
    return coached(
      number(
        `Find the missing top number: ${a}/${d} = ?/${d * k}.`,
        a * k,
        '',
        'The size of the whole does not change. Split every piece the same number of times.',
        `Multiply top and bottom by ${k}: ${a}/${d} = ${a * k}/${d * k}.`,
        strips(a, d)
      ),
      `Each of the ${a} shaded pieces splits into ${k} smaller pieces. Count those shaded pieces.`
    );
  const left = `${a}/${d}`,
    middle = `${a * k + 1}/${d * k}`,
    right = `${a + 1}/${d}`;
  return coached(
    choice(
      `Which order puts ${middle}, ${right} and ${left} from least to greatest?`,
      `${left} < ${middle} < ${right}`,
      [`${middle} < ${left} < ${right}`, `${right} < ${left} < ${middle}`],
      'Use a common denominator before comparing the numerators.',
      `With ${d * k} equal parts per whole, their numerators in order are ${a * k}, ${a * k + 1}, ${(a + 1) * k}.`
    ),
    `Rewrite ${left} as ${a * k}/${d * k}. Now convert ${right} the same way.`
  );
}
function arithmetic(i) {
  const a = rand(102, 984),
    b = rand(12, 98),
    t = rand(2, 19),
    op = i % 4;
  const [lhs, sign, rhs, answer, step] = [
    [a / 100, '+', b / 100, (a + b) / 100, `Add ${a} hundredths and ${b} hundredths. Then convert back to wholes.`],
    [a / 100, '−', b / 100, (a - b) / 100, `Subtract ${b} hundredths from ${a} hundredths. Regroup a tenth if needed.`],
    [b / 10, '×', t / 10, (b * t) / 100, `First find ${b} × ${t}. Tenths times tenths give hundredths.`],
    [
      (b * t) / 100,
      '÷',
      t / 10,
      b / 10,
      `Scale both numbers by 100. Work out ${b * t} ÷ ${10 * t}; the quotient is unchanged.`
    ]
  ][op];
  return coached(
    number(
      `Work out ${lhs} ${sign} ${rhs}.`,
      answer,
      '',
      op < 2
        ? 'Line up the decimal points before working.'
        : 'Estimate first. Does multiplying or dividing by this number make the result bigger or smaller?',
      `${step} ${lhs} ${sign} ${rhs} = ${answer}.`
    ),
    step
  );
}
function recipe(i) {
  const d = pick([3, 4, 5, 6, 8]),
    k = i % 2 ? 2 : 1,
    target = rand(2, d),
    used = rand(1, target * k - 1),
    total = d * k;
  const missing = target * k - used;
  const prompt =
    i % 2
      ? `A recipe needs ${target}/${d} cup of oats. Navi has poured ${used}/${total} cup. What fraction of a cup is still needed?`
      : `Navi poured ${used}/${total} cup of oats, then ${missing}/${total} cup more. What fraction of a cup is in the bowl now?`;
  const top = i % 2 ? missing : target;
  return {
    ...number(
      prompt,
      top / total,
      '',
      'Picture both amounts in the same-sized pieces before combining or taking away.',
      i % 2
        ? `${target}/${d} = ${target * k}/${total}. Subtract ${used}/${total}: ${missing}/${total} cup is still needed.`
        : `Add the numerators: ${used} + ${missing} = ${target}. Each piece is still 1/${total} cup.`
    ),
    kind: 'fraction',
    fractionLabel: `${top}/${total}`,
    favourable: top,
    total,
    step:
      i % 2
        ? `Halve each piece of size 1/${d}. The recipe needs ${target * k} smaller pieces. Cross out the ${used} already poured.`
        : `Draw ${used} equal-sized ${used === 1 ? 'piece' : 'pieces'}, then add ${missing} more. Each one is 1/${total} cup.`
  };
}
function links(i) {
  const [f, p] = parts[Math.floor(i / 4) % 4],
    quantity = rand(3, 37) * 20,
    result = (quantity * p) / 100;
  if (i % 4 === 0)
    return coached(
      number(
        `What decimal represents ${f} of one whole?`,
        p / 100,
        '',
        'Imagine a strip of 100 equal parts.',
        `${f} = ${p}/100 = ${p / 100} = ${p}%.`
      ),
      `On a hundred-square, ${p} boxes would be shaded. How many wholes is that?`
    );
  if (i % 4 === 1 || i % 4 === 2)
    return coached(
      number(
        `The club has ${quantity} stickers. ${i % 4 === 1 ? f : `${p}%`} are stars. How many are stars?`,
        result,
        'stickers',
        'Find one equal share, then count the shares you need.',
        `${f} is ${p}%. ${quantity} × ${p} ÷ 100 = ${result}.`
      ),
      `Divide ${quantity} by ${f.split('/')[1]} first. Then multiply that share by ${f.split('/')[0]}.`
    );
  return coached(
    number(
      `${p}% of the club’s tickets is ${result} tickets. How many tickets are there altogether?`,
      quantity,
      'tickets',
      'You know the part, not the whole. Draw a bar and label the known share.',
      `${result} ÷ ${p / 100} = ${quantity}. Check: ${p}% of ${quantity} is ${result}.`
    ),
    `Split ${result} into ${f.split('/')[0]} equal shares. You need ${f.split('/')[1]} such shares for the whole bar.`
  );
}
export const decimals = [
  ['Decimal places', place],
  ['Ordering & spotting mistakes', compareDecimals],
  ['Fraction bridges', fractions],
  ['Finish the recipe', recipe],
  ['Four decimal operations', arithmetic],
  ['Fraction, decimal & percent', links]
];
