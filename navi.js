const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const cheers = ['Correct! Well done, champ!', 'Correct! High five, explorer!', 'Correct! You worked it out!'];
let wins = 0;
export function cheer() {
  const line = cheers[wins];
  wins = (wins + 1) % cheers.length;
  return line;
}

export function setupJokes(button, bubble) {
  const jokes = [
    ['Why did the cube pack six hats?', 'One for each face!'],
    ['Why did the fraction bring a friend to the picnic?', 'Two halves make a whole party!'],
    ['Why did the square take four pencils to art class?', 'One for each side!']
  ];
  let joke = 0, reveal = false;
  button.addEventListener('click', () => {
    bubble.textContent = jokes[joke][reveal ? 1 : 0];
    button.textContent = reveal ? 'Another maths joke' : 'Tell me the punchline!';
    if (reveal) joke = (joke + 1) % jokes.length;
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

export function setupClue(getClue) {
  const button = document.getElementById('ask-navi'), bubble = document.getElementById('navi-clue');
  function reset() {
    bubble.hidden = true;
    bubble.textContent = '';
    button.setAttribute('aria-expanded', 'false');
  }
  onNaviTap(button, () => {
    if (!bubble.hidden) return reset();
    bubble.textContent = getClue();
    bubble.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  });
  return reset;
}
