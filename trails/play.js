import { angleDrawing, esc, table } from './tools.js';
import { answerInputs, readAnswer, solution } from './answers.js';
import { cheer } from '../navi.js';
import { setupCompanion } from '../companion.js';
import { practiceRun, puzzleKey } from '../practice-run.js';
import { createCelebration } from '../celebration.js';

const trails = {
  decimals: [
    'Decimal Docks',
    'Decimals',
    'Line up the places, compare parts and uncover the whole.',
    () => import('./decimals.js')
  ],
  numbers: [
    'Number Observatory',
    'Numbers',
    'Explore place value, negative jumps and number properties.',
    () => import('./numbers.js')
  ],
  operations: [
    'Strategy Market',
    'Operations',
    'Choose a strategy, share leftovers and plan a purchase.',
    () => import('./operations.js')
  ],
  measurement: ['Workshop Wharf', 'Measurement', 'Measure, build and tell the time.', () => import('./measurement.js')],
  space: ['Compass Camp', 'Space', 'Fold a net, move a point and explore the map.', () => import('./space.js')],
  statistics: [
    'Data Lookout',
    'Statistics',
    'Collect a tally and find the story in a graph.',
    () => import('./statistics.js')
  ],
  probability: [
    'Chance Carnival',
    'Probability',
    'Explore what can happen and how likely it is.',
    () => import('./probability.js')
  ]
};
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const key = params.get('trail');
if (Object.hasOwn(trails, key)) {
  const [name, strand, description, load] = trails[key];
  const module = await load();
  start(name, strand, description, module[key]);
}

function start(name, strand, description, activities) {
  const progress = activities.map(() => 0);
  const run = practiceRun();
  const requested = params.get('activity'), initial = activities.findIndex(([label]) => label === requested);
  let selected = Math.max(0, initial),
    q,
    counts;
  const navi = setupCompanion(
      () => q.hint,
      () =>
        q.collect
          ? `So far you have recorded ${counts.reduce((a, b) => a + b, 0)} sightings. Find the ${q.collect.labels[q.collect.target]} row and read its count when your survey is complete.`
          : q.step || q.why
    ),
    celebration = createCelebration($('confetti'));
  document.title = `${name} · MathHub`;
  $('title').textContent = name;
  $('strand').textContent = strand;
  $('tagline').textContent = `${strand} trail`;
  $('description').textContent = requested && initial < 0 ? `${description} That activity is unavailable; choose a tile below.` : description;
  $('art').setAttribute('href', `park-art.svg#${key}`);
  $('tiles').innerHTML = activities
    .map(
      ([label], i) =>
        `<label><input type="radio" name="activity" value="${i}" ${i === selected ? 'checked' : ''}>${esc(label)}</label>`
    )
    .join('');
  $('play').hidden = false;
  $('mountain-link').hidden = key !== 'operations';

  function showSurvey() {
    const { labels, n, target } = q.collect,
      total = counts.reduce((a, b) => a + b, 0);
    $('survey-count').textContent = `${total} of ${n} sightings recorded.`;
    $('visual').innerHTML =
      table(
        'Your bird count',
        ['Bird', 'Sightings'],
        labels.map((l, i) => [l, counts[i]])
      ) + q.collect.chart(counts);
    for (const b of $('survey').querySelectorAll('button')) b.disabled = total === n;
    $('check').disabled = total !== n;
    q.answer = counts[target];
    q.why = `You recorded ${counts[target]} ${labels[target].toLowerCase()} out of ${n} sightings. Each tap counted one bird.`;
  }
  function next(focus = false) {
    const [label, generate] = activities[selected];
    q = null;
    for (let attempt = 0; attempt < 72 && !run.full; attempt++) {
      const candidate = generate(progress[selected]++);
      if (run.accept(puzzleKey(candidate))) {
        q = candidate;
        break;
      }
    }
    $('review').querySelector('.answer-diagram')?.remove();
    $('game').textContent = label;
    if (!q) {
      $('prompt').textContent = 'No fresh puzzle found in this activity. Pick another tile or choose another trail on MathHub!';
      $('visual').replaceChildren();
      $('survey').replaceChildren();
      $('answer-form').hidden = $('review').hidden = true;
      navi.hide();
      if (focus) $('prompt').focus();
      return;
    }
    $('prompt').textContent = q.prompt;
    $('visual').innerHTML = q.visual || '';
    $('survey').replaceChildren();
    $('error').textContent = '';
    $('check').disabled = false;
    $('review').hidden = true;
    $('review').classList.remove('win');
    $('answer-form').hidden = false;
    navi.reset();
    celebration.reset();
    if (q.collect) {
      counts = q.collect.labels.map(() => 0);
      $('survey').innerHTML =
        '<b>Tap once for each bird you see or imagine.</b><div class="survey-buttons">' +
        q.collect.labels.map((v, i) => `<button type="button" data-bird="${i}">+ ${esc(v)}</button>`).join('') +
        '</div><p role="status" id="survey-count"></p>';
      showSurvey();
    }
    if (q.kind === 'angle') $('visual').innerHTML = angleDrawing(0, true);
    $('inputs').innerHTML = answerInputs(q);
    if (focus) $('prompt').focus();
  }
  $('activities').addEventListener('change', (e) => {
    selected = Number(e.target.value);
    next();
  });
  $('survey').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-bird]');
    if (!b || b.disabled) return;
    counts[Number(b.dataset.bird)]++;
    showSurvey();
  });
  $('inputs').addEventListener('click', (e) => {
    if (e.target.id !== 'sign') return;
    const field = $('quantity');
    field.value = field.value.startsWith('-') ? field.value.slice(1) : '-' + field.value.replace(/^\+/, '');
    $('error').textContent = '';
    field.focus();
  });
  $('answer-form').addEventListener('input', (e) => {
    $('error').textContent = '';
    if (e.target.id === 'turn') {
      $('degrees').value = e.target.value + '°';
      $('visual').innerHTML = angleDrawing(Number(e.target.value), true);
    }
  });
  $('answer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('review').hidden || $('check').disabled) return;
    const { correct, submitted, error, field } = readAnswer(q, $('inputs'));
    if (error) {
      $('error').textContent = error;
      navi.offer();
      field.focus();
      return;
    }
    $('answer-form').hidden = true;
    navi.hide();
    $('review').hidden = false;
    $('outcome').textContent = correct ? cheer() : 'Not correct yet. Let’s work it out!';
    $('comparison').textContent = correct
      ? `Your answer: ${submitted}`
      : `Your answer: ${submitted} · Answer: ${solution(q)}`;
    $('why').textContent = q.why;
    if (q.reviewVisual)
      $('why').insertAdjacentHTML('afterend', `<figure class="answer-diagram">${q.reviewVisual}</figure>`);
    if (correct) {
      $('review').classList.add('win');
      celebration.play();
    }
    $('outcome').focus();
  });
  $('next').addEventListener('click', () => next(true));
  next();
}
