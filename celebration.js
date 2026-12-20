const styles = ['confetti', 'stars', 'bubbles', 'streamers', 'firework', 'ripples',
  'speedlines', 'petals', 'hearts', 'comets', 'pinwheel'];
const colors = ['#fbb871', '#ff99a7', '#86ddd1', '#c4b8ff', '#fff1ab'];
const rand = (low, high) => low + Math.floor(Math.random() * (high - low + 1));

export function createCelebration(layer) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pieces = Array.from({ length: 20 }, (_, i) => {
    const piece = document.createElement('i');
    piece.style.color = colors[i % colors.length];
    piece.style.setProperty('--angle', (i * 18) + 'deg');
    layer.appendChild(piece);
    return piece;
  });
  const bag = [];
  let lastStyle;
  return {
    reset() { delete layer.dataset.style; },
    play() {
      if (motion.matches) return;
      if (!bag.length) {
        bag.push(...styles);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = rand(0, i);
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        const end = bag.length - 1;
        if (bag[end] === lastStyle) [bag[0], bag[end]] = [bag[end], bag[0]];
      }
      for (const el of pieces) {
        el.style.setProperty('--left', rand(0, 98) + '%');
        el.style.setProperty('--top', rand(2, 94) + '%');
        el.style.setProperty('--dx', rand(-40, 40) + 'px');
        el.style.setProperty('--spin', rand(90, 430) + 'deg');
        el.style.setProperty('--delay', rand(0, 160) + 'ms');
      }
      lastStyle = bag.pop();
      layer.dataset.style = lastStyle;
    }
  };
}
