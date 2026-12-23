// A small PDF writer, so quotes work with no signal and no outside service.
// Letter pages, built-in Helvetica, and an optional JPEG logo.

const REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const CP1252 = { 0x20ac: 128, 0x2026: 133, 0x2018: 145, 0x2019: 146, 0x201c: 147, 0x201d: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x2122: 153 };
const SWAP = { '⅛': ' 1/8', '⅜': ' 3/8', '⅝': ' 5/8', '⅞': ' 7/8', '′': "'", '″': '"', '\t': ' ', '\u00a0': ' ', '\u202f': ' ' };
const WIDE = { 128: 556, 133: 1000, 145: 222, 146: 222, 147: 333, 148: 333, 149: 350, 150: 556, 151: 1000, 153: 1000, 188: 834, 189: 834, 190: 834 };

function bytes(text) {
  const out = [];
  for (const ch of String(text).normalize('NFC').replace(/[⅛⅜⅝⅞′″\t\u00a0\u202f]/g, (c) => SWAP[c])) {
    const c = ch.codePointAt(0);
    if ((c >= 32 && c < 127) || (c >= 161 && c <= 255)) out.push(c);
    else if (CP1252[c]) out.push(CP1252[c]);
    else if (c > 31) out.push(63);
  }
  return out;
}

export function textWidth(text, size, bold) {
  const table = bold ? BOLD : REG;
  return (bytes(text).reduce((t, b) => t + (b < 127 ? table[b - 32] : WIDE[b] ?? 611), 0) * size) / 1000;
}

export function wrap(text, size, bold, width) {
  const lines = [];
  for (const para of String(text).split(/\r?\n/)) {
    let line = '';
    for (let word of para.split(/ +/)) {
      while (textWidth(word, size, bold) > width && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && textWidth(word.slice(0, n), size, bold) > width) n--;
        if (line) { lines.push(line); line = ''; }
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      const next = line ? `${line} ${word}` : word;
      if (line && textWidth(next, size, bold) > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

const f = (n) => (Math.round(n * 100) / 100).toString();
const rgb = (c) => c.map((v) => f(v / 255)).join(' ');

export class Pdf {
  constructor({ title = '' } = {}) {
    this.W = 612;
    this.H = 792;
    this.title = title;
    this.pages = [];
    this.image = null;
    this.page();
  }
  page() { this.ops = []; this.pages.push(this.ops); }

  // y is measured down from the top of the page, to the text baseline
  text(str, x, y, { size = 10, bold = false, color = [16, 32, 43], align = 'left' } = {}) {
    const w = textWidth(str, size, bold);
    const left = align === 'right' ? x - w : x;
    const lit = bytes(str).map((b) => (b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : b > 126 ? `\\${b.toString(8)}` : String.fromCharCode(b))).join('');
    this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${f(left)} ${f(this.H - y)} Td (${lit}) Tj ET`);
  }
  line(x1, y1, x2, y2, { width = 0.75, color = [160, 174, 182] } = {}) {
    this.ops.push(`${rgb(color)} RG ${width} w ${f(x1)} ${f(this.H - y1)} m ${f(x2)} ${f(this.H - y2)} l S`);
  }
  rect(x, y, w, h, color) { this.ops.push(`${rgb(color)} rg ${f(x)} ${f(this.H - y - h)} ${f(w)} ${f(h)} re f`); }
  // points are [x, y] pairs. An open line unless closed or filled.
  poly(points, { fill, stroke = [16, 32, 43], width = 1, dash, closed = !!fill } = {}) {
    if (points.length < 2) return;
    const path = points.map(([x, y], i) => `${f(x)} ${f(this.H - y)} ${i ? 'l' : 'm'}`).join(' ');
    this.ops.push(`q 1 J 1 j ${width} w ${dash ? `[${dash.join(' ')}] 0 d ` : ''}${fill ? `${rgb(fill)} rg ` : ''}${stroke ? `${rgb(stroke)} RG ` : ''}${path} ${closed ? 'h ' : ''}${fill ? (stroke ? 'B' : 'f') : 'S'} Q`);
  }
  jpeg(img, x, y, w, h) {
    this.image = img;
    this.ops.push(`q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(this.H - y - h)} cm /Im1 Do Q`);
  }

  build() {
    const enc = new TextEncoder(), parts = [], offsets = [];
    let size = 0;
    const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); size += b.length; };
    const obj = (n, body) => { offsets[n] = size; push(`${n} 0 obj\n${body}\nendobj\n`); };
    const n = this.pages.length, first = this.image ? 7 : 6;
    push('%PDF-1.4\n');
    push(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${n} /Kids [${this.pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`);
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    obj(5, `<< /Title <${bytes(this.title).map((b) => b.toString(16).padStart(2, '0')).join('')}> >>`);
    if (this.image) {
      const { data, w, h } = this.image;
      offsets[6] = size;
      push(`6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`);
      push(data);
      push('\nendstream\nendobj\n');
    }
    this.pages.forEach((ops, i) => {
      const id = first + i * 2, body = ops.join('\n');
      const image = this.image ? ' /XObject << /Im1 6 0 R >>' : '';
      obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Contents ${id + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${image} >> >>`);
      obj(id + 1, `<< /Length ${enc.encode(body).length} >>\nstream\n${body}\nendstream`);
    });
    const at = size, count = offsets.length;
    push(`xref\n0 ${count}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
    push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${at}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }
}

// Runs down the page and starts a new one when it is full.
export class Flow {
  constructor(doc, { left = 48, right = 564, bottom = 742, ink = [16, 32, 43], pale = [233, 237, 239] } = {}) {
    Object.assign(this, { doc, left, right, bottom, ink, pale, y: 48 });
  }
  room(h) { if (this.y + h > this.bottom) { this.doc.page(); this.y = 56; } }
  para(text, { size = 10, bold = false, color = this.ink, gap = 14, x = this.left, width = this.right - x } = {}) {
    for (const line of wrap(text, size, bold, width)) {
      this.room(gap);
      this.doc.text(line, x, this.y + size, { size, bold, color });
      this.y += gap;
    }
  }
  band(title, need = 60) {
    this.room(need);
    this.doc.rect(this.left, this.y, this.right - this.left, 20, this.pale);
    this.doc.text(title, this.left + 8, this.y + 14, { bold: true });
    this.y += 26;
  }
  footer(text, color) {
    const { doc } = this, count = doc.pages.length;
    doc.pages.forEach((ops, i) => {
      doc.ops = ops;
      if (count > 1) doc.text(`Page ${i + 1} of ${count}`, this.right, 764, { size: 8.5, color, align: 'right' });
      if (text) doc.text(text, this.left, 764, { size: 8.5, color });
    });
  }
}
