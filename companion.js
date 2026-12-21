import { onNaviTap } from './navi.js';

export function setupCompanion(getClue, getWorking) {
  const dock = document.getElementById('navi-dock');
  dock.innerHTML = `
    <button id="ask-navi" class="navi-portrait" type="button" aria-label="Talk to Navi" aria-controls="navi-speech" aria-expanded="false">
      <svg viewBox="0 0 200 200" aria-hidden="true"><use href="navi.svg#portrait"/><use class="navi-hand" href="navi.svg#hand"/></svg>
      <span>Navi</span>
    </button>
    <div id="navi-speech" class="navi-speech" role="region" aria-label="Navi’s help" hidden>
      <div class="navi-heading"><strong>Navi · Trail buddy</strong><button class="navi-close" type="button" aria-label="Close Navi’s help">×</button></div>
      <p id="navi-clue" role="status"></p>
      <button class="navi-more" type="button"></button>
    </div>
    <label class="navi-invite" for="ask-navi" aria-hidden="true">Tap me if you’re stuck!</label>`;
  const avatar = dock.querySelector('.navi-portrait'), bubble = dock.querySelector('.navi-speech');
  const message = dock.querySelector('#navi-clue'), more = dock.querySelector('.navi-more'), close = dock.querySelector('.navi-close');
  let stage, offered;
  function show(next) {
    stage = next;
    bubble.hidden = !next;
    avatar.setAttribute('aria-expanded', String(Boolean(next)));
    if (!next) { message.textContent = ''; return; }
    offered = true;
    message.textContent = next === 'offer' ? 'Want to work through this one together?' :
      next === 'clue' ? getClue() : getWorking();
    more.hidden = next === 'step';
    more.textContent = next === 'offer' ? 'Give me a hint' : 'Still stuck? Show me a step';
  }
  function dismiss() {
    if (bubble.contains(document.activeElement)) avatar.focus();
    show(null);
  }
  onNaviTap(avatar, () => stage ? dismiss() : show('clue'));
  close.addEventListener('click', dismiss);
  more.addEventListener('click', () => {
    if (stage === 'offer') show('clue');
    else { close.focus(); show('step'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && stage && !dock.hidden) dismiss();
  });
  return {
    reset() { show(null); offered = false; dock.hidden = false; },
    hide() { dock.hidden = true; show(null); },
    offer() { if (!offered && !dock.hidden) show('offer'); }
  };
}
