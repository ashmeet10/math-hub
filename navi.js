const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const cheers = ['Correct! Well done, champ!', 'Correct! High five, explorer!', 'Correct! You worked it out!'];
let wins = 0;
export function cheer() {
  const line = cheers[wins];
  wins = (wins + 1) % cheers.length;
  return line;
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
