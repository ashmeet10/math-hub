import { practiceRun, puzzleKey } from './practice-run.js';

export const phases = [
  { name: 'Revision with Navi', minutes: 10 },
  { name: 'Quick Test 1', minutes: 5 },
  { name: 'Quick Test 2', minutes: 5 }
];

// One skill from each group; pin the exercise variant so tests assess the
// same strategy the child practised, not just a different game on that trail.
const groups = [
  [
    ['Order of operations', 'mountains', 'operations', 'Estimate & choose a strategy', 1, 'Use brackets to group the work that must happen first.'],
    ['Fraction recipes', 'cove', 'decimals', 'Finish the recipe', 1, 'Cut both amounts into equal-sized pieces before subtracting.'],
    ['Decimal addition', 'decimals', 'decimals', 'Four decimal operations', 0, 'Line up the decimal points. Add hundredths to hundredths.']
  ], [
    ['Place value', 'numbers', 'numbers', 'Build big numbers', 4, 'Count places from the right. Each place is ten times the one before it.'],
    ['Shopping change', 'operations', 'operations', 'Market money missions', 0, 'Find the cost of all the items, then subtract it from the money paid.'],
    ['Metric length', 'measurement', 'measurement', 'Metric toolkit', 1, 'Converting to a smaller unit means you need more of those units.']
  ], [
    ['Map moves', 'space', 'space', 'Move a point', 0, 'Move sideways to change x. Move up or down to change y.'],
    ['Reading line graphs', 'statistics', 'statistics', 'Read & compare graphs', 4, 'Find the day along the bottom. Follow it up to the dot and across to the count.'],
    ['Chance after a draw', 'probability', 'probability', 'After the first draw', 0, 'When a token stays out, recount the winning tokens and the total.']
  ]
];

export async function dailySkills(date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return Promise.all(groups.map(async (group, i) => {
    const index = (day + (i ? Math.floor(day / 3 ** i) : 0)) % group.length;
    const [name, art, module, tile, variant, tip] = group[(index + group.length) % group.length];
    const content = await import(`./trails/${module}.js`);
    const entry = content[module].find(([label]) => label === tile);
    if (!entry) throw new Error(`Missing daily activity: ${tile}`);
    return { name, art, tip, generate: () => entry[1](variant) };
  }));
}

export function dailyRun(skills) {
  const seen = practiceRun(), revised = new Set();
  const scores = phases.map(() => skills.map(() => ({ answered: 0, correct: 0, mistakes: [] })));
  let phase = -1, order = [], cursor = 0, current = null;
  function begin() {
    phase++;
    order = phase === 0 ? skills.map((_, i) => i) : [...revised];
    if (phase === 2) {
      const misses = order.filter(i => scores[1][i].answered > scores[1][i].correct);
      // Revisit each missed skill first; then interleave it with general revision.
      order = [...misses, ...order];
    }
    cursor = 0;
    current = null;
  }
  function draw() {
    current = null;
    for (let offset = 0; offset < order.length; offset++) {
      const id = order[cursor++ % order.length];
      for (let tries = 0; tries < 32 && !seen.full; tries++) {
        const q = skills[id].generate();
        if (!seen.accept(puzzleKey(q))) continue;
        if (phase === 0) revised.add(id);
        current = { id, q };
        return current;
      }
    }
    return null;
  }
  function record(correct, submitted) {
    const { id, q } = current, score = scores[phase][id];
    score.answered++;
    if (correct) score.correct++;
    else score.mistakes.push({ q, submitted });
    current = null;
  }
  return { begin, draw, record, scores };
}
