import { compare, createPractice, format, parseAnswer } from './fraction-math.js';
import { setupClue } from './navi.js';

const byId = id => document.getElementById(id);
const skills = byId('skills'), form = byId('fraction-form'), input = byId('value');
const review = byId('fraction-review'), choices = byId('choices');
const generate = createPractice();
let current, reviewedGuess;
const resetClue = setupClue(() => {
  const { a, b, d, comparison, op } = current;
  const move = comparison ? `Which strip has ${op === 'bigger' ? 'more' : 'fewer'} filled boxes?` :
    op === 'add' ? 'Join the filled pieces from both strips.' : 'Start with the first strip. Cross out the second amount.';
  return `Picture ${format(a)} and ${format(b)}. Cut each whole into ${d} equal boxes. ${move}`;
});

function typeset(value) {
  const group = document.createElement('span'), stack = document.createElement('span');
  group.className = 'number';
  stack.className = 'stack';
  const whole = Math.floor(value.n / value.d);
  if (whole) group.append(String(whole));
  const top = document.createElement('span'), bottom = document.createElement('span');
  top.textContent = value.n % value.d;
  bottom.textContent = value.d;
  stack.append(top, bottom);
  group.append(stack);
  return group;
}

function next(focus = false) {
  reviewedGuess = null;
  const skill = skills.querySelector('input:checked');
  current = generate(skill.value);
  const label = skill.labels[0];
  byId('game-name').textContent = `${label.querySelector('strong').textContent} · ${label.querySelector('small').textContent}`;
  resetClue();
  byId('clue-box').hidden = false;
  const { a, b, op, comparison } = current;
  byId('models').replaceChildren();
  review.hidden = true;
  form.hidden = comparison;
  choices.hidden = !comparison;
  byId('error').textContent = '';
  input.value = '';
  const question = byId('question'), display = document.createElement('span');
  const prompt = comparison ?
    `Which is ${op}: ${format(a)} or ${format(b)}?` :
    `${format(a)} ${op === 'add' ? '+' : '−'} ${format(b)} = ?`;
  question.setAttribute('aria-label', prompt);
  display.setAttribute('aria-hidden', 'true');
  if (comparison) display.append(`Which is ${op}: `);
  display.append(typeset(a), comparison ? ' or ' : op === 'add' ? ' + ' : ' − ', typeset(b), comparison ? '?' : ' = ?');
  question.replaceChildren(display);
  byId('left-choice').textContent = format(a);
  byId('right-choice').textContent = format(b);
  if (focus) byId('question').focus();
}

// Each outlined bar is the same width, including a partially filled last whole.
// Callers limit each drawing to six wholes and twelve pieces per whole.
function row(label, d, first, second = 0, removed = false) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = label;
  const bars = document.createElement('div');
  bars.className = 'bars';
  bars.setAttribute('aria-hidden', 'true');
  for (let w = 0; w < Math.max(1, Math.ceil((first + second) / d)); w++) {
    const whole = document.createElement('span');
    whole.className = 'whole';
    whole.style.setProperty('--parts', d);
    for (let p = 0; p < d; p++) {
      const slot = w * d + p, piece = document.createElement('i');
      if (slot < first) piece.className = 'filled';
      else if (slot < first + second) piece.className = removed ? 'removed' : 'extra';
      whole.append(piece);
    }
    bars.append(whole);
  }
  figure.append(caption, bars);
  return figure;
}

function pieceLabel(value, pieces, d) {
  const common = `${pieces}/${d}`, name = format(value);
  return common === name ? name : `${name} = ${common}`;
}

function draw(original) {
  const { a, b, op, comparison, d, left, right, answer } = current;
  const pictures = byId('models');
  function operand(value, count) {
    const tag = comparison && !compare(value, reviewedGuess) ? 'Your pick: ' : '';
    return original ? row(tag + format(value), value.d, value.n) :
      row(tag + pieceLabel(value, count, d), d, count);
  }
  pictures.replaceChildren(operand(a, left), operand(b, right));
  if (!comparison) {
    const add = op === 'add';
    const result = add ? left + right : left - right;
    pictures.append(add ? row(`Join ${left} pieces and ${right} dotted pieces`, d, left, right) :
      row(`Cross out ${right} of the ${left} pieces`, d, result, right, true));
    if (compare(reviewedGuess, answer) && reviewedGuess.d <= 12 && reviewedGuess.n <= 6 * reviewedGuess.d) {
      pictures.append(row(`Your answer: ${format(reviewedGuess)}`, reviewedGuess.d, reviewedGuess.n));
    }
  }
}

function check(guess, submitted) {
  if (!review.hidden) return;
  const { a, b, op, comparison, d, left, right, answer } = current;
  const difference = compare(guess, answer);
  reviewedGuess = guess;
  form.hidden = choices.hidden = true;
  byId('clue-box').hidden = true;
  byId('outcome').textContent = difference ? 'Let’s look at the pieces.' : 'You’ve got it!';
  const intro = difference ? (comparison ? `You chose ${submitted}. ` :
    `Your answer, ${submitted}, is ${difference > 0 ? 'too large' : 'too small'}. `) : '';
  byId('explanation').textContent = intro + `Let’s cut both numbers into pieces of size 1/${d}.`;
  byId('cuts').hidden = a.d === d && b.d === d;
  byId('cuts').setAttribute('aria-pressed', 'false');
  draw(false);
  if (comparison) {
    const [more, fewer] = [Math.max(left, right), Math.min(left, right)];
    byId('conclusion').textContent = `Count the filled boxes: ${more} is more than ${fewer}. ` +
      `That makes ${format(answer)} the ${op} fraction.`;
  } else {
    const result = op === 'add' ? left + right : left - right;
    byId('conclusion').textContent = `${left} ${op === 'add' ? '+' : '−'} ${right} = ${result} ` +
      `${result === 1 ? 'piece' : 'pieces'}. ${result}/${d}` +
      (format(answer) === `${result}/${d}` ? ' is the answer.' : ` = ${format(answer)}.`);
  }
  review.hidden = false;
  byId('outcome').focus();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const guess = parseAnswer(input.value);
  if (!guess) {
    byId('error').textContent = 'Use a whole number, a fraction like 3/4, or a mixed number like 1 1/2. The bottom number cannot be zero.';
    input.focus();
    return;
  }
  check(guess, input.value.trim());
});
byId('left-choice').addEventListener('click', () => check(current.a, format(current.a)));
byId('right-choice').addEventListener('click', () => check(current.b, format(current.b)));
byId('cuts').addEventListener('click', event => {
  const original = event.currentTarget.getAttribute('aria-pressed') === 'false';
  event.currentTarget.setAttribute('aria-pressed', String(original));
  draw(original);
});
skills.addEventListener('change', () => next());
byId('another').addEventListener('click', () => next(true));
next();
