import { rand, pick, shuffle, choice, number, svg, text, circle } from './tools.js';

const language = ['Impossible', 'Unlikely', 'Even chance', 'Likely', 'Certain'];
function bagPicture(stars, moons) {
  const tokens = shuffle([...Array(stars).fill('★'), ...Array(moons).fill('☾')]);
  return svg(
    256,
    72,
    `A bag of ${stars} star and ${moons} moon tokens.`,
    tokens
      .map((s, i) => {
        const x = 20 + (i % 8) * 31,
          y = 18 + Math.floor(i / 8) * 35;
        return circle(x, y, 13, s === '★' ? '#ffcf68' : '#c3bee8') + text(x, y + 5, s, 17);
      })
      .join('')
  );
}
function likelihood(i) {
  const total = pick([4, 6, 8]),
    k = i % 5,
    stars = [0, rand(1, total / 2 - 1), total / 2, rand(total / 2 + 1, total - 1), total][k];
  return choice(
    'Navi draws one token without looking. How likely is a star?',
    language[k],
    language.filter((v) => v !== language[k]),
    'Each token has the same chance. Compare stars with all the tokens.',
    `${stars} out of ${total} are stars: ${language[k].toLowerCase()}.`,
    bagPicture(stars, total - stars)
  );
}
function sample(i) {
  const n = rand(2, 4),
    start = rand(1, 3),
    letters = i % 2 ? ['A', 'B'] : ['H', 'T'];
  const numbers = Array.from({ length: n }, (_, j) => start + j);
  const outcomes = letters.flatMap((c) => numbers.map((num) => `${c}${num}`));
  const options = shuffle([...outcomes, `${letters[0]}${start - 1}`, `${letters[1]}${start + n}`, `X${start}`]);
  const first = i % 2 ? 'a spinner marked A and B' : 'a coin (heads H or tails T)';
  return {
    kind: 'multi',
    prompt: `First use ${first}, then pick one card from ${numbers.join(', ')}. Build the sample space: tap every possible pair.`,
    options,
    answer: outcomes,
    hint: 'Take one first result at a time. Pair it with every card, then repeat for the other first result.',
    why: `${letters.length} first results × ${n} cards = ${outcomes.length} possible pairs: ${outcomes.join(', ')}.`,
    visual: ''
  };
}
function compareEvents(i) {
  const a = rand(1, 4),
    b = i % 3 === 0 ? a : i % 3 === 1 ? a + rand(1, 3) : Math.max(1, a - 1);
  const answer = a === b ? 'Equally likely' : a > b ? 'Star is more likely' : 'Moon is more likely';
  return choice(
    'Every token is equally easy to draw. Compare the chance of drawing each symbol.',
    answer,
    ['Equally likely', 'Star is more likely', 'Moon is more likely'].filter((s) => s !== answer),
    'Equal chances need equal numbers of winning tokens.',
    `${a} star and ${b} moon tokens: ${answer.toLowerCase()}.`,
    bagPicture(a, b)
  );
}
function scale(i) {
  const total = pick([2, 4, 5, 8, 10]),
    stars = rand(0, total),
    p = stars / total,
    fmt = i % 3;
  const labels = ['a fraction', 'a decimal (0 to 1)', 'a percentage (0 to 100)'];
  const q = number(
    `What is the probability of drawing a star? Write it as ${labels[fmt]}.`,
    fmt === 2 ? p * 100 : p,
    fmt === 2 ? '%' : '',
    fmt === 2
      ? 'Divide stars by all tokens, then multiply by 100.'
      : 'Put the count of stars over the total token count.',
    `${stars}/${total} = ${p} = ${p * 100}%.`,
    bagPicture(stars, total - stars) +
      svg(
        252,
        46,
        'Probability scale from zero (impossible) to one (certain).',
        '<path d="M24 13H228M24 7v12m102-12v12m102-12v12" fill="none" stroke="#365d75" stroke-width="2"/>' +
          text(24, 38, '0') +
          text(126, 38, '0.5') +
          text(228, 38, '1')
      )
  );
  q.reviewVisual = svg(
    252,
    52,
    `The marker is at ${p} (${p * 100}%).`,
    '<path d="M24 24H228" stroke="#365d75" stroke-width="3"/>' +
      circle(24 + 204 * p, 24, 6) +
      text(24 + 204 * p, 13, `${p * 100}%`, 12) +
      text(24, 46, '0') +
      text(228, 46, '1')
  );
  return fmt === 0 ? { ...q, kind: 'fraction', fractionLabel: `${stars}/${total}`, favourable: stars, total } : q;
}
export const probability = [
  ['Chance words', likelihood],
  ['Build a sample space', sample],
  ['Fair or uneven?', compareEvents],
  ['Chance scale', scale],
  [
    'After the first draw',
    (i) => {
      const stars = rand(2, 7),
        moons = rand(2, 7),
        starFirst = i % 2 === 0;
      const favourable = stars - Number(starFirst),
        total = stars + moons - 1;
      return {
        ...number(
          `Navi takes one ${starFirst ? 'star' : 'moon'} from the pictured bag and keeps it. What fraction of the remaining tokens are stars?`,
          favourable / total,
          '',
          'Without replacement means the first token stays out. Recount the total AND the stars.',
          `${total} tokens remain. ${favourable} are stars, so the new chance is ${favourable}/${total}.`,
          bagPicture(stars, moons)
        ),
        kind: 'fraction',
        fractionLabel: `${favourable}/${total}`,
        favourable,
        total,
        step: `Cross out one ${starFirst ? 'star' : 'moon'}. The bottom number is now ${total}. Did the top number change?`
      };
    }
  ]
];
