import { esc } from './tools.js';

function field(id, label, mode = 'decimal') {
  return `<label for="${id}">${esc(label)}<input id="${id}" inputmode="${mode}" maxlength="14" aria-describedby="error"></label>`;
}

export function answerInputs(q) {
  if (q.kind === 'choice' || q.kind === 'multi') {
    const multi = q.kind === 'multi';
    return `<fieldset class="answer-options"><legend>${multi ? 'Choose every answer that fits' : 'Pick one answer'}</legend>${q.options.map((o, i) => `<label><input type="${multi ? 'checkbox' : 'radio'}" name="pick" value="${i}">${esc(o)}</label>`).join('')}</fieldset>`;
  }
  let html;
  if (q.kind === 'angle') {
    html = '<label>Turn the ray · <output id="degrees" for="turn">0°</output><input id="turn" type="range" min="0" max="360" step="5" value="0"></label>';
  } else if (q.kind === 'pair') {
    html = field('x', q.labels?.[0] || 'x coordinate (across)', 'text') + field('y', q.labels?.[1] || 'y coordinate (up/down)', 'text');
  } else if (q.kind === 'fraction') {
    html = field('top', 'Top · numerator', 'numeric') + field('bottom', 'Bottom · denominator', 'numeric');
  } else {
    html = field('quantity', q.unit ? `Your answer (${q.unit})` : 'Your answer');
    if (q.signed) html += '<button type="button" id="sign" aria-controls="quantity">Change sign (+/−)</button>';
  }
  return `<div class="entry">${html}</div>`;
}

export function solution(q) {
  const value = Array.isArray(q.answer) ? q.answer.join(', ') : q.kind === 'fraction' ? q.fractionLabel : q.answer;
  return `${value}${q.unit ? ' ' + q.unit : ''}`;
}

export function readAnswer(q, container) {
  const inputs = [...container.querySelectorAll('input')];
  if (q.kind === 'choice' || q.kind === 'multi') {
    const picks = inputs.filter(el => el.checked).map(el => q.options[el.value]);
    if (!picks.length) return { error: 'Choose an answer first.', field: inputs[0] };
    const correct = q.kind === 'multi' ? picks.length === q.answer.length && picks.every(v => q.answer.includes(v)) : picks[0] === q.answer;
    return { correct, submitted: picks.join(', ') };
  }
  const values = inputs.map(el => {
    const v = el.value.trim().replace('−', '-');
    return /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v) ? v.replaceAll(',', '') : v;
  });
  const invalid = values.findIndex(v => q.kind === 'fraction' ? !/^\d+$/.test(v) : !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v));
  if (invalid >= 0) return { error: 'Enter a number in each box first.', field: inputs[invalid] };
  const nums = values.map(Number);
  if (q.kind === 'fraction' && nums[1] === 0) return { error: 'The denominator must be greater than zero.', field: inputs[1] };
  const correct = q.kind === 'pair' ? nums.every((n, i) => n === q.answer[i]) :
    q.kind === 'fraction' ? nums[0] * q.total === q.favourable * nums[1] :
    q.tolerance ? nums[0] >= 0 && nums[0] <= 360 && Math.abs(nums[0] - q.answer) <= q.tolerance : nums[0] === q.answer;
  return { correct, submitted: values.join(q.kind === 'fraction' ? '/' : ', ') };
}
