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

const places = {
  fractions: ['Fraction Cove', 'The sail is open! Those two panels share one sail. Want to join pieces or find the bigger share?',
    [['Join pieces', 'add'], ['Find the bigger share', 'bigger']]],
  decimals: ['Decimal Docks', 'Up goes the crate! Its label says 0.75 kg. Let’s read the places or weigh up a recipe.',
    [['Read decimal places', 'Decimal places'], ['Finish a recipe', 'Finish the recipe']]],
  measurement: ['Workshop Wharf', 'The clock hand turned! Shall we read a clock or build a turn of our own?',
    [['Read a clock', 'Clock switch'], ['Build an angle', 'Build an angle']]],
  bodmas: ['Bracket Mountain', 'Our flag is up! On this mountain, finding the first operation is the first foothold.',
    [['Start the BODMAS climb']]],
  numbers: ['Number Observatory', 'The telescope tilted! Zoom out to millions or follow the number line below zero.',
    [['Build big numbers', 'Build big numbers'], ['Explore below zero', 'Signed number lines']]],
  space: ['Compass Camp', 'The needle swung round! Want to follow a grid reference or turn a flat net into a solid?',
    [['Read a grid reference', 'Park grid references'], ['Fold a net', 'Fold a net']]],
  operations: ['Strategy Market', 'The stall is open! Shall we work out the change, or pack orders and see what’s left over?',
    [['Work out the change', 'Market money missions'], ['Pack an order', 'What about the remainder?']]],
  statistics: ['Data Lookout', 'The bars are up! We can record our own sightings or see what someone else’s graph tells us.',
    [['Count some birds', 'Collect a tally'], ['Read a graph', 'Read & compare graphs']]],
  probability: ['Chance Carnival', 'There goes the pointer! What could it land on? Let’s talk about chance or list the possibilities.',
    [['Explore chance words', 'Chance words'], ['List the outcomes', 'Build a sample space']]]
};
const districts = {
  waterfront: ['fractions', 'decimals', 'measurement'],
  ridge: ['bodmas', 'numbers', 'space'],
  green: ['operations', 'statistics', 'probability']
};
const introductions = {
  waterfront: 'Ahoy! Tap the sailboat, cargo crane or clock tower. I’ll help you choose a puzzle.',
  ridge: 'Up on the ridge, a flag, a telescope and a compass mark three trails. Pick a place to explore.',
  green: 'Welcome to the fair! Visit the stall, the counting board or the spinner to see what’s on.'
};
const lamps = { measurement: [85, 72], operations: [32, 54], numbers: [72, 76], decimals: [96, 19] };
const links = new Map([...document.querySelectorAll('.lesson-link')].map(a => [a.dataset.place, a]));
const panorama = document.getElementById('panorama'), landmarks = document.getElementById('landmarks');
const caption = document.getElementById('guide-caption'), greeting = document.getElementById('greeting');
const invitations = document.getElementById('invitations'), glider = document.querySelector('.glider');
const districtButtons = document.querySelectorAll('.districts [data-region]');
let region, front, departed;

function frame(index) {
  front = index;
  [...landmarks.children].forEach((el, i) => el.toggleAttribute('data-front', i === front));
  document.getElementById('place-count').textContent = `Place ${front + 1} of ${landmarks.children.length}`;
}
function visitPlace(id) {
  const [name, story, choices] = places[id];
  frame(districts[region].indexOf(id));
  for (const button of landmarks.children) button.setAttribute('aria-pressed', String(button.dataset.place === id));
  caption.textContent = `Navi at ${name}`;
  greeting.textContent = story;
  invitations.replaceChildren(...choices.map(([label, activity]) => {
    const link = document.createElement('a'), url = new URL(links.get(id).href);
    if (activity) url.searchParams.set(id === 'fractions' ? 'skill' : 'activity', activity);
    link.href = url.href;
    link.dataset.place = id;
    link.textContent = label;
    return link;
  }));
}
function openDistrict(next) {
  region = next;
  panorama.dataset.region = region;
  for (const button of districtButtons) button.setAttribute('aria-pressed', String(button.dataset.region === region));
  landmarks.replaceChildren(...districts[region].map(id => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'landmark';
    button.dataset.place = id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'invitations');
    const lamp = lamps[id];
    button.innerHTML = `<svg class="landmark-art" viewBox="0 0 140 95" aria-hidden="true"><use href="landmarks.svg#${id}"/><use class="part" href="landmarks.svg#${id}-part"/>${lamp ? `<g class="lamp" transform="translate(${lamp.join(' ')})"><circle r="8" fill="#ffdb7b" opacity=".4"/><circle r="3.5" fill="#fff3ac"/></g>` : ''}</svg><span class="signpost"></span>`;
    button.lastElementChild.textContent = places[id][0];
    button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') visitPlace(id); });
    button.addEventListener('focus', () => visitPlace(id));
    button.addEventListener('click', event => {
      visitPlace(id);
      if (event.detail === 0) invitations.firstElementChild.focus();
    });
    return button;
  }));
  frame(0);
  caption.textContent = 'Navi’s field guide';
  greeting.textContent = introductions[region];
  invitations.replaceChildren();
}
for (const button of districtButtons) button.addEventListener('click', () => openDistrict(button.dataset.region));
function browse(step) {
  const ids = districts[region];
  visitPlace(ids[(front + step + ids.length) % ids.length]);
}
document.getElementById('previous').addEventListener('click', () => browse(-1));
document.getElementById('following').addEventListener('click', () => browse(1));
document.querySelector('.welcome').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !invitations.children.length) return;
  if (invitations.contains(document.activeElement)) landmarks.children[front].focus();
  for (const button of landmarks.children) button.setAttribute('aria-pressed', 'false');
  invitations.replaceChildren();
  caption.textContent = 'Navi’s field guide';
  greeting.textContent = introductions[region];
});
document.getElementById('motion').addEventListener('click', event => {
  const paused = panorama.classList.toggle('still');
  event.currentTarget.textContent = paused ? 'Resume scenery' : 'Pause scenery';
});
openDistrict('waterfront');
document.getElementById('explorer').hidden = false;

// A restored document knows which link was followed. A fresh homecoming from
// a lesson can recognise its same-origin referrer; neither needs saved progress.
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-place]');
  if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    departed = link.dataset.place;
    glider.hidden = true;
  }
});
function homecoming(id) {
  if (id) {
    openDistrict(Object.keys(districts).find(key => districts[key].includes(id)));
    visitPlace(id);
  }
  caption.textContent = 'A glider from your travels';
  greeting.textContent = `Welcome back${id ? ` from ${places[id][0]}` : ''}! Your paper glider has landed. Where shall we go next?`;
  glider.hidden = false;
}
function previousPlace() {
  if (!document.referrer) return;
  const from = new URL(document.referrer);
  for (const [id, link] of links) {
    const url = new URL(link.href);
    if (url.origin === from.origin && url.pathname === from.pathname && url.searchParams.get('trail') === from.searchParams.get('trail')) return id;
  }
}
window.addEventListener('pageshow', event => {
  const id = event.persisted ? departed : previousPlace();
  if (id || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') homecoming(id);
});
