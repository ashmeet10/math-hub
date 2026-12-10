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
  const NEXT_DELAY_BAD = 4500;
  const CONFETTI_COUNT = 36;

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

  // Renders with only the brackets that are actually required.
  // Marks nodes that are bracketed (used to order solution steps).
  function render(t, parentOp, isRight) {
    if (isLeaf(t)) return t.sq ? t.v + '²' : String(t.v);
    const s = render(t.l, t.op, false) + ' ' + t.op + ' ' + render(t.r, t.op, true);
    const p = PREC[t.op];
    const pp = parentOp ? PREC[parentOp] : 0;
    t.br = p < pp || (p === pp && isRight && (parentOp === '−' || parentOp === '÷'));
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

  function squaresFirst(t) {
    if (isLeaf(t)) {
      if (t.sq) { t.v *= t.v; t.sq = false; return true; }
      return false;
    }
    const a = squaresFirst(t.l);
    const b = squaresFirst(t.r);
    return a || b;
  }

  // Collect nodes whose operands are both plain numbers (ready to compute).
  function ready(t, out) {
    if (isLeaf(t)) return out;
    ready(t.l, out);
    if (isLeaf(t.l) && isLeaf(t.r) && !t.l.sq && !t.r.sq) out.push(t);
    ready(t.r, out);
    return out;
  }

  // Brackets first, then ÷/×, then +/−; left to right within a level.
  function stepOnce(t) {
    if (squaresFirst(t)) return t;
    const cands = ready(t, []);
    let best = cands[0];
    const score = (n) => (n.br ? 10 : 0) + PREC[n.op];
    for (const c of cands) if (score(c) > score(best)) best = c;
    const v = evaluate(best);
    delete best.op; delete best.l; delete best.r; delete best.br;
    best.v = v;
    return t;
  }

  function solutionSteps(tree) {
    const t = clone(tree);
    const steps = [];
    render(t, null, false);
    while (!isLeaf(t) || t.sq) {
      stepOnce(t);
      steps.push('= ' + render(t, null, false));
    }
    return steps;
  }

  // ---------- UI ----------
  const $ = (id) => document.getElementById(id);
  const card = $('card'), qEl = $('question'), form = $('form'), input = $('answer');
  const submitBtn = $('submit'), feedback = $('feedback'), stepsEl = $('steps'), nextBtn = $('next');
  const scoreEls = { correct: $('correct'), wrong: $('wrong'), streak: $('streak') };
  const confettiEl = $('confetti');
  const score = { correct: 0, wrong: 0, streak: 0 };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = null;
  let timer = 0;
  let locked = false;

  // Fixed pool of confetti pieces, reused on every celebration.
  const COLORS = ['#22c55e', '#6366f1', '#f59e0b', '#ec4899', '#06b6d4', '#facc15'];
  const pieces = [];
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const el = document.createElement('i');
    el.style.background = COLORS[i % COLORS.length];
    confettiEl.appendChild(el);
    pieces.push(el);
  }

  function celebrate() {
    if (reduceMotion.matches) return;
    for (const el of pieces) {
      el.style.left = rand(0, 100) + 'vw';
      el.style.setProperty('--x', rand(-120, 120) + 'px');
      el.style.setProperty('--r', rand(180, 900) + 'deg');
      el.style.setProperty('--d', (1 + Math.random()).toFixed(2) + 's');
      el.style.setProperty('--delay', (Math.random() * 0.3).toFixed(2) + 's');
    }
    confettiEl.classList.remove('go');
    void confettiEl.offsetWidth; // restart animation
    confettiEl.classList.add('go');
  }

  function updateScore() {
    for (const k in score) scoreEls[k].textContent = score[k];
  }

  function next() {
    clearTimeout(timer);
    timer = 0;
    current = generate();
    card.classList.remove('correct', 'wrong');
    confettiEl.classList.remove('go');
    qEl.textContent = current.text + ' = ?';
    feedback.textContent = '';
    stepsEl.textContent = '';
    nextBtn.hidden = true;
    input.value = '';
    input.disabled = false;
    submitBtn.disabled = false;
    locked = false;
    input.focus();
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
    card.classList.remove('correct', 'wrong');
    void card.offsetWidth;

    if (Number(raw) === current.ans) {
      score.correct++; score.streak++;
      card.classList.add('correct');
      feedback.textContent = pick(['Correct! 🎉', 'Brilliant! ⭐', 'Spot on! ✅', 'Nailed it! 🚀']);
      celebrate();
      timer = setTimeout(next, NEXT_DELAY_OK);
    } else {
      score.wrong++; score.streak = 0;
      card.classList.add('wrong');
      feedback.textContent = 'Not quite — the answer is ' + current.ans;
      const frag = document.createDocumentFragment();
      for (const s of solutionSteps(current.tree)) {
        const li = document.createElement('li');
        li.textContent = s;
        frag.appendChild(li);
      }
      stepsEl.appendChild(frag);
      nextBtn.hidden = false;
      nextBtn.focus();
      timer = setTimeout(next, NEXT_DELAY_BAD);
    }
    updateScore();
  });

  nextBtn.addEventListener('click', next);

  next();
})();
