import { setupClue } from './navi.js';

(() => {
  'use strict';

  // ---------- Config ----------
  const MIN_TERMS = 3;
  const MAX_TERMS = 5;
  const MAX_VALUE = 12;          // largest plain number used
  const MAX_INTERMEDIATE = 999;  // keep arithmetic friendly
  const MAX_ANSWER = 200;
  const SQUARE_CHANCE = 0.12;    // occasional "Orders" term, e.g. 3²
  const SEEN_LIMIT = 2000;       // bounded in-memory uniqueness window
  const NEXT_DELAY_OK = 1300;
  const PARTICLE_COUNT = 20;

  const PREC = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  const OPS = ['+', '−', '×', '÷'];

  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- Expression trees ----------
  // Leaf: { v, sq? }   Node: { op, l, r }
  function build(n) {
    if (n === 1) {
      return Math.random() < SQUARE_CHANCE ? { v: rand(2, 5), sq: true } : { v: rand(1, MAX_VALUE) };
    }
    const k = rand(1, n - 1);
    return { op: pick(OPS), l: build(k), r: build(n - k) };
  }

  const isLeaf = (t) => t.op === undefined;

  // Returns integer value, or NaN when the expression isn't "nice".
  function evaluate(t) {
    if (isLeaf(t)) return t.sq ? t.v * t.v : t.v;
    const a = evaluate(t.l);
    if (Number.isNaN(a)) return NaN;
    const b = evaluate(t.r);
    if (Number.isNaN(b)) return NaN;
    let res;
    switch (t.op) {
      case '+': res = a + b; break;
      case '−': res = a - b; break;
      case '×': res = a * b; break;
      case '÷':
        if (b === 0 || b === 1 || a % b !== 0) return NaN;
        res = a / b; break;
    }
    return res < 0 || res > MAX_INTERMEDIATE ? NaN : res;
  }

  // Show right-hand groups at equal precedence so the printed question
  // and its worked steps agree on left-to-right evaluation.
  function render(t, parentOp, isRight) {
    if (isLeaf(t)) return t.sq ? t.v + '²' : String(t.v);
    const s = render(t.l, t.op, false) + ' ' + t.op + ' ' + render(t.r, t.op, true);
    const p = PREC[t.op];
    const pp = parentOp ? PREC[parentOp] : 0;
    t.br = p < pp || (p === pp && isRight);
    return t.br ? '(' + s + ')' : s;
  }

  function features(t, f) {
    if (isLeaf(t)) { if (t.sq) f.sq = true; return f; }
    f[PREC[t.op]] = true;
    if (t.br) f.br = true;
    features(t.l, f);
    features(t.r, f);
    return f;
  }

  // Bounded insertion-ordered set: oldest entries evicted first.
  const seen = new Set();
  function remember(key) {
    seen.add(key);
    if (seen.size > SEEN_LIMIT) seen.delete(seen.values().next().value);
  }

  function generate() {
    for (let i = 0; i < 500; i++) {
      const tree = build(rand(MIN_TERMS, MAX_TERMS));
      const ans = evaluate(tree);
      if (Number.isNaN(ans) || ans > MAX_ANSWER) continue;
      const text = render(tree, null, false);
      if (seen.has(text)) continue;
      const f = features(tree, {});
      // Must actually test BODMAS: mixed precedence, brackets or orders.
      if (!((f[1] && f[2]) || f.br || f.sq)) continue;
      remember(text);
      return { tree, text, ans };
    }
    // Practically unreachable; procedural fallback that is still unique.
    const a = rand(2, 9), b = rand(2, 9), c = rand(10, 99) + seen.size;
    const tree = { op: '+', l: { v: c }, r: { op: '×', l: { v: a }, r: { v: b } } };
    const text = render(tree, null, false);
    remember(text);
    return { tree, text, ans: c + a * b };
  }

  // ---------- Worked solution ----------
  function clone(t) {
    return isLeaf(t) ? { v: t.v, sq: t.sq } : { op: t.op, l: clone(t.l), r: clone(t.r) };
  }

  const action = { '+': 'Add', '−': 'Subtract', '×': 'Multiply', '÷': 'Divide' };

  function nextOperation(tree) {
    let best;
    function visit(node, depth) {
      if (node.br) depth++;
      if (!isLeaf(node)) {
        visit(node.l, depth);
        visit(node.r, depth);
        if (!isLeaf(node.l) || node.l.sq || !isLeaf(node.r) || node.r.sq) return;
      } else if (!node.sq) return;
      const priority = depth * 4 + (node.sq ? 3 : PREC[node.op]);
      if (!best || priority > best.priority) best = { node, depth, priority };
    }
    visit(tree, 0);
    return best;
  }

  function solutionSteps(tree) {
    const t = clone(tree);
    const steps = [];
    render(t, null, false);
    while (!isLeaf(t) || t.sq) {
      const { node, depth } = nextOperation(t);
      const value = evaluate(node);
      const label = (depth ? 'Inside brackets · ' : '') + (node.sq ? 'Square' : action[node.op]);
      const calculation = render(node, null, false) + ' = ' + value;
      delete node.op; delete node.l; delete node.r; delete node.br; delete node.sq;
      node.v = value;
      steps.push({ label, calculation, remaining: node === t ? '' : render(t, null, false) });
    }
    return steps;
  }

  // ---------- UI ----------
  const $ = (id) => document.getElementById(id);
  const card = $('card'), qEl = $('question'), form = $('form'), input = $('answer');
  const submitBtn = $('submit'), feedback = $('feedback'), stepsEl = $('steps'), nextBtn = $('next');
  const review = $('review'), reviewTitle = $('review-title');
  const scoreEls = { correct: $('correct'), wrong: $('wrong'), streak: $('streak') };
  const confettiEl = $('confetti');
  const score = { correct: 0, wrong: 0, streak: 0 };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = null;
  let timer = 0;
  let locked = false;
  const resetClue = setupClue(() => {
    const { node, depth } = nextOperation(current.tree);
    const part = node.sq ? `${node.v}²` : `${node.l.v} ${node.op} ${node.r.v}`;
    return `${depth ? 'Peek inside the brackets. ' : ''}Try ${part} first. What does that little bit make?`;
  });

  // Fixed pool of confetti pieces, reused on every celebration.
  const COLORS = ['#fbb871', '#ff99a7', '#86ddd1', '#c4b8ff', '#fff1ab'];
  const styles = ['confetti', 'stars', 'bubbles', 'streamers', 'firework', 'ripples',
    'speedlines', 'petals', 'hearts', 'comets', 'pinwheel'];
  const bag = [];
  let lastStyle;
  const pieces = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const el = document.createElement('i');
    el.style.color = COLORS[i % COLORS.length];
    el.style.setProperty('--angle', (360 * i / PARTICLE_COUNT) + 'deg');
    confettiEl.appendChild(el);
    pieces.push(el);
  }

  function celebrate() {
    if (reduceMotion.matches) return;
    if (!bag.length) {
      bag.push(...styles);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = rand(0, i);
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      const end = bag.length - 1;
      if (bag[end] === lastStyle) [bag[0], bag[end]] = [bag[end], bag[0]];
    }
    lastStyle = bag.pop();
    for (const el of pieces) {
      el.style.setProperty('--left', rand(0, 98) + '%');
      el.style.setProperty('--top', rand(2, 94) + '%');
      el.style.setProperty('--dx', rand(-40, 40) + 'px');
      el.style.setProperty('--spin', rand(90, 430) + 'deg');
      el.style.setProperty('--delay', rand(0, 160) + 'ms');
    }
    confettiEl.dataset.style = lastStyle;
  }

  function updateScore() {
    for (const k in score) scoreEls[k].textContent = score[k];
  }

  function next(focusAnswer = true) {
    clearTimeout(timer);
    timer = 0;
    current = generate();
    resetClue();
    card.classList.remove('correct', 'wrong');
    delete confettiEl.dataset.style;
    qEl.textContent = current.text + ' = ?';
    $('round').textContent = String(1 + score.correct + score.wrong).padStart(2, '0');
    feedback.textContent = '';
    review.hidden = true;
    stepsEl.replaceChildren();
    $('attempt').textContent = '';
    $('result').textContent = '';
    form.hidden = false;
    input.value = '';
    input.disabled = false;
    submitBtn.disabled = false;
    locked = false;
    if (focusAnswer) input.focus();
  }

  function showReview(attempt) {
    feedback.textContent = '';
    $('attempt').textContent = attempt;
    $('result').textContent = current.ans;
    const frag = document.createDocumentFragment();
    for (const step of solutionSteps(current.tree)) {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = step.label;
      const calculation = document.createElement('strong');
      calculation.textContent = step.calculation;
      li.append(label, calculation);
      if (step.remaining) {
        const remaining = document.createElement('small');
        remaining.textContent = 'Now: ' + step.remaining;
        li.appendChild(remaining);
      }
      frag.appendChild(li);
    }
    stepsEl.replaceChildren(frag);
    form.hidden = true;
    review.hidden = false;
    reviewTitle.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (locked) return;
    const raw = input.value.trim();
    if (!/^-?\d+$/.test(raw)) {
      feedback.textContent = 'Please enter a whole number.';
      return;
    }
    locked = true;
    input.disabled = true;
    submitBtn.disabled = true;
    if (Number(raw) === current.ans) {
      score.correct++; score.streak++;
      card.classList.add('correct');
      feedback.textContent = pick(['Correct! Nicely done.', 'Spot on! That’s correct.', 'Correct! Great work.']);
      celebrate();
      timer = setTimeout(next, NEXT_DELAY_OK);
    } else {
      score.wrong++; score.streak = 0;
      card.classList.add('wrong');
      showReview(raw);
    }
    updateScore();
  });

  nextBtn.addEventListener('click', () => {
    if (!review.hidden) next();
  });

  next(!window.matchMedia('(pointer: coarse)').matches);
})();
