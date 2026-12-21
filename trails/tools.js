// All markup helpers receive only generated lesson data, never a learner's input.
export const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
export const pick = (list) => list[rand(0, list.length - 1)];
export function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export const svg = (width, height, label, content) =>
  `<svg class="diagram" role="img" aria-label="${esc(label)}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
export const line = (x1, y1, x2, y2, stroke = '#434565', w = 2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}"/>`;
export const text = (x, y, label, size = 14) =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="#282d49" font-size="${size}">${esc(label)}</text>`;
export const circle = (x, y, r, fill = '#7957ba') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export const poly = (pts, fill = '#a4ded2') =>
  `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}" stroke="#333956" stroke-width="2"/>`;
export const table = (caption, heads, rows) =>
  `<table><caption>${esc(caption)}</caption><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
export function number(prompt, answer, unit, hint, why, visual = '') {
  return { kind: 'number', prompt, answer, unit, hint, why, visual };
}
export function choice(prompt, answer, others, hint, why, visual = '') {
  return { kind: 'choice', prompt, answer, options: shuffle([...new Set([answer, ...others])]), hint, why, visual };
}
export const clock24 = (minutes) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export function clock12(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
export const angleName = (n) =>
  n === 360
    ? 'Full revolution'
    : n > 180
      ? 'Reflex'
      : n === 180
        ? 'Straight'
        : n > 90
          ? 'Obtuse'
          : n === 90
            ? 'Right'
            : 'Acute';
export function angleDrawing(deg, marks = false) {
  const cx = 118,
    cy = 105,
    pt = (a, r) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
  let face = '';
  if (marks)
    for (let a = 0; a < 360; a += 5) {
      face += line(...pt(a, a % 30 ? 69 : 64), ...pt(a, 74), '#8885a2', 1);
      if (a % 30 === 0) face += text(...pt(a, 88), a, 11);
    }
  const end = pt(deg, 32);
  const arc =
    deg === 360
      ? `<circle cx="${cx}" cy="${cy}" r="32" fill="#fbe8b6" stroke="#99612a"/>`
      : `<path d="M${cx} ${cy}h32 A32 32 0 ${deg > 180 ? 1 : 0} 0 ${end.join(' ')}Z" fill="#fbe8b6" stroke="#99612a"/>`;
  face += arc + line(cx, cy, ...pt(0, 75)) + line(cx, cy, ...pt(deg, 75), '#176d67', 3) + circle(cx, cy, 3);
  return svg(
    236,
    205,
    `Turn anticlockwise from the right-hand ray. ${marks ? 'Ticks mark five degrees.' : 'The shaded sector marks the turn.'} The moving ray points ${deg === 360 ? 'right after a full turn' : `towards ${Math.round((450 - deg) / 30) % 12 || 12} o’clock`}.`,
    face
  );
}
