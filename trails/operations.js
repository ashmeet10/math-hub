import { rand, pick, number, choice, table } from './tools.js';
const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;

function mental(i) {
  const a = rand(123, 899),
    near = pick([19, 29, 49, 99]),
    round = near + 1;
  if (i % 4 < 2) {
    const add = i % 4 === 0,
      answer = add ? a + near : a - near;
    return {
      ...number(
        `Use a friendly number to find ${a} ${add ? '+' : '−'} ${near}.`,
        answer,
        '',
        `Try ${round} instead of ${near}. Think about which way to adjust by one.`,
        `${a} ${add ? '+' : '−'} ${round} = ${add ? a + round : a - round}. ${add ? 'Take away' : 'Give back'} 1 to get ${answer}.`
      ),
      step: `You ${add ? 'added' : 'took away'} one too many when you used ${round}. Undo just that one.`
    };
  }
  const groups = rand(3, 19),
    n = groups * 4;
  if (i % 4 === 2)
    return {
      ...number(
        `Without counting in 25s, find ${n} × 25.`,
        groups * 100,
        '',
        'Four lots of 25 make 100.',
        `${n} ÷ 4 = ${groups} groups of four. Each group is worth 100, so the product is ${groups * 100}.`
      ),
      step: `Split ${n} into groups of four before multiplying.`
    };
  return {
    ...number(
      `Use doubling to find ${groups * 25} ÷ 25.`,
      groups,
      '',
      'Scaling the total and the group size equally keeps the quotient unchanged.',
      `${groups * 25} ÷ 25 = ${groups * 100} ÷ 100 = ${groups}.`
    ),
    step: `Double twice: 25 becomes 100. Do the same to ${groups * 25}.`
  };
}
function written(i) {
  const a = rand(113, 769),
    b = rand(21, 89);
  if (i % 3 === 0)
    return {
      ...number(
        `Line up the columns: ${a} + ${b}. What is the total?`,
        a + b,
        '',
        'Add ones, then tens, then hundreds. Trade ten ones for a ten.',
        `${a} + ${b - (b % 10)} + ${b % 10} = ${a + b}.`
      ),
      step: `Start with ${a % 10} ones + ${b % 10} ones. If the total reaches ten, carry one ten.`
    };
  if (i % 3 === 1)
    return {
      ...number(
        `Find ${a} − ${b}. Use place value to check your answer.`,
        a - b,
        '',
        'Subtract ones before tens. Regroup a ten if there are not enough ones.',
        `${a} − ${b - (b % 10)} − ${b % 10} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`
      ),
      step: `Compare the ones: ${a % 10} and ${b % 10}. ${a % 10 < b % 10 ? 'Trade one ten for ten more ones.' : 'You can subtract the ones without trading.'}`
    };
  return {
    ...number(
      `A seed tray has ${a} cells. How many cells in ${b} trays? Use partial products.`,
      a * b,
      'cells',
      `Split ${b} into tens and ones. Both parts multiply the whole ${a}.`,
      `${a} × ${b - (b % 10)} = ${a * (b - (b % 10))}; ${a} × ${b % 10} = ${a * (b % 10)}. Add them: ${a * b}.`
    ),
    step: `First find ${a} × ${Math.floor(b / 10)}, then multiply that result by 10 for the tens row.`
  };
}
function division(i) {
  const d = rand(3, 12),
    q = rand(12, 89),
    r = rand(1, d - 1),
    n = d * q + r;
  if (i % 3 === 0)
    return {
      kind: 'pair',
      labels: ['Whole groups (quotient)', 'Left over (remainder)'],
      prompt: `Pack ${n} beads into full bags of ${d}. Enter the quotient and remainder.`,
      answer: [q, r],
      hint: `Build full groups of ${d}. A remainder must be smaller than one group.`,
      step: `Take out ${Math.floor(q / 10) * 10} groups first. That uses ${Math.floor(q / 10) * 10 * d} beads. Divide what remains.`,
      why: `${d} × ${q} + ${r} = ${n}. There are ${q} full bags and ${r} beads left.`
    };
  const seats = i % 3 === 1;
  return {
    ...number(
      seats
        ? `${n} children need seats. Each minibus has ${d} seats. What is the fewest minibuses needed?`
        : `You have ${n} beads. Each bracelet needs ${d}. How many complete bracelets can you make?`,
      seats ? q + 1 : q,
      seats ? 'minibuses' : 'bracelets',
      'Does the question need every child seated, or only complete groups counted?',
      `${n} ÷ ${d} = ${q} remainder ${r}. ${seats ? 'The remaining children need one more minibus.' : 'The leftover beads cannot make another bracelet.'}`
    ),
    step: `${q * d} fills ${q} groups. Decide what to do with the remaining ${r}.`
  };
}
function money(i) {
  const cost = rand(9, 39) * 25,
    qty = rand(2, 7),
    off = pick([10, 25, 50, 75]),
    price = rand(3, 18) * 100,
    paid = Math.ceil((qty * cost + rand(1, 500)) / 500) * 500;
  if (i % 3 === 0)
    return {
      ...number(
        `Navi pays ${dollars(paid)} for ${qty} paint pots at ${dollars(cost)} each. How much change, in dollars?`,
        (paid - qty * cost) / 100,
        'dollars',
        'Multiply the price by the number bought before subtracting.',
        `${qty} × ${dollars(cost)} = ${dollars(qty * cost)}. Change: ${dollars(paid - qty * cost)}.`
      ),
      step: `Work in cents: ${qty} pots cost ${qty} × ${cost} cents. Take that from ${paid} cents.`
    };
  if (i % 3 === 1)
    return {
      ...number(
        `A kit costs ${dollars(price)}. The shop takes ${off}% off each kit. What do ${qty} kits cost after the discount?`,
        (price * (100 - off) * qty) / 10000,
        'dollars',
        'A discount is the amount saved, not the amount paid.',
        `Pay ${100 - off}%: each kit costs ${dollars((price * (100 - off)) / 100)}. Multiply by ${qty}: ${dollars((price * (100 - off) * qty) / 100)}.`
      ),
      step: `Find ${off}% of ${dollars(price)} first. Subtract that saving once per kit.`
    };
  const fixed = rand(5, 15) * 100,
    extra = rand(1, 8) * 25;
  return {
    ...number(
      `Two shops sell ${qty} identical packs. Use the price board. What is the difference between the order totals, including delivery?`,
      Math.abs(fixed - qty * extra) / 100,
      'dollars',
      'Find each complete order total before comparing.',
      `Jetty: ${dollars(qty * cost + fixed)}. Cove: ${dollars(qty * (cost + extra))}. The difference is ${dollars(Math.abs(fixed - qty * extra))}.`,
      table(
        'Price board',
        ['Shop', 'Per pack', 'Delivery per order'],
        [
          ['Jetty', dollars(cost), dollars(fixed)],
          ['Cove', dollars(cost + extra), 'Free']
        ]
      )
    ),
    step: `At Jetty, multiply ${dollars(cost)} by ${qty}, then add ${dollars(fixed)} just once. At Cove there is no delivery charge.`
  };
}
function estimate(i) {
  const a = rand(13, 93),
    b = rand(12, 88),
    ar = Math.round(a / 10) * 10,
    br = Math.round(b / 10) * 10;
  if (i % 2 === 0)
    return {
      ...number(
        `Estimate ${a} × ${b} by rounding EACH factor to the nearest ten first.`,
        ar * br,
        '',
        'Round the two factors, not the final product.',
        `${a} rounds to ${ar}; ${b} rounds to ${br}. Estimate: ${ar} × ${br} = ${ar * br}.`
      ),
      step: `Start with ${ar} instead of ${a}. What nearby ten can replace ${b}?`
    };
  const c = rand(2, 9);
  return {
    ...choice(
      `Navi wants to add ${a} and ${b}, then share the total among ${c} groups. Which expression follows that plan?`,
      `(${a} + ${b}) ÷ ${c}`,
      [`${a} + ${b} ÷ ${c}`, `${a} × (${b} + ${c})`],
      'Which operation has to happen before the sharing starts?',
      'Brackets make the addition happen first. Without them, division happens before addition.'
    ),
    step: `Imagine one box holding the entire sum. Divide that box, not just ${b}, by ${c}.`
  };
}
export const operations = [
  ['Mental shortcuts', mental],
  ['Written strategies', written],
  ['What about the remainder?', division],
  ['Market money missions', money],
  ['Estimate & choose a strategy', estimate]
];
