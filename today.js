import { dailySkills, dailyRun, phases } from './daily-plan.js';
import { answerInputs, readAnswer, solution } from './trails/answers.js';
import { esc } from './trails/tools.js';
import { setupCompanion } from './companion.js';
import { cheer } from './navi.js';

const $ = id => document.getElementById(id);
let day, skills, run, phase = -1, state = 'ready', item, answered = false;
let remaining = 0, deadline = null, timer, paused = false, away = false;
const navi = setupCompanion(() => item.q.hint, () => item.q.step || item.q.why);
navi.hide();

async function pack() {
  const date = new Date();
  $('start').disabled = true;
  $('loading').textContent = 'Packing today’s puzzles…';
  try {
    skills = await dailySkills(date);
  } catch (error) {
    console.error('Could not load the daily skills', error);
    $('loading').textContent = 'Today’s puzzles could not load. Check your connection and reload this page.';
    return;
  }
  day = date.toDateString();
  run = dailyRun(skills);
  $('date').textContent = date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  $('skills').innerHTML = skills.map(s => `<article><svg viewBox="0 0 400 112" aria-hidden="true"><use href="park-art.svg#${s.art}"/></svg><strong>${esc(s.name)}</strong></article>`).join('');
  $('start').disabled = false;
  $('loading').textContent = '';
}

function begin() {
  if (state !== 'ready' && state !== 'break') return;
  if (state === 'ready' && day !== new Date().toDateString()) { pack(); return; }
  phase++;
  run.begin();
  state = 'active';
  remaining = phases[phase].minutes * 60000;
  deadline = null;
  paused = false;
  $('welcome').hidden = $('break').hidden = true;
  $('active').hidden = false;
  document.querySelectorAll('.route li').forEach((li, i) => {
    if (i === phase) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  });
  $('phase').textContent = phases[phase].name;
  $('submit').textContent = phase ? 'Submit answer' : 'Check answer';
  $('receipt').textContent = phase ? 'Your answers and explanations will be reviewed when the timer ends.' : '';
  showPuzzle();
  syncClock();
}

function showPuzzle() {
  item = run.draw();
  if (!item) { finish('No more fresh puzzles were available for this stage.'); return; }
  answered = false;
  const { id, q } = item;
  $('skill').textContent = skills[id].name;
  $('prompt').textContent = q.prompt;
  $('visual').innerHTML = q.visual || '';
  $('inputs').innerHTML = answerInputs(q);
  $('error').textContent = '';
  $('answer-form').hidden = false;
  $('feedback').hidden = true;
  $('coaching').hidden = phase !== 0;
  if (phase === 0) {
    $('coaching').textContent = `Navi’s reminder: ${skills[id].tip}`;
    navi.reset();
  } else navi.hide();
  $('prompt').focus();
}

// Reconcile on events as well as ticks: delayed callbacks must not allow a
// late submission. Breaks and hidden time never count towards the next stage.
function syncClock() {
  clearTimeout(timer);
  if (state !== 'active') return;
  const now = performance.now();
  if (deadline !== null) remaining = Math.max(0, deadline - now);
  if (!remaining) { finish(); return; }
  const suspended = paused || document.hidden || away;
  deadline = suspended ? null : now + remaining;
  $('work').hidden = suspended;
  $('paused').hidden = !suspended;
  $('pause').textContent = paused ? 'Resume' : 'Pause';
  const seconds = Math.ceil(remaining / 1000);
  $('clock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  if (!suspended) timer = setTimeout(syncClock, remaining - (seconds - 1) * 1000);
}

function resultsFor(index) {
  const section = document.createElement('section');
  const head = document.createElement('h3');
  const scores = run.scores[index];
  const total = scores.reduce((n, s) => n + s.answered, 0), correct = scores.reduce((n, s) => n + s.correct, 0);
  head.textContent = `${phases[index].name}: ${total ? `${correct} correct out of ${total} answered` : 'No answers submitted'}`;
  section.append(head);
  scores.forEach((score, id) => {
    if (!score.answered) return;
    const row = document.createElement('article');
    row.innerHTML = `<strong>${esc(skills[id].name)}</strong> · ${score.correct}/${score.answered} correct`;
    score.mistakes.forEach(({ q, submitted }, j) => {
      row.insertAdjacentHTML('beforeend', `<details><summary>Revisit missed puzzle ${j + 1}</summary>
        <p>${esc(q.prompt)}</p><div class="illustration">${q.visual || ''}</div>
        <p>Your answer: ${esc(submitted)} · Answer: ${esc(solution(q))}</p><p>${esc(q.why)}</p></details>`);
    });
    section.append(row);
  });
  return section;
}

function finish(reason = 'Time’s up! Only submitted answers count.') {
  clearTimeout(timer);
  deadline = null;
  state = phase === 2 ? 'done' : 'break';
  navi.hide();
  $('active').hidden = true;
  $('break').hidden = false;
  $('review-title').textContent = state === 'done' ? 'Session complete. Well done, explorer!' : `${phases[phase].name} complete`;
  $('review-note').textContent = `${reason} Take your time with the notes below.`;
  const stages = state === 'done' ? [0, 1, 2] : [phase];
  $('results').replaceChildren(...stages.map(resultsFor));
  $('advance').hidden = state === 'done';
  if (state !== 'done') $('advance').textContent = `Start ${phases[phase + 1].name} · 5 min`;
  const missed = skills.filter((_, i) => run.scores[1][i].answered > run.scores[1][i].correct);
  $('next-note').textContent = phase === 0 ? 'Quick Test 1 checks the skills you saw in revision, without hints.' :
    phase === 1 ? (missed.length ? `Quick Test 2 starts with fresh practice on: ${missed.map(s => s.name).join(', ')}.` :
      'Quick Test 2 has fresh puzzles on your revised skills.') : 'Your session is finished. These notes disappear when you leave or reload.';
  $('review-title').focus();
}

$('start').addEventListener('click', begin);
$('advance').addEventListener('click', begin);
$('pause').addEventListener('click', () => { paused = !paused; syncClock(); });
$('next').addEventListener('click', () => {
  syncClock();
  if (state === 'active' && deadline !== null && answered) showPuzzle();
});
$('answer-form').addEventListener('input', () => { $('error').textContent = ''; });
$('answer-form').addEventListener('submit', e => {
  e.preventDefault();
  syncClock();
  if (state !== 'active' || deadline === null || answered) return;
  const result = readAnswer(item.q, $('inputs'));
  if (result.error) {
    $('error').textContent = result.error;
    result.field.focus();
    return;
  }
  run.record(result.correct, result.submitted);
  answered = true;
  if (phase) {
    const count = run.scores[phase].reduce((n, s) => n + s.answered, 0);
    $('receipt').textContent = `${count} ${count === 1 ? 'answer' : 'answers'} submitted. Keep going!`;
    showPuzzle();
  } else {
    $('answer-form').hidden = true;
    navi.hide();
    $('feedback').hidden = false;
    $('verdict').textContent = result.correct ? cheer() : 'Not correct yet. Let’s look together!';
    $('working').textContent = `Your answer: ${result.submitted} · Answer: ${solution(item.q)}. ${item.q.why}`;
    $('verdict').focus();
  }
});
document.addEventListener('visibilitychange', syncClock);
window.addEventListener('pagehide', () => { away = true; syncClock(); });
window.addEventListener('pageshow', () => { away = false; syncClock(); });
pack();
