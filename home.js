import { onNaviTap } from './navi.js';

const periods = [
  [5, 'morning', 'Good morning, explorer!', '#fff3d4'],
  [12, 'day', 'Good afternoon, explorer!', '#ebf8ff'],
  [17, 'evening', 'Good evening, explorer!', '#ffeadf'],
  [20, 'night', 'Hello, stargazer!', '#262d50']
];
let nextChange;
function syncSky() {
  clearTimeout(nextChange);
  if (document.hidden) return;
  const now = new Date(), hour = now.getHours();
  const next = periods.findIndex(([start]) => hour < start);
  const [, sky, greeting, colour] = periods[next - 1] ?? periods[periods.length - 1];
  document.documentElement.dataset.sky = sky;
  document.getElementById('day-greeting').textContent = greeting;
  document.querySelector('meta[name="theme-color"]').content = colour;
  const boundary = new Date(now);
  boundary.setHours(next < 0 ? 24 + periods[0][0] : periods[next][0], 0, 0, 0);
  nextChange = setTimeout(syncSky, boundary - now);
}
syncSky();
document.addEventListener('visibilitychange', syncSky);
window.addEventListener('pageshow', syncSky);
window.addEventListener('focus', syncSky);
window.addEventListener('pagehide', () => clearTimeout(nextChange));

const joke = document.getElementById('joke'), punchline = document.getElementById('punchline');
function loadJokes() {
  import('./jokes.js').then(({ setupJokes }) => setupJokes(joke, punchline), () => {
    punchline.textContent = 'The jokes couldn’t load. Tap again to retry.';
    joke.addEventListener('click', loadJokes, { once: true });
  });
}
joke.addEventListener('click', loadJokes, { once: true });

const lines = [
  'High five! Five fingers make how many pairs? Tap my hand to find out.',
  'Two pairs, with one finger left over! Ready for another?',
  'Two hands, five fingers each. Tap to count them with me!',
  'Five plus five makes ten. Double high five!'
];
let turn = 0;
onNaviTap(document.getElementById('high-five'), () => {
  document.getElementById('greeting').textContent = lines[turn];
  turn = (turn + 1) % lines.length;
});
for (const card of document.querySelectorAll('.lesson')) {
  const button = card.querySelector('.preview'), peek = card.querySelector('.peek');
  function show(open) {
    button.setAttribute('aria-expanded', String(open));
    peek.hidden = !open;
  }
  card.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(true); });
  card.addEventListener('focusin', () => show(true));
  button.addEventListener('click', () => show(true));
  card.addEventListener('keydown', event => { if (event.key === 'Escape') show(false); });
}
