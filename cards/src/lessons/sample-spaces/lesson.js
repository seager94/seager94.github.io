// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['outcome', 'sample space', 'equally likely', 'fair', 'trial'];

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

// One typed whole number, 0 or more.
function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ss-box"><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="4"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a whole number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ss-wy"><div class="ss-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ss-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  return '<svg class="ss-die' + (cls ? ' ' + cls : '') + '" viewBox="0 0 40 40" role="img" aria-label="' + (n ? 'Die face ' + n : 'A die') + '"><rect class="ss-d" x="1" y="1" width="38" height="38" rx="7.2"/>' +
    PIP[n].map(k => '<circle class="ss-pip" cx="' + (PXY[k][0] * 40).toFixed(1) + '" cy="' + (PXY[k][1] * 40).toFixed(1) + '" r="3.4"/>').join('') +
    (q ? '<text class="ss-q" x="20" y="28">?</text>' : '') + '</svg>';
}
// The six faces in a row. on: the faces to show in yellow (the rest are faded); leave it out to show all six plainly.
const diceRow = on => '<div class="ss-dice">' + [1, 2, 3, 4, 5, 6].map(f => dieSvg(f, on ? (on.includes(f) ? 'on' : 'off') : '')).join('') + '</div>';
// One side of a coin, with its name on it.
const coinSvg = word => '<svg class="ss-coin" viewBox="0 0 76 76" role="img" aria-label="A coin showing ' + word + '"><circle cx="38" cy="38" r="36"/>' + (word ? '<text x="38" y="43">' + word + '</text>' : '') + '</svg>';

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
    g += '<path class="ss-sec' + (o.parts ? ' ss-part" tabindex="0" role="button" data-i="' + i : '') + '" d="M0 0L' + pt(a0, SR) + 'A' + SR + ' ' + SR + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + pt(a1, SR) + 'Z" fill="' + c[0] + '"/>';
    if (o.lab !== false) {
      const r = SR * (num ? 0.58 : 0.62), x = r * Math.sin(am), y = -r * Math.cos(am) + (num ? 12 : 6);
      g += '<text class="' + (num ? 'ss-sn' : 'ss-st') + '" data-t="' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + c[1] + '">' + (s.label == null ? '' : s.label) + '</text>';
    }
  });
  return '<svg class="ss-spin" viewBox="-96 -112 192 208"' + (o.parts ? '' : ' aria-hidden="true"') + '><g class="ss-wheel" style="transform:rotate(' + (o.turn || 0) + 'deg)">' + g + '</g>' +
    '<circle class="ss-rim" r="' + SR + '"/><circle class="ss-hub" r="5"/><path class="ss-ptr" d="M-10 -112H10L0 -88Z"/></svg>';
}
const spinSay = sectors => {
  const tot = sectors.reduce((t, s) => t + (s.size || 1), 0), names = uniq(sectors.map(s => s.label));
  return 'A spinner. ' + names.map(n => n + ': ' + sectors.filter(s => s.label === n).reduce((t, s) => t + (s.size || 1), 0) + ' of ' + tot + ' equal parts').join('; ') + '.';
};
// A still spinner for a Why? panel, a bridge or a row of a list.
const spinPic = (sectors, o) => '<div class="ss-sp" role="img" aria-label="' + spinSay(sectors) + '">' + spinSvg(sectors, o) + '</div>';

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
  const wrap = h('<div class="ss-sp"></div>'), res = h('<p class="ss-res" aria-live="polite"></p>');
  let locked = false, turn = 0, busy = false;
  const names = uniq(secs.map(s => String(s.label))), counts = {};
  names.forEach(n => { counts[n] = 0; });

  if (edit) {
    wrap.innerHTML = spinSvg(secs, { parts: true });
    const parts = [...wrap.querySelectorAll('.ss-part')];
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

  const btn = h('<button type="button" class="ss-spb" aria-label="' + spinSay(secs) + ' Press to spin it.">' + spinSvg(secs) + '</button>');
  const wheel = $('.ss-wheel', btn);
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
    return '<circle class="ss-ct' + (o.hot === i ? ' hot' : '') + '" cx="' + x + '" cy="' + y + '" r="17" fill="' + k[0] + '"/>' +
      (c.n != null ? '<text class="ss-cn" x="' + x + '" y="' + (y + 5.5) + '" fill="' + k[1] + '">' + c.n + '</text>' : '');
  }).join('');
  const m = W / 2;
  return '<svg class="ss-bag" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" aria-hidden="true">' +
    '<path class="ss-bb" d="M' + (m - 26) + ' 6L' + (m - 18) + ' ' + (top - 6) + 'Q8 ' + (top + 2) + ' 8 ' + (top + 34) + 'V' + (H - 26) + 'Q8 ' + (H - 2) + ' 32 ' + (H - 2) + 'H' + (W - 32) + 'Q' + (W - 8) + ' ' + (H - 2) + ' ' + (W - 8) + ' ' + (H - 26) + 'V' + (top + 34) + 'Q' + (W - 8) + ' ' + (top + 2) + ' ' + (m + 18) + ' ' + (top - 6) + 'L' + (m + 26) + ' 6Z"/>' +
    '<path class="ss-bt" d="M' + (m - 21) + ' ' + (top - 8) + 'H' + (m + 21) + '"/>' + cs + '</svg>';
}
const bagSay = counters => 'A bag of ' + counters.length + ' counters: ' + andList(uniq(counters.map(c => c.col)).map(k => counters.filter(c => c.col === k).length + ' ' + k)) + (counters[0].n != null ? ', numbered 1 to ' + counters.length : '') + '.';
const bagPic = (counters, o) => '<div class="ss-bagw" role="img" aria-label="' + bagSay(counters) + '">' + bagSvg(counters, o) + '</div>';

// makeBag(host, o, ctx): a bag of coloured counters with a button that draws one at random and puts it back.
// o.counters: as for bagSvg. o.per: counters in a row. The counter drawn is ringed, and the line under the bag says
// what it was and how often each colour has come out. Nothing is marked from the draws. Returns { counts }.
function makeBag(host, o, ctx) {
  const cs = o.counters, kinds = uniq(cs.map(c => c.col)), counts = {};
  kinds.forEach(k => { counts[k] = 0; });
  const wrap = h('<div class="ss-bagw"><div class="ss-bagp" role="img" aria-label="' + bagSay(cs) + '">' + bagSvg(cs, o) + '</div>' +
    '<button type="button" class="ss-btn">Draw a counter</button><p class="ss-res" aria-live="polite">Each counter that is drawn goes back in the bag.</p></div>');
  const pic = $('.ss-bagp', wrap), res = $('.ss-res', wrap);
  $('.ss-btn', wrap).onclick = () => {
    const i = Math.floor(RND() * cs.length), c = cs[i];
    counts[c.col]++;
    pic.innerHTML = bagSvg(cs, Object.assign({}, o, { hot: i }));
    res.innerHTML = 'You drew ' + (c.n != null ? 'counter <b>' + c.n + '</b>, which is ' + c.col : '<b>' + c.col + '</b>') + ', and put it back. So far: ' + kinds.map(k => k + ' ' + counts[k]).join(', ') + '.';
  };
  host.append(wrap);
  return { counts };
}

/* ---------- a list in braces ---------- */
// makeList(host, chips, ctx): the student builds a list (a sample space) by tapping chips into a row inside braces.
// chips: [{ label, col }] (col: an optional key of COL, shown as a dot). A tap on a chip in the tray adds it to the
// end of the list; a tap on a chip in the list takes it out. Each chip can be used once.
// Returns { list(): the labels in the list, in order, set(labels), lock(), mark('bad' | 'good') }.
function makeList(host, chips, ctx) {
  const inList = [];
  let locked = false;
  const wrap = h('<div class="ss-list"><div class="ss-set" role="group" aria-label="Your list"><span class="ss-br" aria-hidden="true">{</span><span class="ss-in"></span><span class="ss-br" aria-hidden="true">}</span></div><div class="ss-tray" role="group" aria-label="Chips to choose from"></div></div>');
  const set = $('.ss-set', wrap), row = $('.ss-in', wrap), tray = $('.ss-tray', wrap);
  const face = c => (c.col ? '<span class="ss-dot" style="background:' + COL[c.col][0] + '"></span>' : '') + c.label;
  const btns = chips.map((c, i) => {
    const b = h('<button type="button" class="ss-chip" aria-label="Add ' + c.label + ' to the list">' + face(c) + '</button>');
    b.onclick = () => { if (locked || inList.includes(i)) return; inList.push(i); draw(); };
    tray.append(b);
    return b;
  });
  function draw() {
    set.classList.remove('bad', 'good');
    row.replaceChildren();
    if (!inList.length) row.append(h('<span class="ss-ph">tap a chip to add it</span>'));
    inList.forEach((i, k) => {
      const b = h('<button type="button" class="ss-chip" aria-label="' + chips[i].label + ', in the list. Press to take it out.">' + face(chips[i]) + '</button>');
      b.disabled = locked;
      b.onclick = () => { if (locked) return; inList.splice(inList.indexOf(i), 1); draw(); };
      row.append(b);
      if (k < inList.length - 1) row.append(h('<span class="ss-cm" aria-hidden="true">,</span>'));
    });
    btns.forEach((b, i) => { b.disabled = locked || inList.includes(i); });
    if (ctx) ctx.touch(inList.length > 0);
  }
  host.append(wrap);
  draw();
  return {
    list: () => inList.map(i => chips[i].label),
    set(labels) { inList.length = 0; labels.forEach(l => inList.push(chips.findIndex(c => c.label === l))); draw(); },
    lock() { locked = true; const c = ctx; ctx = null; draw(); ctx = c; tray.hidden = true; },
    mark: c => set.classList.add(c)
  };
}
const setText = labels => '{' + labels.join(', ') + '}';

/* ---------- rows that each take one option ---------- */
// makePick(host, rows, opts, ctx) (from index-laws): every row needs one of the shared options.
// rows: [{ lab (HTML), ans: index into opts, why: [feedback for each wrong option] }].
// makeMatch below is the same component used for matching, where each option belongs to one row.
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ss-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ss-prow"><p>' + r.lab + '</p><div class="ss-opts" role="group" aria-label="' + (r.say || 'Row ' + (i + 1)) + '">' + opts.map(o => '<button type="button" class="ss-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      els.forEach(e => e.row.classList.remove('bad', 'good'));
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    picks: () => pick.slice(),
    wrong: () => rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0),
    bad: i => els[i].row.classList.add('bad'),
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = this.wrong();
      if (!wrong.length) return true;
      wrong.forEach(this.bad);
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}
// makeMatch(host, items, opts, ctx) (after factorised-form): match each item to one of the options.
// items: [{ lab, want: index into opts, hint }]. Returns makePick's controller.
const makeMatch = (host, items, opts, ctx) => makePick(host, items.map(it => ({ lab: it.lab, say: it.lab, ans: it.want, why: opts.map(() => it.hint) })), opts, ctx);

/* ---------- putting chips in order ---------- */
// makeOrder(host, ends, chips, ctx) (after backtracking): as many places as chips, one under another. ends: the words
// beside the first and last place. A tap on a chip in the tray puts it in the next empty place; a tap on a placed
// chip takes it out. Returns { order(): the chip in each place (null if empty), set(chips), lock(), mark(cls) }.
function makeOrder(host, ends, chips, ctx) {
  const put = chips.map(() => null);
  let locked = false;
  const wrap = h('<div class="ss-list"><div class="ss-ord"></div><div class="ss-tray" role="group" aria-label="Events to place"></div></div>');
  const ord = $('.ss-ord', wrap), tray = $('.ss-tray', wrap);
  const holes = chips.map((_, k) => {
    const end = k === 0 ? ends[0] : k === chips.length - 1 ? ends[1] : '';
    const slot = h('<div class="ss-slot"><span class="ss-sl">' + (k + 1) + (end ? ' · ' + end : '') + '</span><div class="ss-hole"></div></div>');
    ord.append(slot);
    return $('.ss-hole', slot);
  });
  const btns = chips.map((c, i) => {
    const b = h('<button type="button" class="ss-ev">' + c + '</button>');
    b.onclick = () => { const k = put.indexOf(null); if (locked || k < 0 || put.includes(i)) return; put[k] = i; draw(); };
    tray.append(b);
    return b;
  });
  function draw(quiet) {
    ord.classList.remove('bad', 'good');
    holes.forEach((hole, k) => {
      hole.replaceChildren();
      hole.classList.toggle('full', put[k] != null);
      if (put[k] == null) return;
      const b = h('<button type="button" class="ss-ev" aria-label="Place ' + (k + 1) + ': ' + chips[put[k]] + '. Press to take it out.">' + chips[put[k]] + '</button>');
      b.disabled = locked;
      b.onclick = () => { if (locked) return; put[k] = null; draw(); };
      hole.append(b);
    });
    btns.forEach((b, i) => { b.disabled = locked || put.includes(i); });
    if (!quiet) ctx.touch(put.every(p => p != null));
  }
  host.append(wrap);
  draw(true);
  return {
    order: () => put.map(i => i == null ? null : chips[i]),
    set(a) { a.forEach((s, k) => { put[k] = chips.indexOf(s); }); draw(); },
    lock() { locked = true; draw(true); tray.hidden = true; },
    mark: c => ord.classList.add(c)
  };
}

/* ---------- this lesson's objects ---------- */
const sec = (col, size, label) => ({ col, size: size || 1, label: label == null ? col : label });
const S3 = [sec('red'), sec('blue'), sec('green')];                                    // card 1: three equal sectors
const S5 = [sec('red', 2), sec('blue', 1), sec('green', 1)];                           // card 5: a half and two quarters
const S8 = [sec('blue', 6), sec('yellow', 4), sec('red', 2)];                          // card 8: twelfths
const S13 = [sec('yellow', 1, 1), sec('yellow', 1, 2), sec('yellow', 1, 1), sec('yellow', 1, 3)];   // card 13: numbered sectors
const S12 = ['blue', 'blue', 'red', 'blue', 'blue', 'red'];                             // card 12: the arrangement Show me gives
const sixParts = cols => cols.map(c => ({ col: c, size: 1, label: c === 'blank' ? '' : c }));
const BAG = ['green', 'green', 'red', 'green', 'green', 'green'].map(col => ({ col }));   // cards 6 and 7: five green, one red
const BAGN = BAG.map((c, i) => ({ col: c.col, n: i + 1 }));                              // card 7: the same counters, numbered
const BAG8 = ['blue', 'yellow', 'blue', 'blue'].map(col => ({ col }));                   // card 8: three blue, one yellow
const DIP = [['Stickers', 8], ['Key rings', 5], ['Pencils', 12]];                        // card 11, in the order the prompt gives
const EVENTS = ['Rolling a 7', 'Rolling a 6', 'Rolling an even number', 'Rolling a number less than 7'];   // card 10, in order
const EV_FACES = [[], [6], [2, 4, 6], [1, 2, 3, 4, 5, 6]];
const mini = html => '<span class="ss-mini" aria-hidden="true">' + html + '</span>';
const fig = (pic, cap) => '<figure class="ss-fig">' + pic + '<figcaption>' + cap + '</figcaption></figure>';
const tilesPic = rows => '<div class="ss-tiles">' + rows.map(r => '<div class="ss-trow"><span>' + r[0] + ': ' + r[1] + '</span><span class="ss-sqs" aria-hidden="true">' + '<span class="ss-sq"></span>'.repeat(r[1]) + '</span></div>').join('') + '</div>';
const eventsPic = () => '<div class="ss-dr">' + EVENTS.map((e, i) => '<div class="ss-drow"><span>' + e.replace('Rolling ', '') + '</span>' + diceRow(EV_FACES[i]) + '</div>').join('') + '</div>';

let MY12 = S12;   // the student's own spinner from card 12, for part 2's Why? panel

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage), keep: true (leave the stage as part 1 left
// it), items, ans, fb, win, layout: 'one' | 'cols' | 'three' | 'four' }
const choice = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx); else if (!q.keep) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.layout) ch.wrap.classList.add('ss-' + q.layout);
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
// One typed whole number, or one part of a two-part card. q: { draw(stage), label, ans, fb(v), win }
const typed = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx);
  const an = makeAnswer(ctl, q.label, ctx);
  return {
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); },
    solve() { an.set(q.ans); }
  };
};
// A list built from chips. q: { draw(stage, ctx), chips, ans: the labels that belong, fb(list, extra, missing), win, recap }
const listed = q => (stage, ctl, ctx) => {
  q.draw(stage, ctx);
  const li = makeList(ctl, q.chips, ctx);
  return {
    check() {
      const l = li.list(), extra = l.filter(x => !q.ans.includes(x)), missing = q.ans.filter(x => !l.includes(x));
      if (!extra.length && !missing.length) return true;
      li.mark('bad');
      return q.fb(l, extra, missing);
    },
    win: () => q.win,
    won() { li.mark('good'); li.lock(); },
    solve() { li.set(q.ans); },
    recap: () => q.recap
  };
};
const colourChips = cols => cols.map(c => ({ label: c, col: c }));

const cards = [

/* 1 */ {
  prompt: 'Spin the spinner a few times. Then list everything that can happen in one spin.',
  sub: 'Board games, raffles and weather forecasts all start with the same question: what could happen?',
  why: () => whyBox(spinPic(S3), 10.5, [
    'The spinner has three sectors: red, blue and green. Every spin stops on one of them, so each colour goes in the list once.',
    'There is no yellow sector, so yellow cannot happen and stays out of the list. The order of the list does not matter.'
  ]),
  build: listed({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S3 }, ctx); },
    chips: colourChips(['yellow', 'red', 'green', 'blue']), ans: ['red', 'blue', 'green'],
    fb: (l, extra, missing) => extra.length
      ? 'Your list has yellow in it. Look at the spinner: is there a yellow sector for the pointer to stop on?'
      : 'Your list has ' + plural(l.length, 'colour') + ', but the spinner can stop on more than that. Which sector has the list left out?',
    win: 'Red, blue and green. The spinner can stop on each of these colours and on nothing else.'
  })
},

/* 2 */ {
  prompt: 'A fair die is rolled once. How many different results are possible?',
  why: () => whyBox(diceRow(), 15, [
    'Any face of the die can land on top: 1, 2, 3, 4, 5 or 6. That makes 6 possible results.',
    'One roll gives only one of them. Before the roll, all six are possible.'
  ]),
  build: typed({
    draw: stage => { stage.append(h('<div class="ss-dice ss-big">' + dieSvg(0, '', true) + '</div>')); },
    label: 'Number of possible results', ans: 6,
    fb: v => v === 1 ? 'One roll does give one result. The question is how many different results it could be. Which faces could land on top?'
      : v === 21 ? 'That is all the dots on the die added together. Count the faces instead: each face that could land on top is one possible result.'
      : 'Think about the faces of the die. Each face that could land on top is one possible result.',
    win: '6. The die can land on 1, 2, 3, 4, 5 or 6.'
  })
},

/* 3 */ {
  prompt: 'A coin is tossed once. Which list shows every possible result, with nothing extra?',
  why: () => whyBox('<div class="ss-coins">' + coinSvg('heads') + coinSvg('tails') + '</div>', 10.5, [
    'A coin has two sides, so one toss can give heads or tails. Both belong in the list.',
    'Each possible result is listed once. Writing heads twice would not add anything new that can happen.'
  ]),
  build: choice({
    items: ['{heads}', '{heads, tails}', '{heads, tails, heads}'], ans: 1, layout: 'three',
    fb: ['Heads can happen. But is it the only side the coin can land on?', ,
      'This reads like three tosses in a row. The list is for one toss, and each different result goes in it once.'],
    win: '{heads, tails}. One toss can give heads or tails, and each is listed once.'
  })
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'An <b>outcome</b> is one possible result. The <b>sample space</b> lists every outcome, each one once. One go at the experiment is a <b>trial</b>.',
  show(stage) { stage.append(h('<div class="ss-duo">' + fig(spinPic(S3), 'One spin is a trial. Red is an outcome.') + fig('<div class="ss-coins">' + coinSvg('heads') + coinSvg('tails') + '</div>', 'Sample space for one toss: {heads, tails}') + '</div>')); }
},

/* 5 */ {
  prompt: 'Ben says, “The three colours on this spinner are equally likely.” Is he right?',
  sub: 'You can spin it to try it out.',
  why: () => whyBox(spinPic(S5), 10.5, [
    'Red covers 2 of the 4 quarters of the spinner. Blue covers 1 quarter and green covers 1. The pointer is more likely to stop in the bigger part.',
    'Three outcomes do not always have a third of the chance each. That is true only when the three sectors are the same size.'
  ]),
  build: choice({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S5 }, ctx); },
    items: ['Yes: there are three colours, so each has the same chance', 'No: red covers more of the spinner', 'Cannot tell without spinning it many times'], ans: 1, layout: 'cols',
    fb: ['There are three colours, but look at how much of the spinner each one covers. Is the pointer as likely to stop in the green part as in the red part?', ,
      'Spinning shows what happens, but the picture already tells you what to expect. Compare the size of the red part with the size of the blue part.'],
    win: 'No. Red covers half of the spinner, and blue and green cover a quarter each, so red is more likely than either of the others.'
  })
},

/* 6 */ {
  prompt: 'A bag holds these six counters. One is drawn without looking and then put back. List the sample space by colour.',
  sub: 'Each draw is one trial. Draw a few to see what happens.',
  why: () => whyBox(bagPic(BAG), 11, [
    'Every counter in the bag is green or red, so a draw gives one of those two colours.',
    'The sample space lists each outcome once, however many counters have that colour: {green, red}.'
  ]),
  build: listed({
    draw: (stage, ctx) => { makeBag(stage, { counters: BAG }, ctx); },
    chips: colourChips(['blue', 'green', 'yellow', 'red']), ans: ['green', 'red'],
    fb: (l, extra, missing) => extra.length
      ? 'Your list has ' + extra[0] + ' in it. Is there a ' + extra[0] + ' counter in the bag to draw?'
      : missing[0] === 'red' ? 'Green can come out. But is it the only colour that could? The sample space lists every outcome.'
      : 'Look in the bag again. Which other colour could come out?',
    win: '{green, red}. A draw gives a green counter or a red counter, so there are two outcomes by colour.',
    recap: 'The sample space by colour is {green, red}.'
  }),
  then: {
    prompt: 'Are the two colours equally likely?',
    why: () => whyBox(bagPic(BAG), 11, [
      'Each of the 6 counters has the same chance of being drawn. Five of them are green and one is red.',
      'So green comes out far more often than red. Two outcomes in the sample space do not have to be half each.'
    ]),
    build: choice({
      keep: true,
      items: ['Yes: there are two outcomes, so each has an even chance', 'Yes: every counter is the same size', 'No: more of the counters are green'], ans: 2, layout: 'cols',
      fb: ['The sample space has two outcomes, but look inside the bag. In many draws, would red come out about as often as green?',
        'Each counter does have the same chance of being drawn. The question is about the colours, though. How many counters does each colour have?'],
      win: 'No. Five of the six counters are green and only one is red, so green is much more likely.'
    })
  }
},

/* 7 */ {
  prompt: 'The counters in the same bag now have numbers. One counter is drawn. How many equally likely outcomes are there?',
  why: () => whyBox(bagPic(BAGN), 11, [
    'By colour there are 2 outcomes, green and red, and they are not equally likely.',
    'By counter there are 6 outcomes: 1, 2, 3, 4, 5 and 6. Each counter has the same chance of being drawn, so these 6 outcomes are equally likely.'
  ]),
  build: typed({
    draw: (stage, ctx) => { makeBag(stage, { counters: BAGN }, ctx); },
    label: 'Number of equally likely outcomes', ans: 6,
    fb: v => v === 2 ? 'There are 2 colours, but green and red are not equally likely. Which things in the bag each have the same chance of being drawn?'
      : v === 5 ? 'That counts the green counters. Can the red counter be drawn as well?'
      : v === 1 ? 'One counter is drawn each time. The question is how many different counters it could be.'
      : 'Each counter has the same chance of being drawn, and each has its own number. Count the different counters that could come out.',
    win: '6. Each counter is one outcome, and every counter has the same chance of being drawn.'
  })
},

/* 8 */ {
  prompt: 'For each one, decide whether its outcomes are equally likely.',
  why: () => whyBox('<div class="ss-duo">' + fig(spinPic(S8, { lab: false }), 'Blue covers the most') + fig(bagPic(BAG8, { per: 2 }), '3 blue, 1 yellow') + '</div>', 17, [
    'A fair coin and a fair die do not favour any side, so their outcomes are equally likely.',
    'The spinner’s blue sector is bigger than the yellow one, and the yellow is bigger than the red. The bag has 3 blue counters and 1 yellow. Those outcomes do not have the same chance.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: mini(coinSvg('')) + '<span>A fair coin: heads or tails</span>', say: 'A fair coin', ans: 0,
        why: [, 'Fair means that the coin does not favour either side. So how do the chances of heads and tails compare?'] },
      { lab: mini(dieSvg(5)) + '<span>A fair die: 1, 2, 3, 4, 5 or 6</span>', say: 'A fair die', ans: 0,
        why: [, 'A fair die is just as likely to land on any one of its faces. So how do the chances of the six numbers compare?'] },
      { lab: mini(spinSvg(S8, { lab: false })) + '<span>This spinner: blue, yellow or red</span>', say: 'A spinner with a large blue sector, a smaller yellow sector and a small red sector', ans: 1,
        why: ['The spinner has three colours, but compare the sizes of the three sectors. Would the pointer stop on each colour equally often?'] },
      { lab: mini(bagSvg(BAG8, { per: 2 })) + '<span>This bag: a blue counter or a yellow counter</span>', say: 'A bag with three blue counters and one yellow counter', ans: 1,
        why: ['The bag has two colours, but count the counters of each colour. Would each colour come out equally often?'] }
    ], ['Equally likely', 'Not equally likely'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'The fair coin and the fair die have equally likely outcomes. The spinner’s sectors are different sizes and the bag has more blue counters than yellow, so their outcomes are not equally likely.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'Outcomes are <b>equally likely</b> only when each has the same chance: equal sectors, a <b>fair</b> die, the same number of each counter.',
  show(stage) { stage.append(h('<div class="ss-duo">' + fig(spinPic(S3), 'Equally likely') + fig(spinPic(S5), 'Not equally likely') + '</div>')); }
},

/* 10 */ {
  prompt: 'A fair die is rolled once. Put the four events in order, from impossible to certain.',
  sub: 'Tap the events in the order you want. Tap a placed event to take it out.',
  why: () => whyBox(eventsPic(), 17, [
    'Count the faces that give each event: none for a 7, one for a 6, three for an even number (2, 4 and 6), and all six for a number less than 7.',
    'The faces are equally likely, so an event with more faces is more likely. An event with no faces is impossible, and an event with every face is certain.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const od = makeOrder(ctl, ['impossible', 'certain'], [EVENTS[2], EVENTS[0], EVENTS[3], EVENTS[1]], ctx);
    return {
      check() {
        const o = od.order();
        if (o.every((e, k) => e === EVENTS[k])) return true;
        od.mark('bad');
        if (o[0] !== EVENTS[0]) return 'The first place is for an event that can never happen. Look at the numbers on a die: which of these events has no face that gives it?';
        if (o[3] !== EVENTS[3]) return 'The last place is for an event that happens on every roll. Which of these events is true for every face of the die?';
        return 'The first and last places are right. For the two in the middle, count the faces: how many faces show a 6, and how many show an even number?';
      },
      win: () => 'Rolling a 7 is impossible. Rolling a 6 is less likely than rolling an even number, and rolling a number less than 7 is certain.',
      won() { od.mark('good'); od.lock(); },
      solve() { od.set(EVENTS); }
    };
  }
},

/* 11 */ {
  prompt: 'A lucky dip holds 8 stickers, 5 key rings and 12 pencils, all wrapped the same way. Mia takes one without looking. Which prize is she most likely to get?',
  why: () => whyBox(tilesPic(DIP), 20, [
    'There are 8 + 5 + 12 = 25 prizes, and each wrapped prize has the same chance of being picked.',
    '12 of the 25 are pencils, 8 are stickers and 5 are key rings. The kind with the most prizes is the most likely.'
  ]),
  build: choice({
    items: ['A sticker', 'A key ring', 'A pencil', 'They are all equally likely'], ans: 2, layout: 'four',
    fb: ['Stickers are named first, but that does not make them the most likely. Compare the number of each kind of prize.',
      'Key rings are the kind with the fewest prizes. Which kind has the most?', ,
      'There are three kinds of prize, but not the same number of each. Each wrapped prize has the same chance of being picked, so which kind will come out most often?'],
    win: 'A pencil. There are more pencils than stickers or key rings, so a pencil is the most likely prize.'
  })
},

/* 12 */ {
  prompt: 'Colour the six equal parts of this spinner so that blue is twice as likely as red. Every part must be blue or red.',
  sub: 'Tap a part once for blue, and again for red.',
  why: () => whyBox(spinPic(sixParts(S12)), 10.5, [
    'The six parts are equal, so each part has the same chance. A colour’s chance depends on how many parts it has.',
    'Blue needs twice as many parts as red, and together they must fill 6 parts. Which parts are blue does not matter.'
  ]),
  build(stage, ctl, ctx) {
    const sp = makeSpinner(stage, { sectors: sixParts(['blank', 'blank', 'blank', 'blank', 'blank', 'blank']), edit: ['blue', 'red'] }, ctx);
    return {
      check() {
        const c = sp.cols(), b = c.filter(x => x === 'blue').length, r = c.filter(x => x === 'red').length, left = 6 - b - r;
        if (b === 4 && r === 2) return true;
        sp.mark('bad');
        if (left) return plural(left, 'part') + (left === 1 ? ' is' : ' are') + ' still not coloured. Every part must be blue or red.';
        if (b === r) return 'Blue and red now have the same number of parts, so they are equally likely. Two colours do not have to share the spinner evenly: give blue twice as many parts as red.';
        if (r === 0) return 'The spinner is all blue, so red is impossible. Blue should be twice as likely as red, which means red needs some parts too.';
        if (b === 0) return 'The spinner is all red, so blue is impossible. Blue should be the more likely colour: it needs twice as many parts as red.';
        if (r > b) return 'Red now has more parts than blue, so red is the more likely colour. It is blue that should be twice as likely.';
        return 'Blue has ' + b + ' parts and red has ' + r + ', which makes blue ' + b + ' times as likely as red. For every red part there should be two blue parts.';
      },
      win: () => 'Blue has twice as many of the equal parts as red, so blue is twice as likely as red.',
      won() { MY12 = sp.cols(); sp.mark('good'); sp.lock(); },
      solve() { sp.set(S12); },
      recap: () => 'On this spinner blue is twice as likely as red.'
    };
  },
  then: {
    prompt: 'Each of the 6 parts is one outcome, and the 6 outcomes are equally likely. How many of them are blue?',
    why: () => whyBox(spinPic(sixParts(MY12)), 10.5, [
      'Going round the spinner, the 6 equally likely outcomes are: ' + MY12.join(', ') + '.',
      '4 of the 6 are blue and 2 are red. 4 is twice 2, so blue is twice as likely as red.'
    ]),
    build: typed({
      label: 'Number of blue outcomes', ans: 4,
      fb: v => v === 2 ? 'That is the number of red parts. Count the blue ones.'
        : v === 3 ? 'Half of the parts being blue would make blue and red equally likely. Count the blue parts on your spinner.'
        : v === 6 ? 'That is every part of the spinner, and some of them are red. Count only the blue ones.'
        : 'Count the blue parts on your spinner. Each part is one outcome.',
      win: '4. Four of the six equally likely outcomes are blue and two are red.'
    })
  }
},

/* 13 */ {
  prompt: 'This spinner has four equal sectors with a number on each. Which number is it most likely to stop on?',
  why: () => whyBox(spinPic(S13), 10.5, [
    'The four sectors are equal, so there are four equally likely outcomes. Going round, they are 1, 2, 1 and 3.',
    'Two of the four show 1. Only one shows 2 and only one shows 3, so 1 is the most likely number.'
  ]),
  build: choice({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S13 }, ctx); },
    items: ['1', '3', 'They are all the same'], ans: 0, layout: 'three',
    fb: [, '3 is the largest number on the spinner, but a larger number does not have a larger chance. How many sectors does each number have?',
      'There are three different numbers, but count the sectors. Does each number have the same number of sectors?'],
    win: '1. Two of the four equal sectors show 1, and only one sector each shows 2 and 3.'
  })
},

/* 14 */ {
  prompt: 'Choose the word that goes with each meaning.',
  why: () => whyBox(spinPic(S3), 10.5, [
    'For this spinner, one spin is a trial. Red is an outcome, and the sample space is {red, blue, green}.',
    'Its three sectors are the same size, so the spinner is fair: each outcome has the same chance.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const words = ['outcome', 'sample space', 'trial', 'fair'];
    const mt = makeMatch(ctl, [
      { lab: 'One go at the experiment', want: 2, hint: 'Look at “One go at the experiment”. A class rolls a die 30 times. What is each roll called?' },
      { lab: 'The list of every possible result', want: 1, hint: 'Look at “The list of every possible result”. Which word names a whole list, such as {heads, tails}?' },
      { lab: 'Every result has the same chance', want: 3, hint: 'Look at “Every result has the same chance”. Which word describes a coin or a die that does not favour any side?' },
      { lab: 'One possible result', want: 0, hint: 'Look at “One possible result”. Red was one of these for the first spinner. Which word names a single result that could happen?' }
    ], words, ctx);
    return {
      check() {
        const p = mt.picks(), twice = words.find((w, k) => p.filter(x => x === k).length > 1), wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        return twice ? 'You have used “' + twice + '” more than once. Each word goes with one meaning, so one of those rows needs a different word.' : mt.judge();
      },
      win: () => 'An outcome is one possible result and the sample space lists them all. A trial is one go at the experiment, and fair means that each outcome has the same chance.',
      won() { mt.won(); },
      solve() { mt.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about chance. Agree with the ones who are right.',
  why: () => whyBox('<div class="ss-duo">' + fig(spinPic(S5, { lab: false }), 'Three colours') + fig(bagPic(BAG), 'Two colours') + '</div>', 19, [
    'Ava and Zoe count the outcomes and stop there. The spinner has three colours and the bag has two, but red covers half of the spinner and five of the six counters are green.',
    'Leo is right because the die is fair: each of its six faces has the same chance. Look at the sectors, or count the counters, before calling outcomes equally likely.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Leo', 'Zoe'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“You either win or you lose, so the chance of winning is always a half.”', agree: false,
        hint: 'Think of the bag with five green counters and one red. It had two outcomes by colour as well.', why: 'Two outcomes are not always equally likely. Winning a raffle and losing it do not have the same chance.' },
      { who: who[1], say: '“A fair die has six equally likely outcomes.”', agree: true,
        hint: 'What does fair tell you about the six faces of the die?', why: 'Fair means that each of the six faces has the same chance.' },
      { who: who[2], say: '“A spinner with three colours gives each colour the same chance.”', agree: false,
        hint: 'Think of the spinner where red covered half. Did each of its three colours have the same chance?', why: 'That is true only when the three sectors are the same size.' }
    ], ctx);
    $('.claims', ctl).classList.add('ss-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Counting the outcomes is not enough. Outcomes are equally likely only when each one has the same chance, as with a fair die.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'What can happen?'], [4, 'Equally likely, or not?'], [9, 'More and less likely']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A sample space lists what can happen. It does not say how likely each outcome is.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap ss-recap">' +
    '<li><span>The <b>sample space</b> lists every <b>outcome</b>, each one once.</span></li>' +
    '<li><span>Outcomes are <b>not always equally likely</b>: look at the sectors, or count the counters.</span></li>' +
    '<li><span>To get equally likely outcomes, list each sector or each counter separately.</span></li>' +
    '<li><span>Events run from <b>impossible</b> to <b>certain</b>.</span></li></ul>'));
}
