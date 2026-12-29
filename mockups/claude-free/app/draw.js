// SVG drawing on the shared day axis. All functions take the real pixel width,
// so nothing is stretched and text stays the same size on every screen.
import {glyphAt, cropColor} from './glyphs.js';
import {ORDER, SEASONS} from './model.js';

const nf = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 0});
const f1 = (v) => v.toFixed(1);
export const dayX = (day, s, w) => (day - 0.5) * (w / s.span);
export const xDay = (x, s, w) => Math.max(1, Math.min(s.span, Math.floor(x / (w / s.span)) + 1));

function shade(s, w, h) {
  const cw = w / s.span;
  const past = (s.day - 1) * cw;
  const goal = s.goal * cw;
  return (past > 0 ? `<rect class="past" width="${f1(past)}" height="${h}"/>` : '')
    + (goal < w - 1 ? `<rect class="past" x="${f1(goal)}" width="${f1(w - goal)}" height="${h}"/><path class="goal-line" d="M${f1(goal)} 0V${h}"/>` : '');
}

function stageFraction(crop, t, total) {
  const phases = crop.phaseDays || [1, 1, 1, 1];
  const natural = phases.reduce((a, b) => a + b, 0);
  const at = t / total * natural;
  let sum = 0, done = 0;
  for (const p of phases) { sum += p; if (at >= sum) done += 1; }
  return 0.14 + 0.86 * Math.min(1, (done + 0.4) / phases.length);
}

function plantPath(x, base, h, spread) {
  let d = `M${f1(x - 0.8)} ${base}V${f1(base - h)}h1.600V${base}z`;
  const gap = h > 38 ? 11 : 8;
  const pairs = Math.max(1, Math.round(h / gap));
  for (let i = 0; i < pairs; i++) {
    const y = base - h + i * (gap - 1);
    const w = Math.min(spread, 2.500 + h * 0.24) * (0.75 + 0.25 * (i + 1) / pairs);
    d += `M${f1(x)} ${f1(y + 2)}q${f1(-w)} 1 ${f1(-w)} ${f1(-w * 0.9)}q${f1(w)} 0 ${f1(w)} ${f1(w * 0.9)}`
      + `q${f1(w)} 1 ${f1(w)} ${f1(-w * 0.9)}q${f1(-w)} 0 ${f1(-w)} ${f1(w * 0.9)}z`;
  }
  return d;
}

export function furrow(row, s, w, h) {
  const cw = w / s.span;
  const base = h - 15;
  const tall = Math.max(16, base - 25);
  const size = Math.max(16, Math.min(h > 80 ? 40 : 30, cw * 0.74));
  const density = Math.max(1, Math.round(cw / (h > 80 ? 28 : 18)));
  const spread = Math.min(13, cw / density * 0.5);
  const color = cropColor(row.name);
  let out = shade(s, w, h);
  let plants = '', ripe = '', text = '';
  row.cycles.forEach((c, i) => {
    const last = c.harvests.length ? c.harvests[c.harvests.length - 1].day : s.goal;
    const first = c.harvests.length ? c.harvests[0].day : s.goal;
    const x0 = dayX(c.day, s, w), x1 = dayX(last, s, w);
    const share = Math.min(1, c.plants / s.tiles);
    out += `<rect x="${f1(x0)}" y="${base + 2}" width="${f1(Math.max(2, x1 - x0))}" height="${f1(1.500 + share * 9)}" fill="${color}" opacity=".9"/>`;
    for (let d = c.day; d < Math.min(last, s.span + 1); d++) {
      for (let k = 0; k < density; k++) {
        const t = d - c.day + (k + 0.5) / density;
        if (t < 0.4) continue;
        const grown = d >= first ? 0.72 : stageFraction(row.crop, t, first - c.day);
        plants += plantPath(dayX(c.day, s, w) + t * cw, base + 2, grown * tall, spread);
      }
    }
    const before = i ? row.cycles[i - 1].plants : null;
    if (c.plants !== before && (x1 - x0) > 34) text += `<text class="sow" x="${f1(i ? x0 + size / 2 + 1 : x0 + 1)}" y="${base - 5}">${nf.format(c.plants)}</text>`;
    c.harvests.forEach((hv, j) => {
      const x = dayX(hv.day, s, w);
      if (x > w) return;
      ripe += glyphAt(row.name, x, base + 3 - tall * 0.3, size);
      const next = c.harvests[j + 1] || (row.cycles[i + 1] && row.cycles[i + 1].harvests[0]);
      const label = '+' + nf.format(hv.income);
      const need = label.length * 6.600 + 6;
      const prev = j ? c.harvests[j - 1] : row.cycles[i - 1] && row.cycles[i - 1].harvests[0];
      const gap = Math.min(next ? (next.day - hv.day) * cw : 999, prev ? (hv.day - prev.day) * cw : 999);
      if (hv.income > 0 && gap > need) {
        const tx = Math.min(w - need / 2 - 1, Math.max(need / 2, x));
        text += `<text class="earn" text-anchor="middle" x="${f1(tx)}" y="12">${label}</text>`;
      }
    });
  });
  return out + `<path class="plants" d="${plants}"/>` + ripe + text;
}

function stepLine(points, s, w, y) {
  let d = '';
  points.forEach((p, i) => {
    const left = (p.day - 1) * w / s.span, right = p.day * w / s.span;
    d += (i ? 'L' : 'M') + f1(left) + ' ' + f1(y(p.value)) + 'L' + f1(right) + ' ' + f1(y(p.value));
  });
  return d;
}

export function wallet(points, s, w, h, max, name) {
  const base = h - 8;
  const y = (v) => base - Math.max(0, v) / (max || 1) * (h - 20);
  const line = stepLine(points, s, w, y);
  const x0 = (points[0].day - 1) * w / s.span, x1 = points[points.length - 1].day * w / s.span;
  return shade(s, w, h)
    + `<path d="${line}L${f1(x1)} ${base}L${f1(x0)} ${base}z" fill="${cropColor(name)}" opacity=".26"/>`
    + `<path d="${line}" fill="none" stroke="${cropColor(name)}" stroke-width="2.500" stroke-linejoin="round"/>`;
}

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, v)));
  return [1, 1.500, 2, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= v);
}

const DASH = ['', '9 5', '2 5'];
export function bigWallet(series, s, w, h) {
  const all = series.flatMap((x) => x.points.map((p) => p.value));
  const max = niceMax(Math.max(100, ...all)), min = Math.min(0, ...all);
  const top = 22, base = h - 12;
  const y = (v) => base - (v - min) / (max - min) * (base - top);
  let out = shade(s, w, h);
  for (const part of [0.5, 1]) {
    const v = max * part;
    out += `<path class="grid" d="M0 ${f1(y(v))}H${w}"/><text class="axis" x="6" y="${f1(y(v) - 4)}">${nf.format(v)} g</text>`;
  }
  out += `<path class="grid zero" d="M0 ${f1(y(0))}H${w}"/>`;
  const ends = [];
  series.forEach((x, i) => {
    const line = stepLine(x.points, s, w, y);
    if (series.length === 1) {
      const x0 = (x.points[0].day - 1) * w / s.span, x1 = x.points[x.points.length - 1].day * w / s.span;
      out += `<path d="${line}L${f1(x1)} ${f1(y(0))}L${f1(x0)} ${f1(y(0))}z" fill="${cropColor(x.name)}" opacity=".2"/>`;
    }
    out += `<path d="${line}" fill="none" stroke="${cropColor(x.name)}" stroke-width="3" stroke-dasharray="${DASH[i % 3]}" stroke-linejoin="round"/>`;
    const last = x.points[x.points.length - 1];
    ends.push({name: x.name, y: y(last.value), x: last.day * w / s.span});
  });
  ends.sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 22) e.y = ends[i - 1].y + 22; });
  for (const e of ends) out += glyphAt(e.name, Math.min(w - 13, e.x - 12), Math.min(h - 2, e.y + 10), 20);
  return out;
}

export function machineLanes(data, s, w, name, visible) {
  const rows = Math.min(data.lanes, visible);
  const lh = rows > 10 ? 6 : 10;
  const h = rows * lh + 8;
  let out = shade(s, w, h);
  for (const j of data.jobs) {
    if (j.lane >= rows || j.from > s.span) continue;
    const x0 = dayX(j.from, s, w), x1 = Math.min(w, dayX(j.to, s, w));
    out += `<rect x="${f1(x0)}" y="${4 + j.lane * lh}" width="${f1(Math.max(2, x1 - x0 - 1.500))}" height="${lh - 2}" rx="1.500" fill="${cropColor(name)}" opacity="${j.to > s.goal ? 0.4 : 0.9}"/>`;
  }
  return {svg: out, h};
}

export function shareCurve(points, share, w, h, name) {
  const vals = points.flatMap((p) => [p.inPeriod, p.allSold]);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max - min < 1) { max += 1; min -= 1; }
  const x = (v) => 10 + v / 100 * (w - 20);
  const y = (v) => h - 8 - (v - min) / (max - min) * (h - 34);
  const line = (k) => points.map((p, i) => (i ? 'L' : 'M') + f1(x(p.share)) + ' ' + f1(y(p[k]))).join('');
  const best = points.reduce((a, b) => (b.inPeriod > a.inPeriod ? b : a));
  const here = points.reduce((a, b) => (Math.abs(b.share - share) < Math.abs(a.share - share) ? b : a));
  const label = `bäst ${best.share} %`;
  const lx = Math.min(w - label.length * 6.500 - 4, Math.max(4, x(best.share) - 24));
  return `<path class="sold" d="${line('allSold')}"/><path d="${line('inPeriod')}" fill="none" stroke="${cropColor(name)}" stroke-width="3" stroke-linejoin="round"/>`
    + `<path class="here" d="M${f1(x(share))} 0V${h}"/><circle cx="${f1(x(here.share))}" cy="${f1(y(here.inPeriod))}" r="5" fill="#FFC93C"/>`
    + `<text class="axis strong" x="${f1(lx)}" y="${f1(Math.max(12, y(best.inPeriod) - 9))}">${label}</text>`;
}

export function rulerTicks(s, w) {
  const cw = w / s.span;
  const start = ORDER.indexOf(s.season);
  let out = '';
  for (let d = 1; d <= s.span; d++) {
    const inSeason = (d - 1) % 28 + 1;
    const major = inSeason === 1 || inSeason % 7 === 0;
    if (cw >= 21 || major) {
      out += `<span class="tick${major ? ' major' : ''}${d === s.span && cw < 21 ? ' end' : ''}" style="left:${f1(dayX(d, s, w))}px">${inSeason}</span>`;
    }
    if (inSeason === 1 && s.span > 28) {
      const code = ORDER[(start + Math.floor((d - 1) / 28)) % 4];
      out += `<span class="season-mark" data-season="${code}" style="left:${f1((d - 1) * cw)}px;width:${f1(28 * cw)}px">${SEASONS[code].name}</span>`;
    }
  }
  return out;
}
