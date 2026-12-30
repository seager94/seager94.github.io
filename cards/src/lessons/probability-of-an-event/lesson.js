// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['probability', 'event', 'outcome', 'equally likely'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const uniq = a => [...new Set(a)];

// Chance: Math.random for a student, and a seeded generator when the page is opened with ?test (the checker),
// so that a spin or a draw gives the same result on every run (as dice-experiments does for its simulated rolls).
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TEST = /[?&]test\b/.test(location.search);
const RND = TEST ? mulberry(20261230) : Math.random;
const STILL = TEST || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// Colours of sectors and counters: [fill, colour of text printed on it]. These are the object's own colours.
const COL = { red: ['#D93A3A', '#fff'], blue: ['#2F6FED', '#fff'], green: ['#7BD49A', '#1C1E21'], yellow: ['#FFCB3D', '#1C1E21'], blank: ['#E6E9EE', '#1C1E21'] };

/* ---------- components ---------- */
function makeChoices(host, items, ctx, multi) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
      ctx.touch(sel().length > 0);
    };
    wrap.append(b);
    return b;
  });
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  host.append(wrap);
  return {
    wrap, sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// One typed number, 0 or more. A decimal is read as a number, so 0.25 can get its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pe-box"><input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="5">' + (unit ? '<span class="pe-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/\s*%$/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pe-wy"><div class="pe-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pe-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// Agree or disagree with each student. claims: [{ who, say, agree, hint, why }]
function makeClaims(host, claims, ctx) {
  const pick = claims.map(() => null);
  let locked = false;
  const list = h('<div class="claims"></div>');
  const rows = claims.map((c, i) => {
    const row = h('<div class="claim"><span class="av" aria-hidden="true">' + c.who[0] + '</span><p><span class="who">' + c.who + ':</span> ' + c.say + '</p><div class="yn" role="group" aria-label="' + c.who + '">' +
      '<button type="button" aria-pressed="false">Agree</button><button type="button" aria-pressed="false">Disagree</button></div></div>');
    const btns = row.querySelectorAll('.yn button');
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    const r = rows[i];
    r.btns[0].setAttribute('aria-pressed', pick[i] === true);
    r.btns[1].setAttribute('aria-pressed', pick[i] === false);
    r.row.classList.remove('bad', 'good');
    const w = $('.why', r.row); if (w) w.remove();
  }
  const explain = (i, cls, txt) => { rows[i].row.classList.add(cls); const w = $('.why', rows[i].row); if (w) w.remove(); rows[i].row.append(h('<p class="why">' + txt + '</p>')); };
  host.append(list);
  return {
    wrong: () => claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0),
    hint: i => explain(i, 'bad', claims[i].hint),
    lock() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
    solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
  };
}

/* ---------- dice and coins ---------- */
// A die face (from dice-experiments). n = 0 draws a blank die; q: true prints a blue ? on it (the face still to find).
const PIP = [[], [4], [0, 6], [0, 4, 6], [0, 1, 5, 6], [0, 1, 4, 5, 6], [0, 1, 2, 3, 5, 6]];
const PXY = [[0.27, 0.27], [0.73, 0.27], [0.27, 0.5], [0.73, 0.5], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]];
function dieSvg(n, cls, q) {
  return '<svg class="pe-die' + (cls ? ' ' + cls : '') + '" viewBox="0 0 40 40" role="img" aria-label="' + (n ? 'Die face ' + n : 'A die') + '"><rect class="pe-d" x="1" y="1" width="38" height="38" rx="7.2"/>' +
    PIP[n].map(k => '<circle class="pe-pip" cx="' + (PXY[k][0] * 40).toFixed(1) + '" cy="' + (PXY[k][1] * 40).toFixed(1) + '" r="3.4"/>').join('') +
    (q ? '<text class="pe-q" x="20" y="28">?</text>' : '') + '</svg>';
}
// The six faces in a row. on: the faces to show in yellow (the rest are faded); leave it out to show all six plainly.
const diceRow = on => '<div class="pe-dice">' + [1, 2, 3, 4, 5, 6].map(f => dieSvg(f, on ? (on.includes(f) ? 'on' : 'off') : '')).join('') + '</div>';
// One side of a coin, with its name on it.
const coinSvg = word => '<svg class="pe-coin" viewBox="0 0 76 76" role="img" aria-label="A coin showing ' + word + '"><circle cx="38" cy="38" r="36"/>' + (word ? '<text x="38" y="43">' + word + '</text>' : '') + '</svg>';

/* ---------- spinner ---------- */
// spinSvg(sectors, o): a spinner drawn from a list of sectors, clockwise from the top, with a pointer above it.
// sectors: [{ label, col, size }]. label is printed on the sector (a colour name or a number; '' for none), col is a
// key of COL, and size is the sector's share (any unit: quarters, twelfths; default 1). o.lab: false leaves the
// labels off (a small picture). o.parts: true makes each sector a button (edit mode). o.turn: degrees turned so far.
const SR = 88;
function spinSvg(sectors, o) {
  o = o || {};
  const tot = sectors.reduce((t, s) => t + (s.size || 1), 0);
  const pt = (a, r) => (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
  let at = 0, g = '';
  sectors.forEach((s, i) => {
    const sz = s.size || 1, a0 = at / tot * 2 * Math.PI, a1 = (at + sz) / tot * 2 * Math.PI, am = (a0 + a1) / 2, c = COL[s.col] || COL.blank;
    at += sz;
    const num = /^\d+$/.test(String(s.label));
    g += '<path class="pe-sec' + (o.parts ? ' pe-part" tabindex="0" role="button" data-i="' + i : '') + '" d="M0 0L' + pt(a0, SR) + 'A' + SR + ' ' + SR + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + pt(a1, SR) + 'Z" fill="' + c[0] + '"/>';
    if (o.lab !== false) {
      const r = SR * (num ? 0.58 : 0.62), x = r * Math.sin(am), y = -r * Math.cos(am) + (num ? 12 : 6);
      g += '<text class="' + (num ? 'pe-sn' : 'pe-st') + '" data-t="' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + c[1] + '">' + (s.label == null ? '' : s.label) + '</text>';
    }
  });
  return '<svg class="pe-spin" viewBox="-96 -112 192 208"' + (o.parts ? '' : ' aria-hidden="true"') + '><g class="pe-wheel" style="transform:rotate(' + (o.turn || 0) + 'deg)">' + g + '</g>' +
    '<circle class="pe-rim" r="' + SR + '"/><circle class="pe-hub" r="5"/><path class="pe-ptr" d="M-10 -112H10L0 -88Z"/></svg>';
}
const spinSay = sectors => {
  const tot = sectors.reduce((t, s) => t + (s.size || 1), 0), names = uniq(sectors.map(s => s.label));
  return 'A spinner. ' + names.map(n => n + ': ' + sectors.filter(s => s.label === n).reduce((t, s) => t + (s.size || 1), 0) + ' of ' + tot + ' equal parts').join('; ') + '.';
};
// A still spinner for a Why? panel, a bridge or a row of a list.
const spinPic = (sectors, o) => '<div class="pe-sp" role="img" aria-label="' + spinSay(sectors) + '">' + spinSvg(sectors, o) + '</div>';

// makeSpinner(host, o, ctx): a spinner the student can use.
// o.sectors: as for spinSvg.
// Spin mode (the default): a tap on the spinner turns it, and the line under it reports where it stopped and how
//   often each label has come up. Nothing is marked from the spins. o.onStop(label) runs after each spin.
// Edit mode (o.edit: ['blue', 'red']): the sectors start blank and a tap on one colours it with the first colour,
//   the next tap with the second, and so on round the list. ctx.touch runs once any part is coloured.
// Returns { cols(): the colour key of each sector, set(cols), lock(), mark('bad' | 'good'), counts: spins per label }.
function makeSpinner(host, o, ctx) {
  const secs = o.sectors.map(s => Object.assign({}, s));
  const edit = o.edit || null;
  const wrap = h('<div class="pe-sp"></div>'), res = h('<p class="pe-res" aria-live="polite"></p>');
  let locked = false, turn = 0, busy = false;
  const names = uniq(secs.map(s => String(s.label))), counts = {};
  names.forEach(n => { counts[n] = 0; });

  if (edit) {
    wrap.innerHTML = spinSvg(secs, { parts: true });
    const parts = [...wrap.querySelectorAll('.pe-part')];
    const paint = () => {
      secs.forEach((s, i) => {
        const c = COL[s.col] || COL.blank, t = wrap.querySelector('[data-t="' + i + '"]');
        parts[i].setAttribute('fill', c[0]);
        parts[i].setAttribute('aria-label', 'Part ' + (i + 1) + ' of ' + secs.length + ': ' + (s.col === 'blank' ? 'not coloured' : s.col) + '. Press to change the colour.');
        t.textContent = s.col === 'blank' ? '' : s.col; t.setAttribute('fill', c[1]);
      });
      const left = secs.filter(s => s.col === 'blank').length;
      res.textContent = left ? plural(left, 'part') + (left === 1 ? ' is' : ' are') + ' not coloured yet.' : 'Every part is coloured.';
    };
    const tap = i => {
      if (locked) return;
      secs[i].col = edit[(edit.indexOf(secs[i].col) + 1) % edit.length];
      wrap.classList.remove('bad', 'good');
      paint();
      ctx.touch(secs.some(s => s.col !== 'blank'));
    };
    parts.forEach((p, i) => {
      p.addEventListener('click', () => tap(i));
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } });
    });
    wrap.append(res);
    host.append(wrap);
    paint();
    return {
      cols: () => secs.map(s => s.col), counts,
      set(cols) { cols.forEach((c, i) => { secs[i].col = c; }); wrap.classList.remove('bad', 'good'); paint(); },
      lock() { locked = true; parts.forEach(p => { p.removeAttribute('tabindex'); p.style.cursor = 'default'; }); },
      mark: c => wrap.classList.add(c)
    };
  }

  const btn = h('<button type="button" class="pe-spb" aria-label="' + spinSay(secs) + ' Press to spin it.">' + spinSvg(secs) + '</button>');
  const wheel = $('.pe-wheel', btn);
  if (STILL) wheel.style.transition = 'none';
  const tot = secs.reduce((t, s) => t + (s.size || 1), 0);
  res.textContent = 'Tap the spinner to spin it.';
  btn.onclick = () => {
    if (busy) return;
    // where on the wheel the pointer will rest, in degrees clockwise from the wheel's own top; kept off the joins
    let a = RND() * 360, at = 0, hit = secs[0];
    for (const s of secs) {
      const a0 = at / tot * 360, a1 = (at + (s.size || 1)) / tot * 360;
      at += s.size || 1;
      if (a >= a0 && a < a1) { a = Math.min(Math.max(a, a0 + 4), a1 - 4); hit = s; break; }
    }
    const base = turn + 720;
    turn = base + (((360 - a - base) % 360) + 360) % 360;
    wheel.style.transform = 'rotate(' + turn.toFixed(1) + 'deg)';
    busy = true;
    res.textContent = 'Spinning…';
    const done = () => {
      busy = false;
      counts[hit.label]++;
      // a numbered spinner says "the number 1: 2 times", so that a label is not read as a count
      res.innerHTML = 'Stopped on <b>' + hit.label + '</b>. So far: ' + names.map(n => /^\d+$/.test(n) ? 'the number ' + n + ': ' + plural(counts[n], 'time') : n + ' ' + counts[n]).join(/^\d+$/.test(names[0]) ? '; ' : ', ') + '.';
      if (o.onStop) o.onStop(hit.label);
    };
    if (STILL) done(); else setTimeout(done, 1450);
  };
  wrap.append(btn, res);
  host.append(wrap);
  return { cols: () => secs.map(s => s.col), counts, set() {}, lock() {}, mark: c => wrap.classList.add(c) };
}

/* ---------- bag of counters ---------- */
// bagSvg(counters, o): a see-through bag. counters: [{ col, n }], col a key of COL, n an optional number printed on
// the counter. They sit in rows of o.per (default 3). o.hot: the index of a counter to ring (the one just drawn).
function bagSvg(counters, o) {
  o = o || {};
  const per = o.per || 3, rows = Math.ceil(counters.length / per), D = 44, W = per * D + 40, top = 34, H = top + rows * D + 22;
  const cs = counters.map((c, i) => {
    const x = 20 + D / 2 + (i % per) * D, y = top + 10 + D / 2 + Math.floor(i / per) * D, k = COL[c.col];
    return '<circle class="pe-ct' + (o.hot === i ? ' hot' : '') + '" cx="' + x + '" cy="' + y + '" r="17" fill="' + k[0] + '"/>' +
      (c.n != null ? '<text class="pe-cn" x="' + x + '" y="' + (y + 5.5) + '" fill="' + k[1] + '">' + c.n + '</text>' : '');
  }).join('');
  const m = W / 2;
  return '<svg class="pe-bag" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" aria-hidden="true">' +
    '<path class="pe-bb" d="M' + (m - 26) + ' 6L' + (m - 18) + ' ' + (top - 6) + 'Q8 ' + (top + 2) + ' 8 ' + (top + 34) + 'V' + (H - 26) + 'Q8 ' + (H - 2) + ' 32 ' + (H - 2) + 'H' + (W - 32) + 'Q' + (W - 8) + ' ' + (H - 2) + ' ' + (W - 8) + ' ' + (H - 26) + 'V' + (top + 34) + 'Q' + (W - 8) + ' ' + (top + 2) + ' ' + (m + 18) + ' ' + (top - 6) + 'L' + (m + 26) + ' 6Z"/>' +
    '<path class="pe-bt" d="M' + (m - 21) + ' ' + (top - 8) + 'H' + (m + 21) + '"/>' + cs + '</svg>';
}
const bagSay = counters => 'A bag of ' + counters.length + ' counters: ' + andList(uniq(counters.map(c => c.col)).map(k => counters.filter(c => c.col === k).length + ' ' + k)) + (counters[0].n != null ? ', numbered 1 to ' + counters.length : '') + '.';
const bagPic = (counters, o) => '<div class="pe-bagw" role="img" aria-label="' + bagSay(counters) + '">' + bagSvg(counters, o) + '</div>';

// makeBag(host, o, ctx): a bag of coloured counters with a button that draws one at random and puts it back.
// o.counters: as for bagSvg. o.per: counters in a row. The counter drawn is ringed, and the line under the bag says
// what it was and how often each colour has come out. Nothing is marked from the draws. Returns { counts }.
function makeBag(host, o, ctx) {
  const cs = o.counters, kinds = uniq(cs.map(c => c.col)), counts = {};
  kinds.forEach(k => { counts[k] = 0; });
  const wrap = h('<div class="pe-bagw"><div class="pe-bagp" role="img" aria-label="' + bagSay(cs) + '">' + bagSvg(cs, o) + '</div>' +
    '<button type="button" class="pe-btn">Draw a counter</button><p class="pe-res" aria-live="polite">Each counter that is drawn goes back in the bag.</p></div>');
  const pic = $('.pe-bagp', wrap), res = $('.pe-res', wrap);
  $('.pe-btn', wrap).onclick = () => {
    const i = Math.floor(RND() * cs.length), c = cs[i];
    counts[c.col]++;
    pic.innerHTML = bagSvg(cs, Object.assign({}, o, { hot: i }));
    res.innerHTML = 'You drew ' + (c.n != null ? 'counter <b>' + c.n + '</b>, which is ' + c.col : '<b>' + c.col + '</b>') + ', and put it back. So far: ' + kinds.map(k => k + ' ' + counts[k]).join(', ') + '.';
  };
  host.append(wrap);
  return { counts };
}

/* ---------- fractions ---------- */
// A stacked fraction in text.
const fr = (a, b) => '<span class="pe-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
// makeFrac(host, label, ctx) (after equivalent-fractions): a fraction typed as two boxes, top number over bottom number.
// Returns { vals(): [top, bottom] (NaN for a box that is not a whole number), mark(cls, only), set([a, b]), lock() }.
function makeFrac(host, label, ctx) {
  const row = h('<div class="answer"><span>' + label + '</span><span class="pe-fbx"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="Top number"><i></i>' +
    '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="Bottom number"></span></div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// gradeProb(bl, want, o) (after gradeFrac in equivalent-fractions): marks a probability typed as two boxes. Any
// fraction equal to want [a, b] is right. o: { own(a, b): this card's feedback for a wrong answer, hint: the fallback }.
const WHOLE = 'Type a whole number in each box, using digits only.';
function gradeProb(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (b === 0) { bl.mark('bad', [1]); return 'The bottom number counts all the outcomes. It cannot be 0.'; }
  if (a * want[1] === b * want[0]) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a > b) return 'This fraction is more than 1, and a probability cannot be more than 1. The top number counts some of the outcomes, and the bottom number counts all of them.';
  return o.hint;
}

/* ---------- probability line ---------- */
// The marks of a line from 0 to 1 cut into den equal steps: 0, then fractions, then 1.
const scaleMarks = den => Array.from({ length: den + 1 }, (_, k) => k === 0 ? '0' : k === den ? '1' : fr(k, den));
const scaleSay = (k, den) => k === 0 ? '0, impossible' : k === den ? '1, certain' : k + ' over ' + den;
const scaleAxis = den => '<div class="pe-axis" aria-hidden="true" style="--pe-n:' + (den + 1) + '">' + scaleMarks(den).map(m => '<span>' + m + '</span>').join('') + '</div>' +
  '<div class="pe-ends" aria-hidden="true"><span>0 is impossible</span><span>1 is certain</span></div>';
// makeScale(host, o, ctx): a probability line from 0 (impossible) to 1 (certain), marked in the fractions a card needs,
// on which the student places a marker for each event. o.den: the line is cut into this many equal steps (6 gives
// sixths). o.events: the events to place, as HTML. Each event has its own copy of the line, one above another over
// one set of labels, so that two events can sit at the same place; a tap on a mark puts that event's blue marker there.
// Returns { vals(): the step chosen for each event (null if not placed), set([steps]), bad(i), won(), lock() }.
function makeScale(host, o, ctx) {
  const n = o.den + 1, at = o.events.map(() => null);
  let locked = false;
  const wrap = h('<div class="pe-sc" style="--pe-n:' + n + '"></div>');
  const lanes = o.events.map((e, i) => {
    const lane = h('<div class="pe-lane"><p class="pe-ev">' + e + '</p><div class="pe-cells" role="radiogroup" aria-label="' + e.replace(/<[^>]+>/g, '') + '">' +
      Array.from({ length: n }, (_, k) => '<button type="button" class="pe-cell" role="radio" aria-checked="false" aria-label="' + scaleSay(k, o.den) + '"><span class="pe-pin"></span></button>').join('') + '</div></div>');
    const cells = [...lane.querySelectorAll('.pe-cell')];
    cells.forEach((c, k) => { c.onclick = () => { if (locked) return; at[i] = k; paint(); ctx.touch(at.every(v => v !== null)); }; });
    wrap.append(lane);
    return { lane, cells };
  });
  function paint() {
    lanes.forEach((l, i) => { l.lane.classList.remove('bad', 'good'); l.cells.forEach((c, k) => c.setAttribute('aria-checked', at[i] === k)); });
  }
  wrap.append(h('<div>' + scaleAxis(o.den) + '</div>'));
  host.append(wrap);
  return {
    vals: () => at.slice(),
    set(a) { a.forEach((v, i) => { at[i] = v; }); paint(); },
    bad: i => lanes[i].lane.classList.add('bad'),
    won() { locked = true; lanes.forEach(l => { l.lane.classList.remove('bad'); l.lane.classList.add('good'); l.cells.forEach(c => { c.disabled = true; }); }); },
    lock() { this.won(); }
  };
}
// A still probability line. rows: [{ lab (HTML), at: step }], each drawn as its own lane over one set of labels.
const scalePic = (den, rows) => '<div class="pe-sc still" style="--pe-n:' + (den + 1) + '">' + rows.map(r => '<div class="pe-lane"><p class="pe-ev">' + r.lab + '</p><div class="pe-cells">' +
  Array.from({ length: den + 1 }, (_, k) => '<span class="pe-cell' + (k === r.at ? ' on' : '') + '"><span class="pe-pin"></span></span>').join('') + '</div></div>').join('') + '<div>' + scaleAxis(den) + '</div></div>';

/* ---------- this lesson's objects ---------- */
const sec = (col, size, label) => ({ col, size: size || 1, label: label == null ? (col === 'blank' ? '' : col) : label });
const bagOf = (...groups) => groups.flatMap(g => Array.from({ length: g[1] }, () => ({ col: g[0] })));
const BAG1 = bagOf(['red', 3], ['blue', 5]);                                   // cards 1 and 15: 3 red, 5 blue
const S6 = [sec('blue'), sec('red'), sec('blue'), sec('blue')];                // card 6: four equal sectors, one red
const S8 = [sec('blue', 2), sec('yellow', 1), sec('green', 1)];                // card 8: a half and two quarters
const S8Q = [sec('blue'), sec('blue'), sec('yellow'), sec('green')];           // the same spinner, cut into its four quarters
const BAG12 = [{ col: 'green' }, { col: 'yellow' }, { col: 'green' }, { col: 'yellow' }, { col: 'green' }];   // card 12: 3 green, 2 yellow
const eighths = red => Array.from({ length: 8 }, (_, i) => sec(red.includes(i) ? 'red' : 'blank', 1, ''));
const SP13 = [eighths([2]), eighths([1, 5]), eighths([0, 2, 4, 6])];           // card 13: 1, 2 and 4 red parts of 8
const EV5 = [['Rolling an odd number', 3], ['Rolling an 8', 0], ['Rolling a number from 1 to 6', 6]];   // card 5: event, step in sixths
const fig = (pic, cap) => '<figure class="pe-fig">' + pic + '<figcaption>' + cap + '</figcaption></figure>';
const tilesPic = rows => '<div class="pe-tiles">' + rows.map(r => '<div class="pe-trow"><span>' + r[0] + ': ' + r[1] + '</span><span class="pe-sqs" aria-hidden="true">' + ('<span class="pe-sq' + (r[2] ? ' ' + r[2] : '') + '"></span>').repeat(r[1]) + '</span></div>').join('') + '</div>';
const coinsPic = () => '<div class="pe-coins">' + coinSvg('heads') + coinSvg('tails') + '</div>';
// Three ways to write a probability, at the ends and the middle of the line.
const formsPic = () => '<div class="pe-forms">' + [['impossible', '0', '0%'], ['an even chance', fr(1, 2) + ' = 0.5', '50%'], ['certain', '1', '100%']].map(f => '<div><b>' + f[1] + '</b><span>' + f[2] + '</span><small>' + f[0] + '</small></div>').join('') + '</div>';

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage), keep: true (leave the stage as part 1 left
// it), items, ans, fb, win, layout: 'one' | 'cols' | 'three' }
const choice = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx); else if (!q.keep) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.layout) ch.wrap.classList.add('pe-' + q.layout);
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number, or one part of a two-part card. q: { draw(stage), keep, label, unit, ans, fb(v), win, recap }
const typed = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx); else if (!q.keep) stage.hidden = true;
  const an = makeAnswer(ctl, q.label, ctx, q.unit);
  return Object.assign({
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); },
    solve() { an.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A probability typed as a fraction. q: { draw(stage), label, want: [a, b], own(a, b), hint, win, recap }
const fraction = q => (stage, ctl, ctx) => {
  q.draw(stage, ctx);
  const bl = makeFrac(ctl, q.label, ctx);
  return Object.assign({
    check: () => gradeProb(bl, q.want, q),
    win: () => q.win,
    won() { bl.mark('good'); bl.lock(); },
    solve() { bl.set(q.want); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const pic = html => stage => { stage.append(h('<div class="pe-stagepic">' + html + '</div>')); };
const SWAP = 'The two numbers are the wrong way round. The top number counts the outcomes you want, and the bottom number counts all the outcomes.';

const cards = [

/* 1 */ {
  prompt: 'A bag holds 3 red counters and 5 blue counters. One counter is drawn without looking. What is the probability that it is red?',
  sub: 'Weather forecasts, game designers and insurers all put a number on a chance. Here is how the number is found.',
  why: () => whyBox(bagPic(BAG1, { per: 4 }), 13, [
    'There are 3 + 5 = 8 counters, and each one has the same chance of being drawn. That is 8 equally likely outcomes.',
    '3 of the 8 outcomes are red, so the probability of red is ' + fr(3, 8) + '. The 5 blue counters are part of the total, not the whole of it.'
  ]),
  build: fraction({
    draw: pic(bagPic(BAG1, { per: 4 })),
    label: 'Probability of red =', want: [3, 8],
    own: (a, b) => a === 3 && b === 5 ? 'You have compared the red counters with the blue ones. A probability compares the red counters with every counter that could be drawn. How many counters is that?'
      : a === 5 && b === 8 ? 'That is the probability of blue. The top number should count the red counters.'
      : a === 8 && b === 3 ? SWAP
      : a * 2 === b && b !== 8 && a !== 3 ? 'There are two colours, but there are not the same number of each, so they do not share the chance evenly. Count the red counters, and count all the counters.'
      : b === 8 ? 'The bottom number is right: 8 counters could be drawn. How many of them are red?'
      : a === 3 ? 'The top number is right: 3 counters are red. The bottom number counts every counter that could be drawn, red and blue together.'
      : null,
    hint: 'Top number: how many counters are red. Bottom number: how many counters are in the bag altogether.',
    win: fr(3, 8) + '. Of the 8 counters that could be drawn, 3 are red.'
  })
},

/* 2 */ {
  prompt: 'A fair die is rolled once. What is the probability of rolling a 4?',
  sub: 'The six faces are equally likely outcomes.',
  why: () => whyBox(diceRow([4]), 15, [
    'The die has 6 faces, so there are 6 equally likely outcomes. Only 1 of them is a 4.',
    'The probability is ' + fr(1, 6) + '. The 4 is the number on the face. It is not a count of anything.'
  ]),
  build: fraction({
    draw: pic(diceRow()),
    label: 'Probability of a 4 =', want: [1, 6],
    own: (a, b) => a === 4 && b === 6 ? 'The 4 is the number on the face, not a count. How many of the six faces show a 4?'
      : a === 1 && b === 5 ? 'You have compared the one face that shows a 4 with the five faces that do not. Compare it with all the faces of the die.'
      : a === 1 && b === 4 ? 'The top number is right: one face shows a 4. The bottom number counts all the outcomes. How many faces does the die have?'
      : a === 6 && b === 1 ? SWAP
      : b === 6 ? 'The bottom number is right: there are 6 outcomes. How many of them are a 4?'
      : a === 1 ? 'The top number is right: one face shows a 4. The bottom number counts all the faces that could land on top.'
      : null,
    hint: 'Top number: how many faces show a 4. Bottom number: how many faces the die has.',
    win: fr(1, 6) + '. One of the six equally likely faces shows a 4.'
  })
},

/* 3 */ {
  prompt: 'The same die is rolled once. What is the probability of rolling a number greater than 4?',
  why: () => whyBox(diceRow([5, 6]), 15, [
    'Two faces have a number greater than 4: the 5 and the 6. The 4 itself is not greater than 4.',
    '2 of the 6 equally likely outcomes give the event, so the probability is ' + fr(2, 6) + ', which is the same as ' + fr(1, 3) + '.'
  ]),
  build: fraction({
    draw: pic(diceRow()),
    label: 'Probability =', want: [2, 6],
    own: (a, b) => a === 2 && b === 4 ? 'You have compared the faces that are greater than 4 with the faces that are not. Compare them with all the faces of the die.'
      : a * 2 === b ? 'Half of the faces would be three of them. Is 4 greater than 4? Count only the faces with a number greater than 4.'
      : a === 4 && b === 6 ? 'The 4 in the question is not a count. Check each face in turn: is its number greater than 4? Count the faces where it is.'
      : a === 1 && b === 6 ? 'More than one face has a number greater than 4. Check each face in turn.'
      : b === 6 ? 'The bottom number is right: there are 6 outcomes. How many of them are greater than 4?'
      : a === 2 && b <= 6 ? 'The top number is right: two faces have a number greater than 4. The bottom number counts all the faces of the die.'
      : null,
    hint: 'Top number: how many faces have a number greater than 4. Bottom number: how many faces the die has.',
    win: fr(2, 6) + ', which is the same as ' + fr(1, 3) + '. Two of the six faces, the 5 and the 6, are greater than 4.'
  })
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'When the outcomes are equally likely, the <b>probability</b> of an <b>event</b> is the number of favourable outcomes ÷ the total number of outcomes.',
  show(stage) { stage.append(h('<div class="pe-duo"><figure class="pe-fig wide">' + diceRow([5, 6]) + '<figcaption>Event: rolling a number greater than 4.<br>2 favourable outcomes ÷ 6 outcomes = ' + fr(2, 6) + '</figcaption></figure></div>')); }
},

/* 5 */ {
  prompt: 'A fair die is rolled once. Place each event on the probability line.',
  sub: 'Tap a mark on each line. The lines are cut into sixths.',
  why: () => whyBox(scalePic(6, EV5.map(e => ({ lab: e[0], at: e[1] }))), 20, [
    'No face shows an 8, so that event has 0 of the 6 outcomes: probability 0. Every face shows a number from 1 to 6, so that event has all 6: probability ' + fr(6, 6) + ' = 1.',
    'Three faces are odd (1, 3 and 5), so the probability of an odd number is ' + fr(3, 6) + ', halfway along the line.'
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, { den: 6, events: EV5.map(e => e[0]) }, ctx);
    const fb = [
      'Look at “Rolling an odd number”. Count the faces with an odd number. That many sixths is its probability.',
      'Look at “Rolling an 8”. A die has the faces 1 to 6. Where on the line does an event that can never happen belong?',
      'Look at “Rolling a number from 1 to 6”. How many of the six faces give this event? Where does an event that happens on every roll belong?'
    ];
    return {
      check() {
        const v = sc.vals(), wrong = EV5.map((e, i) => v[i] !== e[1] ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(sc.bad);
        // the impossible and the certain event first: they anchor the ends of the line
        return fb[wrong.includes(1) ? 1 : wrong.includes(2) ? 2 : 0];
      },
      win: () => 'Rolling an 8 is impossible, so its probability is 0. Rolling a number from 1 to 6 is certain, so its probability is 1. Three of the six faces are odd, which is halfway.',
      won() { sc.won(); },
      solve() { sc.set(EV5.map(e => e[1])); }
    };
  }
},

/* 6 */ {
  prompt: 'This spinner has four equal sectors. What is the probability that it stops on red?',
  sub: 'You can spin it to try it out.',
  why: () => whyBox(spinPic(S6), 10.5, [
    'The four sectors are equal, so there are 4 equally likely outcomes. One of them is red.',
    'The probability of red is ' + fr(1, 4) + '. There are two colours, but blue has three of the sectors, so the colours do not have half each.'
  ]),
  build: fraction({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S6 }, ctx); },
    label: 'Probability of red =', want: [1, 4],
    own: (a, b) => a * 2 === b ? 'There are two colours, but they do not share the spinner evenly. Count the equal sectors: how many are there, and how many are red?'
      : a === 1 && b === 3 ? 'You have compared the red sector with the blue sectors. Compare it with all the sectors of the spinner.'
      : a === 3 && b === 4 ? 'That is the probability of blue. The top number should count the red sectors.'
      : a === 4 && b === 1 ? SWAP
      : b === 4 ? 'The bottom number is right: there are 4 equal sectors. How many of them are red?'
      : a === 1 ? 'The top number is right: one sector is red. The bottom number counts all the equal sectors.'
      : null,
    hint: 'Top number: how many sectors are red. Bottom number: how many equal sectors the spinner has.',
    win: fr(1, 4) + '. One of the four equal sectors is red.',
    recap: 'The probability of red is ' + fr(1, 4) + '.'
  }),
  then: {
    prompt: 'Write the same probability as a percentage.',
    why: () => whyBox(spinPic(S6), 10.5, [
      'A percentage is a number out of 100. ' + fr(1, 4) + ' = ' + fr(25, 100) + ', because 100 ÷ 4 = 25.',
      'So the probability of red is 25%. As a decimal it is 0.25. All three say the same thing.'
    ]),
    build: typed({
      keep: true, label: 'Probability of red =', unit: '%', ans: 25,
      fb: v => v === 4 ? 'The 4 is the number of sectors. A percentage is out of 100, so find one quarter of 100.'
        : v === 14 ? 'A percentage is not made by writing the 1 and the 4 side by side. It is out of 100, so find one quarter of 100.'
        : v === 75 ? 'That is the percentage for blue. Red has one of the four sectors.'
        : v === 0.25 ? 'That is the probability as a decimal. A percentage is out of 100, so 0.25 is how many hundredths?'
        : v > 100 ? 'A probability cannot be more than 100%. Find one quarter of 100.'
        : 'A percentage is out of 100. Change one quarter into hundredths.',
      win: '25%. One quarter is 25 hundredths.'
    })
  }
},

/* 7 */ {
  prompt: 'Which of these numbers can be the probability of an event? Choose every one that can.',
  why: () => whyBox(formsPic(), 21, [
    'A probability runs from 0 (impossible) to 1 (certain). 0, ' + fr(2, 5) + ', 90% and 1 are all in that range, and 90% is the same as 0.9.',
    '1.4 is more than 1 and 150% is more than 100%. Nothing can be more likely than certain.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['0', fr(2, 5), '90%', '1', '1.4', '150%'], ctx, true), want = [0, 1, 2, 3];
    ch.wrap.classList.add('pe-six');
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !want.includes(i)), missing = want.filter(i => !s.includes(i));
        if (!extra.length && !missing.length) return true;
        if (extra.length) {
          extra.forEach(i => ch.mark(i, 'bad'));
          return extra.includes(5) && extra.includes(4) ? 'A probability of 1, or 100%, means certain. Can an event be more likely than certain? Look again at the numbers above 1.'
            : extra.includes(5) ? '100% means that the event is certain. Can anything happen more often than every time?'
            : 'A probability of 1 means that the event is certain. Can an event be more likely than certain?';
        }
        return missing.includes(0) ? 'Some events can never happen, such as rolling an 8 on a die. Their probability is a number too. Which one?'
          : missing.includes(3) ? 'Some events happen every time, such as rolling a number from 1 to 6. Their probability is a number too. Which one?'
          : 'A probability can be written as a fraction, a decimal or a percentage. Check each number that you left out: does it lie from 0 to 1?';
      },
      win: () => '0, ' + fr(2, 5) + ', 90% and 1. A probability is any number from 0 to 1, which is from 0% to 100%.',
      won() { want.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(want); }
    };
  }
},

/* 8 */ {
  prompt: 'The sectors of this spinner are not all the same size. What is the probability that it stops on green?',
  sub: 'You can spin it to try it out.',
  why: () => whyBox(spinPic(S8Q), 10.5, [
    'The three colours are not equally likely, because blue covers more. Cut the blue half in two and the spinner has 4 equal quarters.',
    'One of the 4 equal quarters is green, so the probability of green is ' + fr(1, 4) + '. It is not ' + fr(1, 3) + ', even though there are three colours.'
  ]),
  build: fraction({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S8 }, ctx); },
    label: 'Probability of green =', want: [1, 4],
    own: (a, b) => a === 1 && b === 3 ? 'There are three colours, but they are not equally likely: blue covers more of the spinner. Think of the spinner as equal parts the size of the green one. How many are there?'
      : a * 2 === b ? 'Half is the share that blue covers. Compare the green part with the whole spinner.'
      : a === 4 && b === 1 ? SWAP
      : b === 4 ? 'The bottom number is right: four parts the size of the green one would fill the spinner. How many of those parts are green?'
      : a === 1 ? 'The top number is right for one green part. For the bottom number, count how many parts the size of the green one would fill the spinner.'
      : null,
    hint: 'The sectors are not all the same size. How many parts the size of the green one would fill the whole spinner?',
    win: fr(1, 4) + '. Green covers one of the four quarters of the spinner.'
  })
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'A probability is a number from <b>0</b> (impossible) to <b>1</b> (certain). It can be written as a fraction, a decimal or a percentage.',
  show(stage) { stage.append(h('<div class="pe-duo">' + formsPic() + '</div>')); }
},

/* 10 */ {
  prompt: 'The probability of rolling a 6 is\u00a0<span class="pe-nw">' + fr(1, 6) + '.</span> A die is rolled 120 times. About how many 6s would you expect?',
  why: () => whyBox(diceRow([6]), 15, [
    'A 6 is 1 of the 6 equally likely faces, so about one sixth of the rolls should be 6s.',
    'One sixth of 120 is 120 ÷ 6 = 20. Expect about 20 of the rolls to be 6s. The real number will probably be close to 20, and it does not have to be exactly 20.'
  ]),
  build: typed({
    label: 'Expected number of 6s', ans: 20,
    fb: v => v === 720 ? 'That is more 6s than rolls. One sixth of the rolls should be 6s, so divide the rolls into six equal shares.'
      : v === 6 ? 'The 6 is the number on the face. About one sixth of the 120 rolls should show it. How many rolls is that?'
      : v === 114 ? 'Taking 6 away from 120 leaves the rolls that are left after six of them. Find one sixth of the 120 rolls.'
      : v === 60 ? 'Half of the rolls would be 60. A 6 is one face out of six, so what fraction of the rolls should be 6s?'
      : v === 1 ? 'One 6 would be right for about six rolls. There are 120 rolls here.'
      : v > 120 ? 'There are only 120 rolls, so there cannot be more 6s than that. Find one sixth of 120.'
      : 'About one sixth of the rolls should be 6s. What is one sixth of 120?',
    win: 'About 20. One sixth of 120 is 120 ÷ 6 = 20.'
  })
},

/* 11 */ {
  prompt: 'A fair coin is tossed 80 times. How many heads would you expect?',
  why: () => whyBox(coinsPic(), 10.5, [
    'Heads and tails are equally likely, so the probability of heads is ' + fr(1, 2) + '.',
    'Half of 80 is 40, so expect about 40 heads.'
  ]),
  build: typed({
    draw: pic(coinsPic()),
    label: 'Expected number of heads', ans: 40,
    fb: v => v === 80 ? 'That would be heads on every toss. Heads is one of two equally likely outcomes, so what fraction of the tosses should be heads?'
      : v === 160 ? 'That is more heads than tosses. Half of the tosses should be heads.'
      : v === 2 ? 'The coin has 2 sides, and heads is one of them. What is one half of the 80 tosses?'
      : v > 80 ? 'There are only 80 tosses, so there cannot be more heads than that.'
      : 'The probability of heads is one half. What is half of 80?',
    win: 'About 40. The probability of heads is one half, and half of 80 is 40.',
    recap: 'In 80 tosses of a fair coin, expect about 40 heads.'
  }),
  then: {
    prompt: 'Leo tosses a coin 80 times and gets 44 heads. Is his coin unfair?',
    why: () => whyBox(coinsPic(), 10.5, [
      'The prediction of 40 says what to expect on average. Each set of 80 tosses comes out a little differently: 37 heads one time, 44 the next.',
      '44 is close to 40, so it fits a fair coin. A result far from 40, such as 70 heads, would be a reason to doubt the coin.'
    ]),
    build: choice({
      keep: true, layout: 'cols',
      items: ['Yes: 44 is more than the 40 that was predicted', 'Yes: a fair coin gives exactly half heads', 'Not necessarily: results vary around the prediction'], ans: 2,
      fb: ['44 is more than 40, but only by a little. If Leo tossed the same coin another 80 times, would you expect exactly the same number of heads again?',
        'A fair coin gives heads half of the time on average. Toss a fair coin twice: do you always get exactly one head?'],
      win: 'Not necessarily. Real results vary around the prediction, and 44 is close to 40.'
    })
  }
},

/* 12 */ {
  prompt: 'A bag holds 3 green counters and 2 yellow counters. A counter is drawn and put back, 60 times. About how many times would you expect a green counter?',
  why: () => whyBox(bagPic(BAG12, { per: 5 }), 15, [
    '3 of the 5 counters are green, so the probability of green is ' + fr(3, 5) + '.',
    'One fifth of 60 is 60 ÷ 5 = 12, so three fifths is 3 × 12 = 36. Expect a green counter about 36 times.'
  ]),
  build: typed({
    draw: pic(bagPic(BAG12, { per: 5 })),
    label: 'Expected number of green draws', ans: 36,
    fb: v => v === 90 ? 'That is more than the number of draws. You have compared green with yellow: compare the green counters with all the counters in the bag.'
      : v === 20 ? 'Dividing by 3 uses the green counters only. The probability of green has all the counters in the bag as its bottom number.'
      : v === 12 ? 'That is one fifth of the draws, which is what to expect for one of the five counters. How many of the counters are green?'
      : v === 24 ? 'That is how many times to expect yellow. The question asks about green.'
      : v === 30 ? 'Half would be right if the two colours were equally likely. Count the counters: what fraction of them are green?'
      : v > 60 ? 'There are only 60 draws, so green cannot come out more times than that.'
      : 'First find the probability of green: green counters over all the counters. Then find that fraction of the 60 draws.',
    win: 'About 36 times. The probability of green is three fifths, and three fifths of 60 is 36.'
  })
},

/* 13 */ {
  prompt: 'A spinner stopped on red 52 times in 200 spins. Which spinner was most likely used?',
  sub: 'Each spinner is cut into 8 equal parts.',
  why: () => whyBox(spinPic(SP13[1], { lab: false }), 9, [
    'Multiply each probability of red by the 200 spins. Spinner A: ' + fr(1, 8) + ' of 200 = 25. Spinner B: ' + fr(2, 8) + ' of 200 = 50. Spinner C: ' + fr(4, 8) + ' of 200 = 100.',
    '52 is close to 50 and far from 25 and from 100, so Spinner B is the most likely. Real results vary a little around the prediction.'
  ]),
  build: choice({
    items: SP13.map((s, i) => '<span class="pe-spc" role="img" aria-label="Spinner ' + 'ABC'[i] + ': ' + s.filter(x => x.col === 'red').length + ' of 8 equal parts are red">' + spinSvg(s, { lab: false }) + '<span>Spinner ' + 'ABC'[i] + '</span></span>'), ans: 1, layout: 'pics',
    fb: ['Spinner A has 1 red part out of 8. About how many reds would that give in 200 spins? Compare that with 52.', ,
      'Spinner C is half red. About how many reds would that give in 200 spins? Compare that with 52.'],
    win: 'Spinner B. Two of its eight parts are red, which predicts about 50 reds in 200 spins, and 52 is close to 50.'
  })
},

/* 14 */ {
  prompt: 'A lucky dip has 20 prizes, and 3 of them are movie tickets. Dee picks one without looking. What is the probability of a movie ticket, as a percentage?',
  why: () => whyBox(tilesPic([['Movie tickets', 3, 'b'], ['Other prizes', 17]]), 22, [
    '3 of the 20 equally likely prizes are movie tickets, so the probability is ' + fr(3, 20) + '.',
    'To make hundredths, multiply the top and the bottom by 5: ' + fr(3, 20) + ' = ' + fr(15, 100) + ' = 15%.'
  ]),
  build: typed({
    label: 'Probability of a movie ticket =', unit: '%', ans: 15,
    fb: v => v === 3 ? 'There are 3 movie tickets, but 3% would mean 3 out of 100. Here it is 3 out of 20. Change that fraction into hundredths.'
      : v === 17 ? 'That is the number of prizes that are not movie tickets. Write the tickets as a fraction of all the prizes, then change it into hundredths.'
      : v === 60 ? 'Multiplying 3 by 20 does not give a share. Write the tickets as a fraction of all the prizes, then change it into hundredths.'
      : v === 0.15 ? 'That is the probability as a decimal. A percentage is out of 100, so 0.15 is how many hundredths?'
      : v === 20 || v === 23 ? 'Start with the fraction: movie tickets over all the prizes. Then change it into hundredths.'
      : v > 100 ? 'A probability cannot be more than 100%. Write the tickets as a fraction of all the prizes first.'
      : 'Start with the fraction: 3 tickets out of 20 prizes. What do you multiply 20 by to get 100?',
    win: '15%. 3 out of 20 is the same as 15 out of 100.'
  })
},

/* 15 */ {
  prompt: 'Three students talk about probability. Agree with the ones who are right.',
  why: () => whyBox(bagPic(BAG1, { per: 4 }), 13, [
    'Ava compares red with blue. The probability compares red with all 8 counters: ' + fr(3, 8) + '. Ben is right: 1 is the top of the scale, where the event has every outcome.',
    'Cam treats a prediction as a promise. One sixth says what to expect on average, and real results vary around it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“With 3 red and 5 blue counters, the probability of red is ' + fr(3, 5) + '.”', agree: false,
        hint: 'Think of the bag on the first card. How many counters could be drawn altogether?', why: 'The bottom number counts all the outcomes: 3 + 5 = 8 counters. The probability of red is ' + fr(3, 8) + '.' },
      { who: who[1], say: '“A probability of 1 means the event is certain.”', agree: true,
        hint: 'Think of the probability line. What sat at the end marked 1?', why: 'A probability of 1 means that every outcome gives the event, like rolling a number from 1 to 6.' },
      { who: who[2], say: '“If the probability of a six is ' + fr(1, 6) + ', you get exactly one six in every six rolls.”', agree: false,
        hint: 'Think of Leo’s coin. Did 80 tosses give exactly 40 heads?', why: 'One sixth is what to expect on average. Six rolls can give no sixes, one six or several.' }
    ], ctx);
    $('.claims', ctl).classList.add('pe-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'A probability is favourable outcomes over all the outcomes. It runs from 0 to 1, and it predicts what to expect without promising it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Favourable out of total'], [4, 'From 0 to 1'], [9, 'Predicting']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A probability puts a number on a chance, and the number lets you predict.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap pe-recap">' +
    '<li><span><b>Probability = favourable outcomes ÷ total outcomes</b>, when the outcomes are equally likely.</span></li>' +
    '<li><span>It is a number from <b>0 to 1</b>, written as a fraction, a decimal or a percentage.</span></li>' +
    '<li><span>Multiply the probability by the number of trials (rolls, spins or draws) to predict a result.</span></li>' +
    '<li><span>Real results vary around the prediction.</span></li></ul>'));
}
