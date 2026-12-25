// Drawings of the tools a lead asks for by name. Plain SVG on a 120 by 90 board. The names and what they do are in learn.js.

import { s } from './ui.js';

const Y = '#ffc21a', Y2 = '#d99a00', WOOD = '#c08a55', DARK = '#4b555f', GLUE = '#efe3c4', BLUE = '#6b9bff';
const p = (d, fill, x = {}) => s('path', { d, fill, ...x });
const line = (d, stroke, w, x = {}) => s('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...x });
const box = (x, y, width, height, fill, rx = 2, more = {}) => s('rect', { x, y, width, height, fill, rx, ...more });
const dot = (cx, cy, r, fill) => s('circle', { cx, cy, r, fill });
const turned = (a, ...kids) => s('g', { transform: `rotate(${a} 60 45)` }, ...kids);
const marks = (n, x, y, step, down = true) => Array.from({ length: n }, (_, i) => line(down ? `M${x + i * step} ${y}v${i % 4 ? 3 : 6}` : `M${x} ${y + i * step}h${i % 4 ? 3 : 6}`, '#47515b', 1));
const teeth = (n, x, y, step) => Array.from({ length: n }, (_, i) => p(`M${x + i * step} ${y}h${step * 0.7}l-${step * 0.35} 6z`, '#e6ebef'));
// A trowel seen from above and to the side. The front edge is straight or toothed.
const trowel = (front) => [p(`M12 56L88 38L108 54${front}z`, 'url(#STEEL)'), line('M12 56L88 38', '#f4f7f9', 1.2), line('M42 47V34M78 39V26', '#aeb8c1', 5), s('g', { transform: 'rotate(-13 60 30)' }, box(32, 23, 56, 11, WOOD, 5.5), box(36, 25, 46, 2.5, '#e0b382', 1.2))];

const DRAW = {
  chalk: () => [line('M6 79H114', BLUE, 3), line('M46 46L12 66', BLUE, 1.8), p('M12 62l-6 3 2 7 5-1-1-3 3-1z', '#dfe5ea'),
    p('M42 47C52 20 86 14 100 30C111 43 107 62 94 68C78 75 56 66 42 47z', Y), p('M42 47C56 66 78 75 94 68C100 65 105 59 106 52C94 64 66 62 42 47z', Y2), dot(82, 42, 13, '#e3e9ed'), dot(82, 42, 9, '#aeb8c1'), line('M82 42L95 30', '#2c343c', 4.5), dot(96, 29, 4.5, '#2c343c')],
  edge: () => turned(-22, box(-2, 36, 124, 18, 'url(#STEEL)', 2), marks(28, 6, 36.5, 4.1), dot(113, 47, 3, '#262c34'), line('M-2 53H122', '#77828c', 1.4)),
  square: () => [p('M22 10H38V62H104V78H22z', 'url(#STEEL)'), marks(15, 44, 62.5, 4), marks(12, 22.5, 14, 4.2, false), line('M38 10V62H104', '#f4f7f9', 1.2)],
  scraper: () => turned(33, box(56.5, -8, 7, 66, WOOD, 3), box(55, -10, 10, 16, Y, 4), p('M50 54H70L76 66H44z', DARK), p('M30 66H90V78L87 82H33L30 78z', 'url(#STEEL)'), line('M33 82H87', '#ffffff', 1.4), dot(50, 72, 2, '#47515b'), dot(70, 72, 2, '#47515b')),
  paddle: () => [box(24, 11, 72, 8, DARK, 4), box(24, 11, 15, 8, '#2c343c', 4), box(81, 11, 15, 8, '#2c343c', 4), box(45, 4, 30, 25, Y, 7), box(45, 20, 30, 9, Y2, 4), box(54, 29, 12, 7, '#aeb8c1', 2), box(58, 36, 4, 22, '#dfe5ea', 1),
    s('ellipse', { cx: 60, cy: 70, rx: 17, ry: 13, fill: 'none', stroke: '#dfe5ea', 'stroke-width': 3 }), s('ellipse', { cx: 60, cy: 70, rx: 7, ry: 13, fill: 'none', stroke: '#aeb8c1', 'stroke-width': 3 }), line('M43 70H77', '#aeb8c1', 2.4)],
  rake: () => [p('M2 84C20 76 34 82 52 78S92 74 118 82V90H2z', '#8d98a2'), s('g', { transform: 'rotate(18 60 60)' }, box(57, -14, 6, 68, WOOD, 3), box(56, -16, 8, 16, Y, 4)), p('M50 50H72L78 58H44z', DARK), box(14, 57, 92, 9, 'url(#STEEL)', 2), box(14, 66, 92, 5, '#77828c', 1), dot(18, 66, 10, Y), dot(102, 66, 10, Y), dot(18, 66, 3.5, '#2c343c'), dot(102, 66, 3.5, '#2c343c')],
  flat: () => [p('M20 82C36 74 56 82 78 74S104 66 112 72L108 80C92 84 50 90 24 88z', '#7b858e'), trowel('L30 74')],
  notch: () => [line('M34 86L114 67M30 80L110 61', GLUE, 2.4, { opacity: 0.85 }), trowel(Array.from({ length: 9 }, (_, i) => { const x = 108 - i * 8.6, y = 54 + i * 2.2; return `L${x} ${y}l-4 1l-2 7l-3 .8l.6-6.6`; }).join('') + 'L28 74')],
  gun: () => [box(3, 27, 7, 25, '#dfe5ea', 2), [31, 38, 45].map((y) => dot(3, y + 1.5, 2.4, GLUE)), p('M10 33L28 29V50L10 46z', '#dfe5ea'), box(28, 28, 56, 23, GLUE, 3), box(36, 28, 26, 23, Y), box(40, 34, 18, 3, '#7a5600', 1), box(40, 40, 12, 3, '#7a5600', 1), line('M26 52H86', DARK, 4), box(82, 24, 7, 31, '#aeb8c1', 2), line('M89 39H112V31', '#dfe5ea', 4), p('M80 55H92L99 82C99 86 90 87 88 83z', DARK), line('M80 58C74 66 76 72 82 79', '#dfe5ea', 4.5)],
  knife: () => turned(-24, p('M30 36L4 50L10 56L34 52z', 'url(#STEEL)'), line('M4 50L10 56', '#ffffff', 1.4), p('M30 32H98C110 32 114 38 114 45S110 58 98 58H42C36 58 30 54 28 48z', Y), p('M28 48C30 54 36 58 42 58H98C108 58 113 53 114 47C108 52 102 52 96 52H44C38 52 32 51 28 48z', Y2), box(50, 36, 22, 6, '#2c343c', 3), line('M56 37.5v3M61 37.5v3M66 37.5v3', '#8d98a2', 1.4), dot(100, 45, 3, '#2c343c')),
  cutter: () => [box(6, 72, 108, 8, DARK, 2), p('M28 72L40 58H112L104 72z', GLUE), line('M66 72L78 58', '#a58f5c', 1.4), box(8, 56, 18, 17, '#8d98a2', 2), p('M14 52L88 60V68L14 64z', 'url(#STEEL)'), line('M14 64L88 68', '#ffffff', 1.4), line('M18 56L98 20', '#dfe5ea', 6), line('M80 28L106 16', Y, 11), dot(18, 56, 6, '#2c343c'), dot(18, 56, 2.5, '#dfe5ea')],
  gouge: () => [p('M0 62L120 74V90H0z', '#2f3841'), line('M0 62L120 74', '#5c6771', 1.6), line('M4 73L58 78', '#c9d1d8', 4), s('g', { transform: 'rotate(38 62 44)' }, box(54, -8, 17, 46, Y, 8), box(54, 24, 17, 5, Y2, 1), p('M58 38H67V52H58z', '#aeb8c1'), line('M57 52V64C57 70 68 70 68 64V52', '#eef2f5', 4))],
  kicker: () => [box(6, 72, 40, 4, '#6d5a45', 1), teeth(6, 9, 64, 5.4), box(6, 48, 38, 16, 'url(#STEEL)', 3), dot(16, 56, 3, '#47515b'), line('M40 53L86 46', '#dfe5ea', 9), line('M56 50.6L86 46', '#aeb8c1', 5), p('M82 24C94 18 112 22 114 34V62C112 74 94 76 84 70C78 60 78 36 82 24z', Y), p('M98 21C108 22 113 28 114 34V62C113 68 107 73 100 74C108 60 108 36 98 21z', Y2)],
  stretcher: () => [box(112, 16, 8, 66, '#6b757e', 0), box(0, 78, 120, 4, '#6d5a45', 0), teeth(5, 7, 70, 5.4), box(4, 54, 32, 16, 'url(#STEEL)', 3), line('M26 55L44 22', '#dfe5ea', 5), line('M37 35L46 18', Y, 9), box(34, 58, 68, 7, '#dfe5ea', 1), box(54, 56, 9, 11, '#8d98a2', 2), box(78, 56, 9, 11, '#8d98a2', 2), box(101, 44, 11, 32, Y, 3)],
  iron: () => [box(4, 76, 112, 5, GLUE, 1), line('M10 78.5H110', '#c98a2c', 1.6), box(18, 69, 78, 5, '#ff6a3d', 2, { opacity: 0.9 }), p('M12 68C14 60 24 58 34 58H98V69H12z', 'url(#STEEL)'), p('M34 58C36 48 44 46 52 46H92L96 58z', DARK), line('M46 46V32H86V46', '#aeb8c1', 5), box(40, 22, 54, 12, Y, 6), dot(84, 52, 2.6, '#ff6a3d'), line('M97 62C110 62 114 54 112 40S116 18 118 8', '#8d98a2', 3)],
  stair: () => [box(42, 6, 36, 17, Y, 6), box(42, 16, 36, 7, Y2, 3), box(53, 23, 14, 18, '#8d98a2', 1), p('M34 41H86L94 80C94 84 90 85 88 85H32C30 85 26 84 26 80z', 'url(#STEEL)'), line('M31 80H89', '#ffffff', 1.6), line('M40 48H80', '#77828c', 1.4)],
  roller: () => [line('M60 50V8', '#dfe5ea', 5), box(40, 3, 40, 8, Y, 4), p('M8 60V50C8 47 10 46 12 46H108C110 46 112 47 112 50V60H106V52H14V60z', DARK), [12, 45, 78].map((x) => [box(x, 56, 30, 25, 'url(#STEEL)', 3), box(x, 61, 30, 3, '#ffffff', 1, { opacity: 0.55 })]), box(4, 81, 112, 3, '#6d5a45', 1)],
  hand: () => [box(8, 16, 46, 22, 'url(#STEEL)', 4), box(8, 21, 46, 3, '#ffffff', 1, { opacity: 0.55 }), line('M54 27H66V44H42V52', '#aeb8c1', 4), s('g', { transform: 'rotate(-40 42 54)' }, p('M36 50H48L51 84C51 92 33 92 33 84z', Y), p('M44 50H48L51 84C51 88 47 90 43 90C46 80 46 62 44 50z', Y2)), line('M80 80H114M80 72H114', '#5c6771', 2)],
};

export function toolPicture(id, props = {}) {
  const steel = `steel-${id}`, svg = s('svg', { class: 'gearpic', viewBox: '0 0 120 90', 'aria-hidden': 'true', ...props },
    s('defs', {}, s('linearGradient', { id: steel, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#f0f4f6' }), s('stop', { offset: 0.55, 'stop-color': '#bcc6ce' }), s('stop', { offset: 1, 'stop-color': '#8f9aa4' }))), DRAW[id]());
  svg.querySelectorAll('[fill="url(#STEEL)"]').forEach((x) => x.setAttribute('fill', `url(#${steel})`));
  return svg;
}
export const drawn = () => Object.keys(DRAW);
