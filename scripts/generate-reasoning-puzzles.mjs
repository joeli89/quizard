import { mkdir, writeFile } from 'node:fs/promises';

const output = new URL('../public/reasoning/', import.meta.url);
await mkdir(output, { recursive: true });

const palette = { background: '#101014', card: '#1d1d25', border: '#575765', ink: '#f8f8fb', accent: '#bb9bff' };
const wrap = (width, height, contents) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${palette.background}"/>${contents}</svg>`;
const card = (x, y, width, height) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="24" fill="${palette.card}" stroke="${palette.border}" stroke-width="3"/>`;
const label = (x, y, value) => `<text x="${x}" y="${y}" fill="${palette.ink}" font-family="Arial,sans-serif" font-size="38" font-weight="700">${value}</text>`;

function triangle(cx, cy, rotation, solid) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rotation})"><path d="M0 -60 L58 49 L-58 49 Z" fill="${solid ? palette.accent : 'none'}" stroke="${palette.accent}" stroke-width="9" stroke-linejoin="round"/></g>`;
}

const sequenceXs = [50, 285, 520, 755];
let sequence = sequenceXs.map(x => card(x, 60, 195, 200)).join('');
sequence += triangle(147, 160, 0, true) + triangle(382, 160, 90, false) + triangle(617, 160, 180, true);
sequence += `<text x="852" y="193" text-anchor="middle" fill="${palette.ink}" font-family="Arial,sans-serif" font-size="105">?</text>`;
const sequenceOptions = [
  [270, false], [270, true], [0, false], [180, false],
];
sequence += sequenceXs.map((x, index) => card(x, 380, 195, 230) + label(x + 20, 430, 'ABCD'[index]) + triangle(x + 97, 510, ...sequenceOptions[index])).join('');
await writeFile(new URL('sequence.svg', output), wrap(1000, 670, sequence));

function shape(kind, cx, cy) {
  if (kind === 'circle') return `<circle cx="${cx}" cy="${cy}" r="48" fill="none" stroke="${palette.ink}" stroke-width="7"/>`;
  if (kind === 'triangle') return `<path d="M${cx} ${cy - 56} L${cx + 54} ${cy + 45} L${cx - 54} ${cy + 45} Z" fill="none" stroke="${palette.ink}" stroke-width="7" stroke-linejoin="round"/>`;
  return `<rect x="${cx - 49}" y="${cy - 49}" width="98" height="98" rx="7" fill="none" stroke="${palette.ink}" stroke-width="7"/>`;
}
function dots(count, cx, cy) {
  const positions = count === 1 ? [0] : count === 2 ? [-19, 19] : [-30, 0, 30];
  return positions.map(offset => `<circle cx="${cx + offset}" cy="${cy + 10}" r="9" fill="${palette.accent}"/>`).join('');
}
function matrixTile(x, y, kind, count, optionLabel) {
  const centreX = x + 75;
  const centreY = y + 75;
  return card(x, y, 150, 150) + (optionLabel ? label(x + 15, y + 42, optionLabel) : '') + shape(kind, centreX, centreY) + dots(count, centreX, centreY);
}
const matrixXs = [150, 375, 600];
const matrixYs = [30, 220, 410];
const kinds = ['circle', 'triangle', 'square'];
let matrix = '';
for (let row = 0; row < 3; row++) {
  for (let column = 0; column < 3; column++) {
    const x = matrixXs[column], y = matrixYs[row];
    matrix += row === 2 && column === 2
      ? card(x, y, 150, 150) + `<text x="${x + 75}" y="${y + 107}" text-anchor="middle" fill="${palette.ink}" font-family="Arial,sans-serif" font-size="90">?</text>`
      : matrixTile(x, y, kinds[column], row + 1);
  }
}
matrix += [
  ['square', 2], ['triangle', 3], ['square', 3], ['circle', 3],
].map(([kind, count], index) => matrixTile(27 + index * 222, 650, kind, count, 'ABCD'[index])).join('');
await writeFile(new URL('matrix.svg', output), wrap(900, 830, matrix));

const glyph = '<path d="M-55 -75 H55 V-45 H-25 V-10 H25 V20 H-25 V75 H-55 Z"/>';
const glyphAt = (cx, cy, transform, colour) => `<g transform="translate(${cx} ${cy}) ${transform}" fill="${colour}">${glyph}</g>`;
let mirror = card(390, 45, 220, 240) + glyphAt(500, 165, '', palette.accent);
const mirrorTransforms = ['rotate(90)', 'rotate(180)', 'rotate(90) scale(-1 1)', 'rotate(270)'];
mirror += [50, 285, 520, 755].map((x, index) => card(x, 385, 195, 230) + label(x + 20, 437, 'ABCD'[index]) + glyphAt(x + 98, 500, mirrorTransforms[index], palette.ink)).join('');
await writeFile(new URL('mirror.svg', output), wrap(1000, 680, mirror));
