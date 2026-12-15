#!/usr/bin/env node
// Creepy blinking eyes for your terminal, built out of their own source code.
//
//   node creepy-eyes.js          black and white
//   node creepy-eyes.js --red    red eyes
//
// Space: every eye stares at you.   Q / Esc / Ctrl+C: quit.
// --all: quitting one window closes every other window started with --all.
'use strict';
const fs = require('fs');
const STOP_FILE = require('path').join(require('os').tmpdir(), 'creepy-eyes.stop');

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// The whites of the eyes are filled with the text of this very file.
const SOURCE = fs.readFileSync(__filename, 'utf8')
  .replace(/^#!.*/, '').replace(/\/\/.*$/gm, '').replace(/[^\x21-\x7e]+/g, '');
// Characters from the faintest to the densest.
const RAMP = [" ", ".'`,", ":;-~", "=+<>/!", "{}()[]?*", "01xn$&", "#%&8", "@#W"];
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

// Which part of the eye a point belongs to.
const LID = 0, WHITE = 1, IRIS = 2, GLINT = 3;

// Brightness of the white, the iris and the eyelid rim, 0..1 (above 1 is clipped).
const THEMES = {
  mono: {
    kinds: [
      { sclera: 1.15, iris: 0.4, slit: false, veins: 0.9, rim: 0.3 },  // bloodshot human
      { sclera: 1.05, iris: 0.26, slit: false, veins: 0.5, rim: 0.3 }, // dark human
      { sclera: 0.36, iris: 1.15, slit: true, veins: 0, rim: 0.3 },    // reptile
      { sclera: 0.24, iris: 1.15, slit: true, veins: 0, rim: 0.5 },    // demon
      { sclera: 0.07, iris: 1.2, slit: false, veins: 0, rim: 0.6 },    // black with a white iris
      { sclera: 0.5, iris: 1.2, slit: false, veins: 0.9, rim: 0.4 },   // grey with a glowing iris
    ],
    paint: (v) => [v, v, v],
  },
  red: {
    kinds: [
      { sclera: 0.5, iris: 1.2, slit: false, veins: 0.9, rim: 0.4 },
      { sclera: 0.4, iris: 1.2, slit: true, veins: 0, rim: 0.4 },
      { sclera: 0.24, iris: 1.2, slit: true, veins: 0, rim: 0.5 },
      { sclera: 0.07, iris: 1.2, slit: false, veins: 0, rim: 0.6 },
    ],
    paint: (v, part) => (part === GLINT ? [255, 225, 215]
      : part === IRIS ? [v, v * 0.17, v * 0.12]
        : [v * 0.95, v * 0.1, v * 0.1]),
  },
};

// Units: x in columns, y in half rows (a character is twice as tall as it is wide).
class Eye {
  constructor(rx, t, kinds) {
    this.x = 0; this.y = 0; this.rx = rx; this.ry = rx * rnd(0.46, 0.76);
    this.kind = pick(kinds);
    this.seed = rnd(0, 100);
    // Any tilt goes, from almost level to standing upright.
    this.tilt(Math.random() < 0.55 ? rnd(-0.6, 0.6) : rnd(-1.57, 1.57));
    this.lag = rnd(0, 0.9); // how long it takes to notice you
    this.born = t;
    this.dies = t + rnd(9, 28);
    this.open = 0; this.wide = rnd(0.5, 1.05);
    this.gx = 0; this.gy = 0; this.tx = 0; this.ty = 0; this.jx = 0;
    this.pupil = 0.45;
    this.nextLook = t + rnd(0.3, 1.5);
    this.nextBlink = t + rnd(1, 5);
    this.blinkAt = -9; this.blinkLen = 0.25;
  }
  tilt(a) {
    this.cos = Math.cos(a); this.sin = Math.sin(a);
    this.halfW = Math.hypot(this.rx * this.cos, this.ry * 1.2 * this.sin) * 1.08;
    this.halfH = Math.hypot(this.rx * this.sin, this.ry * 1.2 * this.cos) * 1.08;
  }
  blink(t, len) { this.blinkAt = t; this.blinkLen = len; }
  update(t, dt, staring) {
    if (staring) { this.tx = 0; this.ty = 0; }
    else if (t > this.nextLook) {
      this.tx = rnd(-1, 1); this.ty = rnd(-0.8, 0.8);
      this.nextLook = t + (Math.random() < 0.25 ? rnd(0.1, 0.3) : rnd(0.8, 3.2));
    }
    const k = 1 - Math.exp(-dt * (staring ? 22 : 13));
    this.gx += (this.tx - this.gx) * k;
    this.gy += (this.ty - this.gy) * k;

    if (!staring && t > this.nextBlink) {
      this.blink(t, pick([0.22, 0.26, 0.32, 0.95]));
      this.nextBlink = t + (Math.random() < 0.25 ? 0.4 : rnd(1.5, 6));
    }
    const grow = clamp((t - this.born) / 1.1, 0, 1);
    const fade = clamp((this.dies - t) / 0.7, 0, 1);
    this.vis = Math.min(grow * 1.5, fade * 1.5, 1);
    const p = (t - this.blinkAt) / this.blinkLen;
    const lid = p >= 0 && p < 1 ? (p < 0.4 ? 1 - p / 0.4 : (p - 0.4) / 0.6) : 1;
    this.open = (staring ? 1.15 : this.wide) * grow * grow * fade * lid;
    const want = staring ? (this.kind.slit ? 0.36 : 0.28) : 0.44 + 0.07 * Math.sin(t * 0.9 + this.seed);
    this.pupil += (want - this.pupil) * (1 - Math.exp(-dt * 8));
    this.jx = staring ? rnd(-0.04, 0.04) : 0;
  }
  // Returns the brightness at a point and leaves the part it hit in this.part.
  shade(px, py) {
    const { rx, ry, kind } = this;
    this.part = LID;
    const ox = px - this.x, oy = py - this.y;
    const c = this.cos, s = this.sin;
    const lx = ox * c + oy * s, ly = -ox * s + oy * c;
    const u = lx / rx, v = ly / ry, uu = u * u;
    if (uu > 1.4) return 0;
    const arch = uu < 1 ? Math.pow(1 - uu, 0.75) : 0;
    const top = -arch * this.open, bot = arch * this.open * 0.82;
    if (uu >= 1 || v < top || v > bot) {
      const d = uu >= 1 ? Math.hypot((Math.sqrt(uu) - 1) * rx, ly) / ry : v < top ? top - v : v - bot;
      const g = clamp(1 - d / Math.max(0.2, 1.6 / ry), 0, 1);
      return kind.rim * g * this.vis;
    }
    const ir = ry * 0.76;
    const ex = lx - (this.gx + this.jx) * rx * 0.4, ey = ly - this.gy * ry * 0.3;
    const d = Math.hypot(ex, ey) / ir, ang = Math.atan2(ey, ex);
    let b;
    if (d < 1) {
      this.part = IRIS;
      const streak = 0.82 + 0.18 * Math.sin(ang * 13 + this.seed);
      b = kind.iris * streak * (d > 0.82 ? 1 - (d - 0.82) * 4.5 : 1);
      const inPupil = kind.slit
        ? Math.abs(ex) < Math.max(0.75, ir * this.pupil * 0.6) * Math.sqrt(Math.max(0, 1 - (ey / ir / 0.92) ** 2))
        : d < Math.max(this.pupil, 0.9 / ir);
      if (inPupil) b = 0;
      // The glint stays at the top left however the eye is tilted.
      if (Math.hypot((ex * c - ey * s) / ir + 0.36, (ex * s + ey * c) / ir + 0.38) < 0.2) { b = 1.3; this.part = GLINT; }
    } else {
      this.part = WHITE;
      b = kind.sclera * (1 - 0.45 * uu * uu - 0.2 * clamp(1 - (v - top) / 0.5, 0, 1));
      if (kind.veins) {
        const wob = Math.sin(d * 5 + this.seed) * 0.35;
        const vein = Math.sin((ang + wob) * 9 + this.seed) * Math.sin((ang - wob) * 5 + this.seed * 3);
        b *= 1 - 0.65 * kind.veins * clamp((vein - 0.35) * 2, 0, 1) * clamp((d - 1.15) * 1.1, 0, 1) * clamp((ry - 6) / 4, 0, 1);
      }
    }
    return b * this.vis;
  }
}

class Scene {
  constructor(cols, rows, theme = 'mono') {
    this.theme = THEMES[theme];
    this.list = []; this.t = 0; this.stareAt = 6; this.stareEnd = -1;
    this.resize(cols, rows);
  }
  resize(cols, rows) {
    this.cols = cols; this.rows = rows; this.w = cols; this.h = rows * 2;
    this.big = clamp(Math.min(this.w / 6, this.h / 3), 9, 30); // the largest eye
    this.chars = new Array(cols * rows);
    this.level = new Uint8Array(cols * rows);  // brightness of each cell, 0 is empty
    this.colors = new Uint32Array(cols * rows); // 0xRRGGBB
    this.list = this.list.filter((e) => e.x + e.halfW < this.w && e.y + e.halfH < this.h);
  }
  spawn() {
    for (let i = 0; i < 24; i++) {
      const rx = 8 + (this.big - 8) * Math.pow(Math.random(), 1.5 + i * 0.12);
      const e = new Eye(rx, this.t, this.theme.kinds);
      if (e.halfW * 2 > this.w || e.halfH * 2 > this.h) continue;
      e.x = rnd(e.halfW, this.w - e.halfW); e.y = rnd(e.halfH, this.h - e.halfH);
      const free = this.list.every((o) =>
        Math.hypot((o.x - e.x) / (o.halfW + e.halfW + 1), (o.y - e.y) / (o.halfH + e.halfH + 1)) > 1);
      if (free) { this.list.push(e); return; }
    }
  }
  stare() {
    this.stareEnd = this.t + rnd(2.4, 3.6);
    this.stareAt = this.stareEnd + rnd(7, 14);
    for (const e of this.list) { e.blink(this.t + e.lag, 0.36); e.dies = Math.max(e.dies, this.stareEnd + rnd(0.3, 6)); }
  }
  step(dt) {
    this.t += dt;
    if (this.t > this.stareAt) this.stare();
    const staring = this.t < this.stareEnd;
    this.list = this.list.filter((e) => e.dies > this.t);
    if (!staring && Math.random() < dt * 8) this.spawn();
    for (const e of this.list) e.update(this.t, dt, staring && (e.blinkLen !== 0.36 || this.t >= e.blinkAt));
  }
  draw() {
    const { cols, rows, chars, level, colors, theme } = this;
    chars.fill(' '); level.fill(0); colors.fill(0);
    const hits = [0, 0, 0, 0];
    for (const e of this.list) {
      const r = e.halfW * 1.25 + 2, ry = e.halfH * 1.25 + 2;
      const x0 = Math.max(0, Math.floor(e.x - r)), x1 = Math.min(cols - 1, Math.ceil(e.x + r));
      const y0 = Math.max(0, Math.floor((e.y - ry) / 2)), y1 = Math.min(rows - 1, Math.ceil((e.y + ry) / 2));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let sum = 0;
        hits.fill(0);
        for (let s = 0; s < 8; s++) {
          sum += e.shade(x + (s & 1 ? 0.75 : 0.25), y * 2 + 0.25 + (s >> 1) * 0.5);
          hits[e.part]++;
        }
        const b = clamp(sum / 8, 0, 1), i = y * cols + x;
        if (b < 0.045) continue;
        const v = Math.min(255, Math.round((45 + 210 * Math.pow(b, 0.8)) / 8) * 8);
        if (v <= level[i]) continue;
        level[i] = v;
        const part = hits.indexOf(Math.max(...hits));
        const [R, G, B] = theme.paint(v, part);
        colors[i] = (R << 16) | (G << 8) | B;
        if (hits[WHITE] >= 5 && b > 0.16) chars[i] = SOURCE[(y * 211 + x) % SOURCE.length];
        else {
          const set = RAMP[clamp(1 + Math.floor(b * (RAMP.length - 1)), 1, RAMP.length - 1)];
          chars[i] = set[Math.floor(hash(x, y) * set.length)];
        }
      }
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: creepy-eyes [--red] [--all]\n\n  --red   red eyes\n  --all   quitting one window closes all windows started with --all\n\nSpace: all eyes stare at you. Q, Esc or Ctrl+C: quit.');
    return;
  }
  const out = process.stdout;
  if (!out.isTTY) { console.error('Run me in a real terminal: node creepy-eyes.js'); process.exit(1); }
  const all = args.includes('--all');
  const started = Date.now();
  const scene = new Scene(out.columns, out.rows, args.includes('--red') ? 'red' : 'mono');
  let prev = [];
  let busy = false;

  // 1000/1006 send mouse clicks to the program, so a click does not select text.
  out.write('\x1b[?1049h\x1b[?1000h\x1b[?1006h\x1b[?25l\x1b[0;48;2;0;0;0m\x1b[2J');
  process.on('exit', () => out.write('\x1b[0m\x1b[?1006l\x1b[?1000l\x1b[?25h\x1b[?1049l'));
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(0));
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', (data) => {
      const k = data.toString();
      if (k === ' ') scene.stare();
      else if (['q', 'Q', 'й', 'Й', '\x1b', '\x03'].includes(k)) { // й is Q on a Russian layout
        if (all) try { fs.writeFileSync(STOP_FILE, ''); } catch {}
        process.exit(0);
      }
    });
  }
  out.on('resize', () => {
    scene.resize(out.columns, out.rows);
    prev = [];
    out.write('\x1b[2J');
  });

  if (all) setInterval(() => {
    fs.stat(STOP_FILE, (err, st) => { if (!err && st.mtimeMs > started) process.exit(0); });
  }, 300);

  let last = Date.now();
  setInterval(() => {
    const now = Date.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    scene.step(dt);
    if (busy) return; // the terminal is behind: skip this frame
    scene.draw();
    const { cols, rows, chars, colors } = scene;
    let s = '', fg = -1;
    for (let y = 0; y < rows; y++) {
      let at = -1;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, c = colors[i], key = chars[i] + c;
        if (prev[i] === key) continue; // only send the cells that changed
        prev[i] = key;
        if (at !== x) s += `\x1b[${y + 1};${x + 1}H`;
        if (c !== fg && chars[i] !== ' ') { s += `\x1b[38;2;${c >> 16};${(c >> 8) & 255};${c & 255}m`; fg = c; }
        s += chars[i];
        at = x + 1;
      }
    }
    if (s) busy = !out.write(s, () => { busy = false; });
  }, 40);
}

if (require.main === module) main();
else module.exports = { Scene, Eye };
