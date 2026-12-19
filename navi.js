const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
