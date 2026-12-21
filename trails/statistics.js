import { rand, pick, number, choice, svg, line, text, circle, table } from './tools.js';

const birds = ['Wrens', 'Finches', 'Galahs'];
function graph(labels, values, type, caption) {
  const max = Math.max(1, ...values),
    base = 135,
    step = 108 / max,
    dx = 210 / labels.length;
  const x = (i) => 36 + (i + 0.5) * dx,
    y = (v) => base - v * step;
  let drawing = '';
  for (let n = 0; n <= max; n++) {
    drawing += line(32, y(n), 253, y(n), '#ccd4dd', 1) + text(21, y(n) + 4, n, 11);
  }
  for (let i = 0; i < values.length; i++) {
    drawing += text(x(i), 154, labels[i], 12);
    if (type === 'line') {
      if (i) drawing += line(x(i - 1), y(values[i - 1]), x(i), y(values[i]), '#27665d', 3);
      drawing += circle(x(i), y(values[i]), 4);
    } else
      drawing += `<rect x="${x(i) - dx * 0.32}" y="${y(values[i])}" width="${dx * 0.64}" height="${base - y(values[i])}" fill="#438e83"/>`;
  }
  return svg(270, 165, `${caption}. ${labels.map((l, i) => `${l}: ${values[i]}`).join('; ')}.`, drawing);
}
function dots(values, minTick = 6, maxTick = 1) {
  const low = Math.min(...values, minTick),
    high = Math.max(...values, maxTick);
  let drawing = line(23, 105, 234, 105);
  for (let n = low; n <= high; n++) {
    const x = 35 + ((n - low) * 184) / Math.max(1, high - low),
      count = values.filter((v) => v === n).length;
    drawing += text(x, 124, n);
    for (let i = 0; i < count; i++) drawing += circle(x, 94 - i * 10, 4);
  }
  return svg(260, 132, `Dot plot of these observations: ${[...values].sort((a, b) => a - b).join(', ')}.`, drawing);
}
function collect(i) {
  const category = birds[i % birds.length],
    n = rand(5, 8);
  return {
    ...number(
      `Run a bird survey: record ${n} sightings (real or pretend). Then enter how many were ${category.toLowerCase()}.`,
      0,
      'birds',
      `Record each sighting once. Read the total beside ${category}.`,
      ''
    ),
    collect: {
      labels: birds,
      target: i % birds.length,
      n,
      chart: (counts) => graph(birds, counts, 'column', 'Your survey counts')
    }
  };
}
function displays(i) {
  const type = ['table', 'pictograph', 'column', 'dot', 'line'][i % 5];
  if (type === 'dot') {
    const values = Array.from({ length: 9 }, () => rand(1, 6)),
      n = pick(values),
      count = values.filter((v) => v === n).length;
    if (Math.floor(i / 5) % 2) {
      const m = n === 6 ? 5 : n + 1,
        other = values.filter((v) => v === m).length;
      return number(
        `Compare the walkers who spotted ${n} birds with those who spotted ${m}. What is the difference in the two group sizes?`,
        Math.abs(count - other),
        'walkers',
        'Each dot represents one walker. An empty stack means zero.',
        `The stacks have ${count} and ${other} dots, a difference of ${Math.abs(count - other)}.`,
        dots(values, Math.min(n, m), Math.max(n, m))
      );
    }
    return number(
      `Each dot is one walker. How many walkers spotted exactly ${n} birds?`,
      count,
      'walkers',
      'Count the dots stacked above that number.',
      `The stack at ${n} contains ${count} ${count === 1 ? 'dot' : 'dots'}.`,
      dots(values)
    );
  }
  const labels = type === 'line' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : birds;
  const counts = labels.map(() => rand(1, 6)),
    values = counts.map((v) => (type === 'pictograph' ? v * 2 : v));
  const idx = rand(0, values.length - 2),
    a = values[idx],
    b = values[idx + 1],
    diff = Math.abs(a - b);
  let visual;
  if (type === 'table')
    visual = table(
      'Birds spotted',
      ['Bird', 'Count'],
      labels.map((l, j) => [l, values[j]])
    );
  if (type === 'pictograph')
    visual = table(
      'Bird tally · each ● stands for 2 birds',
      ['Bird', 'Symbols'],
      labels.map((l, j) => [l, '● '.repeat(counts[j]).trim()])
    );
  if (type === 'line' || type === 'column') visual = graph(labels, values, type, 'Bird sightings');
  const read = Math.floor(i / 5) % 2 === 0;
  return number(
    read
      ? `Read the ${type === 'line' ? 'line graph' : type === 'column' ? 'column graph' : type}. How many birds for ${labels[idx]}?`
      : `Compare ${labels[idx]} and ${labels[idx + 1]}. What is the difference in bird counts?`,
    read ? a : diff,
    'birds',
    type === 'pictograph'
      ? 'Use the key: one symbol counts as two birds.'
      : type === 'line'
        ? 'Follow the day up to its dot, then across to the scale.'
        : 'Use the labels and counts, not the order of the categories.',
    read
      ? type === 'pictograph'
        ? `${counts[idx]} symbols × 2 = ${a} birds.`
        : `${labels[idx]} has a count of ${a}.`
      : `The two counts are ${a} and ${b}. Larger minus smaller = ${diff}.`,
    visual
  );
}
function summaries(i) {
  const start = rand(2, 7),
    step = rand(1, 3);
  // The repeated value is unique; both odd and even lists have a well-defined median.
  const offsets = pick([
    [0, 1, 1, 2, 6],
    [0, 1, 2, 4, 4, 7]
  ]);
  const sorted = offsets.map((v) => start + v * step);
  const order = [...sorted.slice(2), ...sorted.slice(0, 2)];
  const mid = Math.floor(sorted.length / 2),
    median = (sorted[mid] + sorted[(sorted.length - 1) >> 1]) / 2;
  const sum = sorted.reduce((a, b) => a + b),
    mean = sum / sorted.length;
  const mode = sorted.find((v, j) => v === sorted[j - 1]),
    range = sorted.at(-1) - sorted[0];
  const entries = [
    ['mode', mode, 'Look for the value that repeats.', `${mode} appears twice; every other value appears once.`],
    ['range', range, 'Largest value minus smallest.', `${sorted.at(-1)} − ${sorted[0]} = ${range}.`],
    [
      'median',
      median,
      'Sort first. With two middle values, take their average.',
      `In order: ${sorted.join(', ')}. ${sorted.length % 2 ? 'The middle value is' : 'The middle pair averages to'} ${median}.`
    ],
    ['mean', mean, 'Add every value and divide by the number of values.', `${sum} ÷ ${sorted.length} = ${mean}.`]
  ];
  const [name, value, hint, why] = entries[i % 4];
  return number(
    `What is the ${name} number of shells per bucket?`,
    value,
    'shells',
    hint,
    why,
    table('Shell survey', ['Bucket', ...order.map((_, j) => j + 1)], [['Shells', ...order]])
  );
}
function distribution(i) {
  const k = rand(1, 3),
    types = [
      [
        'A single peak in the middle',
        [1, k + 1, k + 3, k + 1, 1],
        'Counts rise to the middle and fall evenly on each side.'
      ],
      ['Two peaks', [1, k + 3, 1, k + 3, 1], 'Two high groups are separated by a dip.'],
      ['Evenly spread', [k, k, k, k, k], 'Every value occurs the same number of times.'],
      [
        'A tail towards larger values',
        [k + 5, k + 2, 2, 1, 1],
        'Most results are low. Smaller counts stretch towards higher values.'
      ]
    ];
  const [answer, counts, why] = types[i % types.length],
    start = rand(1, 5),
    labels = counts.map((_, j) => start + j);
  return choice(
    'Shells per scoop are along the bottom; height counts scoops. What shape do you see?',
    answer,
    types.map((t) => t[0]).filter((v) => v !== answer),
    'Look at the whole pattern: peaks, tails and gaps.',
    why,
    graph(labels, counts, 'column', 'Frequency of shell counts')
  );
}
export const statistics = [
  ['Collect a tally', collect],
  ['Read & compare graphs', displays],
  ['Shape of the data', distribution],
  ['Data detectives', summaries],
  [
    'Recover a missing observation',
    () => {
      const mean = rand(5, 18),
        a = rand(1, 4),
        b = rand(1, 3);
      const first = mean - a,
        second = mean + b,
        third = mean - 1,
        answer = 4 * mean - first - second - third;
      return {
        ...number(
          `Four buckets average ${mean} shells. The labels show ${first}, ${second}, ${third} and a smudge. How many shells were in the last bucket?`,
          answer,
          'shells',
          'Work backwards from the mean to the total of all four.',
          `Total = 4 × ${mean} = ${4 * mean}. Known shells = ${first + second + third}. Missing = ${answer}.`
        ),
        step: `If all four buckets held ${mean}, they would contain ${4 * mean} shells altogether. Subtract the three known buckets.`
      };
    }
  ]
];
