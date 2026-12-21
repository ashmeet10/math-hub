import { jokes } from './jokes.js';
import { shuffle } from './trails/tools.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const cheers = ['Correct! Well done, champ!', 'Correct! High five, explorer!', 'Correct! You worked it out!'];
let wins = 0;
export function cheer() {
  const line = cheers[wins];
  wins = (wins + 1) % cheers.length;
  return line;
}

export function setupJokes(button, bubble) {
  const deck = shuffle(jokes);
  let joke = 0, reveal = false;
  button.addEventListener('click', () => {
    bubble.textContent = deck[joke][reveal ? 1 : 0];
    button.textContent = reveal ? 'Another maths joke' : 'Tell me the punchline!';
    if (reveal && ++joke === deck.length) {
      button.textContent = 'All jokes explored!';
      button.disabled = true;
    }
    reveal = !reveal;
  });
}

export function onNaviTap(button, respond) {
  const hand = button.querySelector('.navi-hand');
  let wave;
  button.addEventListener('click', () => {
    respond();
    wave?.cancel();
    if (!reducedMotion.matches && hand.animate) {
      wave = hand.animate(
        [{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)' },
          { transform: 'rotate(14deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }],
        { duration: 540, easing: 'ease-in-out' }
      );
    }
  });
}

export function setupClue(getClue, getWorking) {
  const button = document.getElementById('ask-navi'), bubble = document.getElementById('navi-clue');
  const more = document.createElement('button');
  more.type = 'button';
  more.textContent = 'Still stuck? Show me a step';
  more.hidden = true;
  more.className = 'joke-button';
  bubble.after(more);
  more.addEventListener('click', () => {
    bubble.textContent = getWorking();
    button.focus();
    more.hidden = true;
  });
  function reset() {
    more.hidden = true;
    bubble.hidden = true;
    bubble.textContent = '';
    button.setAttribute('aria-expanded', 'false');
  }
  onNaviTap(button, () => {
    if (!bubble.hidden) return reset();
    bubble.textContent = getClue();
    bubble.hidden = false;
    more.hidden = !getWorking;
    button.setAttribute('aria-expanded', 'true');
  });
  return reset;
}
