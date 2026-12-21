import {
  rand,
  pick,
  number,
  choice,
  svg,
  line,
  text,
  circle,
  poly,
  table,
  clock12,
  clock24,
  angleName,
  angleDrawing
} from './tools.js';

const families = [
  [
    ['mm', 1],
    ['cm', 10],
    ['m', 1000],
    ['km', 1000000]
  ],
  [
    ['g', 1],
    ['kg', 1000]
  ],
  [
    ['mL', 1],
    ['L', 1000]
  ]
];
const contexts = [
  [
    ['the thickness of a coin', 'mm'],
    ['the length of a pencil', 'cm'],
    ['the length of a classroom', 'm'],
    ['a road trip between cities', 'km']
  ],
  [
    ['the mass of one paperclip', 'g'],
    ['the mass of a filled schoolbag', 'kg']
  ],
  [
    ['one spoonful of water', 'mL'],
    ['the capacity of a bathtub', 'L']
  ]
];
function metric(i) {
  const group = Math.floor(i / 2) % 3,
    units = families[group];
  if (i % 2 === 0) {
    const [item, unit] = pick(contexts[group]);
    return choice(
      `Which everyday metric unit best suits ${item}?`,
      unit,
      [...new Set([...units.map((u) => u[0]), group === 0 ? 'L' : 'cm'])].filter((u) => u !== unit),
      'Think about what you are measuring and the size of one unit.',
      `For ${item}, ${unit} gives a convenient size to count.`
    );
  }
  const k = rand(0, units.length - 2),
    [small, s] = units[k],
    [large, l] = units[k + 1];
  const ratio = l / s,
    amount = (rand(1, 8) * 10 + rand(1, 9)) / 10,
    scaled = Math.round(amount * ratio);
  const reverse = Math.floor(i / 6) % 2;
  return number(
    `Convert ${reverse ? scaled : amount} ${reverse ? small : large} into ${reverse ? large : small}.`,
    reverse ? amount : scaled,
    reverse ? large : small,
    `One ${large} contains ${ratio} ${small}.`,
    `${reverse ? scaled : amount} ${reverse ? '÷' : '×'} ${ratio} = ${reverse ? amount : scaled}.`
  );
}

function garden(i) {
  const kind = Math.floor(i / 2) % 3,
    w = rand(5, 9),
    h = kind === 1 ? w : rand(3, 5);
  const notchW = rand(2, w - 2),
    notchH = rand(1, h - 1),
    area = i % 2 === 0;
  const pts =
    kind === 2
      ? [
          [0, 0],
          [w - notchW, 0],
          [w - notchW, notchH],
          [w, notchH],
          [w, h],
          [0, h]
        ]
      : [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h]
        ];
  const scale = 17;
  const grid = pts.map(([x, y]) => [16 + x * scale, 12 + y * scale]);
  const visual = svg(
    w * scale + 32,
    h * scale + 24,
    `A ${w} by ${h} metre garden${kind === 2 ? ` with a ${notchW} by ${notchH} corner removed` : ''}.`,
    poly(grid) +
      `<defs><clipPath id="garden-cut"><polygon points="${grid.map((p) => p.join(',')).join(' ')}"/></clipPath></defs><g clip-path="url(#garden-cut)">` +
      Array.from({ length: w - 1 }, (_, x) =>
        line(33 + x * scale, 12, 33 + x * scale, 12 + h * scale, '#668b83', 1)
      ).join('') +
      Array.from({ length: h - 1 }, (_, y) =>
        line(16, 29 + y * scale, 16 + w * scale, 29 + y * scale, '#668b83', 1)
      ).join('') +
      '</g>'
  );
  const value = area ? w * h - (kind === 2 ? notchW * notchH : 0) : 2 * (w + h);
  const proof = area
    ? `${w} × ${h}${kind === 2 ? ` − ${notchW} × ${notchH}` : ''} = ${value} m².`
    : kind === 2
      ? `Trace the six edges: ${w - notchW} + ${notchH} + ${notchW} + ${h - notchH} + ${w} + ${h} = ${value} m.`
      : `Two lengths and two widths: 2 × (${w} + ${h}) = ${value} m.`;
  return number(
    `Each little square is 1 m by 1 m. What is the ${area ? 'area' : 'perimeter'} of this garden?`,
    value,
    area ? 'm²' : 'm',
    area
      ? 'Count square metres inside. You can subtract a missing corner.'
      : 'Trace only the outside fence, including any turns.',
    proof,
    visual
  );
}
function missing(i) {
  const w = rand(5, 11),
    h = rand(2, 4),
    type = i % 5;
  if (type === 2)
    return number(
      `A square has perimeter ${4 * w} cm. How long is one side?`,
      w,
      'cm',
      'A square has four equal sides.',
      `${4 * w} ÷ 4 = ${w} cm.`
    );
  if (type === 3)
    return number(
      `A square mat covers ${w * w} m². How long is one side?`,
      w,
      'm',
      'Which number multiplied by itself gives the area?',
      `${w} × ${w} = ${w * w}, so each side measures ${w} m.`
    );
  if (type === 4) {
    const cut = rand(1, w - 2),
      left = w * h - 2 * cut;
    return number(
      `A ${w} m by ${h} m mat has a rectangular notch cut out. The mat now covers ${left} m². The notch is 2 m wide. How long is the notch?`,
      cut,
      'm',
      'Find the missing area first. Then divide by the notch width.',
      `The missing part covers ${w * h} − ${left} = ${2 * cut} m². Its length is ${2 * cut} ÷ 2 = ${cut} m.`
    );
  }
  return type === 0
    ? number(
        `A rectangular mat has area ${w * h} m² and width ${h} m. Find its length.`,
        w,
        'm',
        'How many rows of that width fit inside the area?',
        `${w * h} ÷ ${h} = ${w} m.`
      )
    : number(
        `A rectangle has perimeter ${2 * (w + h)} m and width ${h} m. Find its length.`,
        w,
        'm',
        'Half the perimeter is one width plus one length.',
        `${2 * (w + h)} ÷ 2 − ${h} = ${w} m.`
      );
}
function clockFace(m) {
  const pos = (turn, r) => [90 + r * Math.sin(turn * 2 * Math.PI), 90 - r * Math.cos(turn * 2 * Math.PI)];
  let face = circle(90, 90, 81, '#efe7ff');
  for (let n = 1; n <= 12; n++) {
    const [x, y] = pos(n / 12, 65);
    face += text(x, y + 5, n, 14);
  }
  return svg(
    180,
    180,
    `Short hand at hour ${Math.floor(m / 60) % 12 || 12}, long hand at ${(m % 60) / 5 || 12}.`,
    face +
      line(90, 90, ...pos(m / 720, 38), '#372e56', 6) +
      line(90, 90, ...pos((m % 60) / 60, 58), '#167366', 3) +
      circle(90, 90, 5)
  );
}
function clocks(i) {
  const m = (Math.floor(i / 3) % 4 === 3 ? pick([0, 12]) : rand(0, 23)) * 60 + rand(0, 11) * 5;
  const analog = i % 3 === 0,
    to24 = i % 3 === 1;
  const fmt = analog || !to24 ? clock12 : clock24;
  return choice(
    analog
      ? `Read this clock. It is ${m < 720 ? 'before' : 'after or at'} midday. Choose the digital time.`
      : `Write ${to24 ? clock12(m) : clock24(m)} in ${to24 ? '24' : '12'}-hour time.`,
    fmt(m),
    [60, 720, 5].map((offset) => fmt((m + offset) % 1440)),
    analog ? 'The long hand counts minutes in fives.' : 'Midnight starts hour 00. Midday starts hour 12.',
    `${clock24(m)} and ${clock12(m)} name the same time.`,
    analog ? clockFace(m) : ''
  );
}
function journey(i) {
  const start = rand(6, 21) * 60 + rand(0, 11) * 5,
    first = rand(2, 8) * 5,
    second = rand(2, 8) * 5;
  if (i % 2)
    return number(
      `A night walk starts at ${clock24(1380 + first)} and ends at ${clock24(1440 + second)} the next day. How long is it?`,
      60 - first + second,
      'minutes',
      'Count to midnight, then add the minutes after midnight.',
      `${60 - first} minutes to midnight + ${second} minutes after = ${60 - first + second} minutes.`
    );
  return number(
    'Use the shuttle timetable. How many minutes from the garden to the lookout?',
    first + second,
    'minutes',
    'Work out each leg, then add them.',
    `${first} + ${second} = ${first + second} minutes.`,
    table(
      'Park shuttle · same day',
      ['Stop', 'Time'],
      [
        ['Garden', clock24(start)],
        ['Jetty', clock24(start + first)],
        ['Lookout', clock24(start + first + second)]
      ]
    )
  );
}
function calendar() {
  const month = rand(0, 11),
    year = rand(2024, 2030),
    day = rand(2, 21),
    delta = rand(2, 7);
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7,
    count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const name = new Date(Date.UTC(year, month)).toLocaleDateString('en-AU', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
  const rows = Array.from({ length: Math.ceil((offset + count) / 7) }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => {
      const d = 7 * r + c - offset + 1;
      return d >= 1 && d <= count ? d : '';
    })
  );
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    target = days[(offset + day + delta - 1) % 7];
  return choice(
    `Camp starts on the ${day}${day === 2 ? 'nd' : day === 3 ? 'rd' : day === 21 ? 'st' : 'th'}. Which weekday is ${delta} days later?`,
    target,
    days.filter((v) => v !== target),
    'Start on the camp date. Each move to the next date is one day.',
    `${day} + ${delta} = ${day + delta}. Look up that date: ${target}.`,
    table(name, days, rows)
  );
}
const groups = [[15, 30, 45, 60, 75], [90], [105, 120, 135, 150, 165], [180], [200, 225, 250, 270, 300, 330], [360]];
function angles(i) {
  const n = pick(groups[Math.floor(i / 3) % 6]),
    type = i % 3;
  if (type === 0)
    return choice(
      'What kind of turn is shaded?',
      angleName(n),
      groups.map((g) => angleName(g[0])).filter((t) => t !== angleName(n)),
      'A quarter-turn is 90°, half a turn is 180° and a full turn is 360°.',
      `The turn is ${n}°: ${angleName(n).toLowerCase()}.`,
      angleDrawing(n)
    );
  if (type === 1)
    return {
      ...number(
        'Estimate the shaded turn, to within 10 degrees.',
        n,
        'degrees',
        'Use a quarter-turn or a half-turn as your reference.',
        `The turn measures ${n}°. Estimates within 10° count.`,
        angleDrawing(n)
      ),
      tolerance: 10
    };
  return number(
    'Measure the turn anticlockwise from the right-hand ray.',
    n,
    'degrees',
    'Start at 0. Each little tick adds 5 degrees.',
    `The green ray has turned ${n}° (${angleName(n).toLowerCase()}).`,
    angleDrawing(n, true)
  );
}
function construct(i) {
  const n = pick(groups[i % groups.length]);
  return {
    ...number(
      `Build a ${n}° turn. Move the green ray, then check.`,
      n,
      'degrees',
      'Move anticlockwise from the right-hand ray.',
      `The target turn is ${n}° (${angleName(n).toLowerCase()}).`
    ),
    kind: 'angle',
    reviewVisual: angleDrawing(n, true)
  };
}
export const measurement = [
  ['Metric toolkit', metric],
  ['Garden area & fence', garden],
  ['Missing side', missing],
  ['Clock switch', clocks],
  ['Shuttle timetable', journey],
  ['Calendar camp', calendar],
  ['Angle detective', angles],
  ['Build an angle', construct],
  [
    'Fence order challenge',
    () => {
      const w = rand(7, 18),
        h = rand(3, 8),
        gate = rand(1, 3),
        roll = rand(4, 9),
        length = 2 * (w + h) - gate;
      return {
        ...number(
          `A ${w} m by ${h} m garden needs a fence, except for a ${gate} m gate. Rolls are ${roll} m long and can be cut. How many whole rolls must Navi buy?`,
          Math.ceil(length / roll),
          'rolls',
          'Find the boundary length, leave out the gate, then think about the last part-roll.',
          `The fence needs ${length} m. ${Math.ceil(length / roll) - 1} rolls are too short; ${Math.ceil(length / roll)} rolls supply ${Math.ceil(length / roll) * roll} m.`
        ),
        step: `Two lengths and two widths make ${2 * (w + h)} m. Take away the ${gate} m opening before dividing.`
      };
    }
  ]
];
