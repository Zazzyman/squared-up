// Tape measure practice: which mark is this? Pure functions, everything counted in sixteenths of an inch.

export const LEVELS = [['4', 'Halves and quarters'], ['2', 'Eighths'], ['1', 'Sixteenths']];

// How long each mark is drawn: the inch is the longest, then the half, quarter, eighth and sixteenth.
export const markSize = (six) => (six % 16 === 0 ? 5 : six % 8 === 0 ? 4 : six % 4 === 0 ? 3 : six % 2 === 0 ? 2 : 1);

export const markName = (six) => {
  const whole = Math.floor(six / 16);
  let top = six % 16, bottom = 16;
  while (top && top % 2 === 0) { top /= 2; bottom /= 2; }
  return `${whole || (top ? '' : 0)}${top ? `${whole ? ' ' : ''}${top}/${bottom}` : ''}"`;
};

// step is the smallest mark in play. The four answers are near each other, because that is where tapes get misread.
export function tapeQuestion(step, random = Math.random) {
  const pick = (n) => Math.floor(random() * n), inch = 1 + pick(30);
  let six;
  do six = inch * 16 + pick(16 / step) * step; while (markSize(six) === 5);
  if (step < 4 && markSize(six) > (step === 1 ? 2 : 3)) six += step; // lean toward the marks this level is about
  const near = [-3, -2, -1, 1, 2, 3].map((k) => six + k * step).filter((v) => v > 0);
  const wrong = [];
  while (wrong.length < 3) wrong.push(near.splice(pick(near.length), 1)[0]);
  return { six, from: Math.floor(six / 16) - 1, options: [six, ...wrong].sort((a, b) => a - b) };
}
