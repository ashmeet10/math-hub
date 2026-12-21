import { rand, pick, number, choice, svg, line, text, circle, poly } from './tools.js';

const polygons = ['triangle', 'square', 'regular pentagon', 'regular hexagon'];
function polygonPoints(n, cx, cy, r, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = turn - Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}
function polygonArt(n) {
  return svg(
    180,
    120,
    `${polygons[n - 3]} with equal sides and angles`,
    poly(polygonPoints(n, 90, 60, 48, n === 4 ? Math.PI / 4 : 0))
  );
}
function flat(i) {
  const n = rand(3, 6),
    name = polygons[n - 3];
  if (i % 3 === 0)
    return choice(
      'Name this flat shape.',
      name,
      polygons.filter((p) => p !== name),
      'Trace the outline and count the corners.',
      `It has ${n} straight sides and ${n} vertices.`,
      polygonArt(n)
    );
  const feature = i % 3 === 1 ? 'sides' : 'vertices';
  return number(
    `How many ${feature} does this ${name} have?`,
    n,
    feature,
    'Mark a starting corner and travel around once.',
    `A ${name} has ${n} sides meeting at ${n} vertices.`,
    polygonArt(n)
  );
}
const solids = [
  { name: 'rectangular prism', faces: 6, edges: 12, vertices: 8, base: 'Rectangle' },
  { name: 'triangular prism', faces: 5, edges: 9, vertices: 6, base: 'Triangle' },
  { name: 'square pyramid', faces: 5, edges: 8, vertices: 5, base: 'Square' },
  { name: 'cylinder', faces: 2, edges: 2, vertices: 0, base: 'Circle' }
];
const ellipse = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="#333956" stroke-width="2"/>`;
function objectArt(k, cut) {
  let art, section;
  if (k === 3) {
    art =
      `<path d="M56 31H132V83C132 101 56 101 56 83Z" fill="#82cabb" stroke="#333956" stroke-width="2"/>` +
      ellipse(94, 31, 38, 12, '#ceeade');
    section = cut === 'vertical' ? rect(56, 31, 76, 52, '#ffb075') : ellipse(94, 57, 38, 12, '#ffb075');
  } else if (k === 2) {
    const apex = [91, 14],
      base = [
        [28, 79],
        [99, 101],
        [151, 72],
        [80, 50]
      ];
    art = poly([base[0], base[1], apex]) + poly([base[1], base[2], apex], '#82bdb4');
    section = poly(
      base.map(([x, y]) => [(x + apex[0]) / 2, (y + apex[1]) / 2]),
      '#ffb075'
    );
  } else {
    const front =
      k === 1
        ? [
            [27, 88],
            [57, 33],
            [87, 88]
          ]
        : [
            [33, 46],
            [102, 46],
            [102, 97],
            [33, 97]
          ];
    const back = front.map(([x, y]) => [x + 39, y - 20]);
    art = poly(back, '#c7e9d8');
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length;
      art += poly([front[i], front[j], back[j], back[i]], i % 2 ? '#8dc1bb' : '#c3dace');
    }
    art += poly(front);
    section = poly(
      front.map(([x, y]) => [x + 19.5, y - 10]),
      '#ffb075'
    );
  }
  return svg(
    185,
    115,
    `${solids[k].name}${cut ? ' with the cut surface highlighted' : ''}`,
    art + (cut ? `<g opacity=".8" stroke-dasharray="4 2">${section}</g>` : '')
  );
}
function features(i) {
  const k = i % 4,
    s = solids[k],
    field = ['faces', 'edges', 'vertices'][Math.floor(i / 4) % 3];
  const word = field === 'faces' ? 'flat faces' : field === 'edges' && k === 3 ? 'circular edges' : field;
  const why =
    k === 3
      ? 'A cylinder has 2 flat circular faces, 1 curved surface, 2 circular edges and no corners.'
      : `A ${s.name} has ${s.faces} flat faces, ${s.edges} edges and ${s.vertices} vertices, including the hidden ones.`;
  return number(
    `How many ${word} does a ${s.name} have?`,
    s[field],
    word,
    'A face is flat, an edge joins surfaces, and a vertex is a corner.',
    why,
    objectArt(k)
  );
}
const rect = (x, y, w, h, fill = '#bbdede') =>
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h]
    ],
    fill
  );
function net(i) {
  const k = i % 4,
    s = solids[k];
  let art = '',
    desc;
  if (k === 0) {
    let x = 20;
    for (const w of [40, 22, 40, 22]) {
      art += rect(x, 40, w, 30);
      x += w;
    }
    art += rect(20, 18, 40, 22) + rect(20, 70, 40, 22);
    desc = 'Six rectangles';
  } else if (k === 1) {
    for (let j = 0; j < 3; j++) art += rect(34 + j * 36, 40, 36, 32);
    art +=
      poly([
        [70, 40],
        [106, 40],
        [88, 9]
      ]) +
      poly([
        [70, 72],
        [106, 72],
        [88, 103]
      ]);
    desc = 'Three rectangles and two matching triangles';
  } else if (k === 2) {
    art += rect(65, 40, 42, 42);
    for (const pts of [
      [
        [65, 40],
        [107, 40],
        [86, 8]
      ],
      [
        [65, 82],
        [107, 82],
        [86, 114]
      ],
      [
        [65, 40],
        [65, 82],
        [33, 61]
      ],
      [
        [107, 40],
        [107, 82],
        [139, 61]
      ]
    ])
      art += poly(pts);
    desc = 'One square and four triangles';
  } else {
    art = rect(21, 46, 2 * Math.PI * 18, 27) + ellipse(69, 28, 18, 18, '#ffdea6') + ellipse(69, 91, 18, 18, '#ffdea6');
    desc = 'One rectangle and two equal circles';
  }
  return choice(
    'Imagine folding or rolling this net. Which object does it make?',
    s.name,
    solids.filter((o) => o !== s).map((o) => o.name),
    'Look for the bases first. Which pieces can wrap around them?',
    `${desc} make a ${s.name}.`,
    svg(180, 119, desc, art)
  );
}
function sections(i) {
  const k = i % 4,
    s = solids[k],
    vertical = k === 3 && Math.floor(i / 4) % 2;
  const how = vertical ? 'down through its central axis' : 'parallel to its base, halfway up';
  const answer = vertical ? 'Rectangle' : s.base;
  return choice(
    `Slice this ${s.name} ${how}. What shape is the cut surface?`,
    answer,
    ['Square', 'Rectangle', 'Circle', 'Triangle', 'Oval'].filter(
      (v) => v !== answer && !(answer === 'Square' && v === 'Rectangle')
    ),
    vertical
      ? 'Think about the straight height and the width across both circles.'
      : 'Look at the outline of its base.',
    vertical
      ? 'The cut spans the height and diameter, forming a rectangle.'
      : `A cut parallel to the ${s.name}’s base has the same shape: ${answer.toLowerCase()}.`,
    objectArt(k, vertical ? 'vertical' : 'parallel')
  );
}
function plane(x, y, destination) {
  const px = (n) => 118 + n * 18,
    py = (n) => 113 - n * 18;
  let grid = '';
  for (let n = -5; n <= 5; n++) {
    grid +=
      line(px(n), 20, px(n), 206, n === 0 ? '#344361' : '#c4cedc', n === 0 ? 2 : 1) +
      line(25, py(n), 211, py(n), n === 0 ? '#344361' : '#c4cedc', n === 0 ? 2 : 1);
    if (n) {
      grid += text(px(n), 126, n, 10) + text(108, py(n) - 2, n, 10);
    }
  }
  grid +=
    text(222, 116, 'x') +
    text(119, 14, 'y') +
    text(109, 126, '0', 10) +
    circle(px(x), py(y), 5, '#a63654') +
    text(px(x) + 9, py(y) - 6, 'P', 12);
  if (destination) {
    const [nx, ny] = destination;
    grid +=
      line(px(x), py(y), px(nx), py(ny), '#276963') +
      circle(px(nx), py(ny), 5, '#276963') +
      text(px(nx) + 10, py(ny) - 6, 'P′', 12);
  }
  return svg(
    236,
    220,
    `Point P is ${Math.abs(x)} units ${x < 0 ? 'left' : 'right'} and ${Math.abs(y)} units ${y < 0 ? 'down' : 'up'} from the origin.${destination ? ` Its image is at ${destination.join(', ')}.` : ''}`,
    grid
  );
}
const pair = (x, y) => `(${x}, ${y})`;
function shapeMoves(i) {
  const y = rand(1, 2),
    original = [
      [-5, y],
      [-2, y],
      [-4, y + 2]
    ],
    kind = i % 3,
    dx = rand(5, 6),
    dy = rand(-2, 1);
  const image = original.map(([x, y]) => (kind === 0 ? [x + dx, y + dy] : kind === 1 ? [-x, y] : [y, -x]));
  const plot = (pts) => pts.map(([x, y]) => [130 + x * 19, 110 - y * 19]);
  const names = ['Translation (slide)', 'Reflection (flip)', 'Rotation (turn)'];
  let grid = '';
  for (let n = -5; n <= 5; n++) {
    grid += line(130 + 19 * n, 12, 130 + 19 * n, 208, n === 0 ? '#344361' : '#c4cedc', n === 0 ? 2 : 1);
    grid += line(28, 110 - 19 * n, 232, 110 - 19 * n, n === 0 ? '#344361' : '#c4cedc', n === 0 ? 2 : 1);
  }
  for (const [pts, label, colour] of [
    [original, 'A', '#b6dbcf'],
    [image, 'B', '#f8ca83']
  ]) {
    const corners = plot(pts);
    grid +=
      poly(corners, colour) +
      text(corners.reduce((s, p) => s + p[0], 0) / 3, corners.reduce((s, p) => s + p[1], 0) / 3 + 4, label, 12);
  }
  const why =
    kind === 0
      ? 'Every corner moved by the same amount, without turning.'
      : kind === 1
        ? 'B is the mirror image of A across the vertical axis.'
        : 'A turned a quarter-turn clockwise about the centre of the grid.';
  return choice(
    'Triangle A moved to B. Which transformation happened?',
    names[kind],
    names.filter((n) => n !== names[kind]),
    'Compare the long edge and the point. Did they slide together, mirror or turn?',
    why,
    svg(
      260,
      220,
      `Triangle A corners: ${original.map((p) => pair(...p)).join('; ')}. Triangle B corners: ${image.map((p) => pair(...p)).join('; ')}.`,
      grid
    )
  );
}
function point() {
  return pick([-4, -3, -2, -1, 1, 2, 3, 4]);
}
function coords() {
  const x = point(),
    y = point();
  return {
    ...number(
      'Where is point P? Enter its x and y coordinates.',
      [x, y],
      '',
      'Read across first (x), then up or down (y).',
      `From zero, move ${Math.abs(x)} ${x < 0 ? 'left' : 'right'} and ${Math.abs(y)} ${y < 0 ? 'down' : 'up'}: P = ${pair(x, y)}.`,
      plane(x, y)
    ),
    kind: 'pair'
  };
}
function moves(i) {
  const x = point(),
    y = point(),
    k = i % 3;
  let nx, ny, instruction, why;
  if (k === 0) {
    const dx = x > 0 ? -rand(1, 3) : rand(1, 3),
      dy = y > 0 ? -rand(1, 3) : rand(1, 3);
    nx = x + dx;
    ny = y + dy;
    instruction = `Translate P ${Math.abs(dx)} units ${dx < 0 ? 'left' : 'right'} and ${Math.abs(dy)} ${dy < 0 ? 'down' : 'up'}`;
    why = `Add ${dx} to x and ${dy} to y.`;
  } else if (k === 1) {
    const across = rand(0, 1);
    nx = across ? x : -x;
    ny = across ? -y : y;
    instruction = `Reflect P across the ${across ? 'x' : 'y'}-axis`;
    why = `Keep ${across ? 'x' : 'y'} and reverse the sign of ${across ? 'y' : 'x'}.`;
  } else {
    const cw = rand(0, 1);
    nx = cw ? y : -y;
    ny = cw ? -x : x;
    instruction = `Rotate P a quarter-turn ${cw ? 'clockwise' : 'anticlockwise'} about (0, 0)`;
    why = `For this turn, (x, y) becomes ${cw ? '(y, −x)' : '(−y, x)'}.`;
  }
  return {
    ...number(
      `${instruction}. Where does it land?`,
      [nx, ny],
      '',
      `Start at ${pair(x, y)}. Trace the move on the grid.`,
      `${why} The new point is ${pair(nx, ny)}.`,
      plane(x, y)
    ),
    kind: 'pair',
    reviewVisual: plane(x, y, [nx, ny])
  };
}
function symmetry(i) {
  const n = rand(3, 6),
    regular = rand(0, 1),
    shape = regular ? polygons[n - 3] : 'non-square rectangle',
    count = regular ? n : 2;
  return number(
    i % 2
      ? `What is the rotational symmetry order of this ${shape}?`
      : `How many lines of symmetry does this ${shape} have?`,
    count,
    i % 2 ? 'matches' : 'lines',
    i % 2
      ? 'How many times does it fit its outline during a full turn, including the final position?'
      : 'Imagine folding so the halves match exactly.',
    i % 2
      ? `It matches every ${360 / count}°, so there are ${count} matches in 360°.`
      : `There are ${count} folds that match both halves.`,
    regular ? polygonArt(n) : svg(180, 120, shape, rect(22, 28, 136, 64))
  );
}
function map(i) {
  const cols = ['A', 'B', 'C', 'D'],
    x = rand(0, 3),
    y = rand(0, 3);
  const dx = x < 2 ? 1 : -1,
    dy = y < 2 ? 1 : -1;
  const target = i % 2 ? `${cols[x + dx]}${y + dy + 1}` : `${cols[x]}${y + 1}`;
  let drawing = '';
  for (let a = 0; a < 4; a++) {
    drawing += text(59 + a * 36, 182, cols[a]) + text(24, 151 - a * 36, a + 1);
    for (let b = 0; b < 4; b++) drawing += rect(41 + a * 36, 22 + b * 36, 36, 36, (a + b) % 2 ? '#e4f6e8' : '#fff4d8');
  }
  drawing += text(59 + x * 36, 152 - y * 36, '★', 23) + text(116, 15, 'North ↑');
  return choice(
    i % 2
      ? `Start at the star. Move one cell ${dy > 0 ? 'north' : 'south'}, then one ${dx > 0 ? 'east' : 'west'}. Which cell now?`
      : 'Read the grid reference for the star.',
    target,
    shuffleCells(cols, target),
    'Read the column letter, then the row number. North is up.',
    `The star starts in ${cols[x]}${y + 1}.${i % 2 ? ` After the two moves you reach ${target}.` : ''}`,
    svg(220, 192, `Lettered map. The star is in column ${cols[x]}, row ${y + 1}; north is up.`, drawing)
  );
}
function shuffleCells(cols, target) {
  const all = cols.flatMap((c) => [1, 2, 3, 4].map((n) => c + n)).filter((v) => v !== target);
  const start = rand(0, all.length - 1);
  return [0, 1, 2].map((n) => all[(start + n) % all.length]);
}
export const space = [
  ['Shape scout', flat],
  ['Faces, edges & vertices', features],
  ['Fold a net', net],
  ['Slice a solid', sections],
  ['Slide, flip or turn?', shapeMoves],
  ['Move a point', moves],
  ['Mirror & turn', symmetry],
  ['Park grid references', map],
  ['Four-quadrant explorer', coords],
  [
    'Undo a map move',
    () => {
      const x = point(),
        y = point(),
        dx = x > 0 ? -2 : 2,
        dy = y > 0 ? -1 : 1;
      return {
        ...number(
          `The marker shows the finish. Navi moved 2 cells ${dx > 0 ? 'east' : 'west'} and 1 cell ${dy > 0 ? 'north' : 'south'}. Where did Navi start?`,
          [x, y],
          '',
          'Undo each move in the opposite direction.',
          `From ${pair(x + dx, y + dy)}, undo the vertical and horizontal moves to reach ${pair(x, y)}.`,
          plane(x + dx, y + dy)
        ),
        kind: 'pair',
        step: `Start at the marked finish. Move 1 cell ${dy > 0 ? 'south' : 'north'} first. Now reverse the sideways move.`
      };
    }
  ]
];
