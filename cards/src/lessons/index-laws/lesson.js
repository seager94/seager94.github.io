/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "2^3 × 2^4 = 2^(3 + 4)" -> maths markup. ^3, ^(3 + 4), ^? and ^{} (an answer box) become raised indices; "-" becomes a minus sign.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="ix-bx">{}</sup>')
    .replace(/\^(\d+|\?)/g, '<sup>$1</sup>') + '</span>';
}

/* ---------- drag engine (pointer events: mouse, touch, pen) ---------- */
function dropAt(x, y, accept) {
  for (const n of document.elementsFromPoint(x, y)) {
    const t = n.closest ? n.closest('[data-drop]') : null;
    if (t && accept.includes(t.getAttribute('data-drop'))) return t;
  }
  return null;
}
function draggable(node, opt) {
  node.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (node.disabled) return;
    const sx = e.clientX, sy = e.clientY;
    let g = null, hot = null;
    const move = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
        if (opt.ghost) g = h('<div>' + opt.ghost() + '</div>');
        else { g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px'; }
        g.classList.add('drag-ghost');
        document.body.append(g);
        node.classList.add('dragging');
      }
      g.style.left = ev.clientX + 'px';
      g.style.top = ev.clientY + 'px';
      const t = dropAt(ev.clientX, ev.clientY, opt.accept);
      if (t !== hot) { if (hot) hot.classList.remove('drop-hot'); hot = t; if (hot) hot.classList.add('drop-hot'); }
    };
    const end = ev => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', end);
      node.removeEventListener('pointercancel', end);
      if (!g) return;                       // it was a tap: the click handler deals with it
      g.remove();
      node.classList.remove('dragging');
      if (hot) hot.classList.remove('drop-hot');
      const stop = c => { c.stopImmediatePropagation(); c.preventDefault(); };
      node.addEventListener('click', stop, true);
      setTimeout(() => node.removeEventListener('click', stop, true), 60);
      if (ev.type === 'pointerup' && hot) opt.onDrop(hot, ev);
    };
    try { node.setPointerCapture(e.pointerId); } catch (_) {}
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  });
}

/* ---------- answer components ---------- */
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
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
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

// Answer boxes inside an expression: mx('2^3 × 2^4 = {}^{}'). Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', inp.closest('sup') ? 'Index' : inps.length > 1 ? 'Base' : 'Answer');
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Sort chips into labelled boxes: drag a chip, or tap it and then tap a box.
function sorter(cfg) {
  return function (stage, ctl, ctx) {
    const items = cfg.items, place = items.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins">' + cfg.bins.map(b => '<div class="bin" data-drop="' + b[0] + '"><button type="button" class="bin-h">' + b[1] + '</button><div class="bin-c"></div></div>').join('') + '</div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop="' + w + '"] .bin-c', bins);
    const chips = items.map((it, i) => {
      const c = h('<button type="button" class="chip" aria-label="' + it.say + '">' + mx(it.e) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: cfg.bins.map(b => b[0]).concat('tray'), onDrop: t => move(i, t.getAttribute('data-drop')) });
      return c;
    });
    function move(i, where) {
      if (locked) return;
      place[i] = where; sel = null;
      chips.forEach(c => c.classList.remove('bad'));
      draw(); ctx.touch(place.every(p => p !== 'tray'));
    }
    function draw() {
      chips.forEach((c, i) => { const host = hostOf(place[i]); if (c.parentNode !== host) host.append(c); c.classList.toggle('sel', sel === i); });
    }
    bins.querySelectorAll('.bin').forEach(b => b.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, b.getAttribute('data-drop')); }));
    tray.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, 'tray'); });
    draw();
    return {
      check() {
        const wrong = items.map((it, i) => place[i] !== it.bin ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        return (wrong.length === 1 ? '1 card is' : wrong.length + ' cards are') + ' in the wrong box. ' + items[wrong[0]].why;
      },
      win: cfg.win,
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel'); c.classList.add('good'); }); },
      solve() { items.forEach((it, i) => { place[i] = it.bin; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  };
}

// Rows that each need one option picked. rows: [{ lab, ans, why: [feedback for each wrong option] }]; opts are shared.
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ix-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ix-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Agree / Disagree with each student. claims: [{ who, say, agree, hint, why }]
function claimsCard(claims, win) {
  return function (stage, ctl, ctx) {
    stage.hidden = true;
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
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them give hints.';
      },
      win,
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  };
}

/* ---------- factor strip ---------- */
// A factor tile is a yellow square showing one factor. Tiles in a group sit edge to edge: they are multiplied together.
const NAMES = { 2: 'twos', 3: 'threes', 4: 'fours', 5: 'fives', 6: 'sixes', 7: 'sevens', 10: 'tens' };
const ftile = (b, off) => '<span class="ix-t' + (off ? ' off' : '') + '">' + b + '</span>';
const tiles = (b, n, off) => { let t = ''; for (let i = 0; i < n; i++) t += ftile(b, i < (off || 0)); return t; };
// One group: { b: base, n: tiles, lab: HTML under the brace, dots: true draws a strip too long to show in full }
function grpHTML(g) {
  const row = g.dots ? tiles(g.b, 3) + '<span class="ix-dots">…</span>' + ftile(g.b) : tiles(g.b, g.n);
  return '<span class="ix-g"><span class="ix-row">' + row + '</span><span class="ix-br"></span><span class="ix-lab">' + (g.lab || '') + '</span></span>';
}
const opHTML = t => '<span class="ix-op">' + t + '</span>';
// A still strip: groups with a × between them.
const stripPic = groups => '<div class="ix-strip">' + groups.map((g, i) => (i ? opHTML('×') : '') + grpHTML(g)).join('') + '</div>';
// A still division: top tiles over bottom tiles, with the first `cut` pairs cancelled.
const fracHTML = (b, top, bot, cut) => '<span class="ix-frac"><span class="ix-row">' + tiles(b, top, cut) + '</span><span class="ix-bar"></span><span class="ix-row">' + tiles(b, bot, cut) + '</span></span>';
const fracPic = (b, top, bot, cut, after) => '<div class="ix-strip">' + fracHTML(b, top, bot, cut) + (after || '') + '</div>';

// The message tree for card 1: each person passes the message to 2 new people. full draws step 3 as well.
function treeSvg(full) {
  const Y = [16, 58, 100, 142], X = (k, i) => 200 + (i - (Math.pow(2, k) - 1) / 2) * (208 / Math.pow(2, k));
  let lines = '', dots = '', text = '';
  const LEFT = ['Start', 'Step 1', 'Step 2', 'Step 3'];
  const RIGHT = ['1', '2', '2 × 2 = 4', full ? '2 × 2 × 2 = 8' : '2 × 2 × 2 = ?'];
  for (let k = 0; k < 4; k++) {
    text += '<text x="4" y="' + (Y[k] + 5) + '">' + LEFT[k] + '</text><text x="396" y="' + (Y[k] + 5) + '" text-anchor="end">' + RIGHT[k] + '</text>';
    for (let i = 0; i < Math.pow(2, k); i++) {
      if (k < 3 || full) dots += '<circle cx="' + X(k, i) + '" cy="' + Y[k] + '" r="7"/>';
      if (k === 3) continue;
      for (const c of [2 * i, 2 * i + 1]) {
        const f = k < 2 || full ? 1 : 0.45;      // step 3 is only hinted at until the card is answered
        lines += '<line x1="' + X(k, i) + '" y1="' + Y[k] + '" x2="' + (X(k, i) + (X(k + 1, c) - X(k, i)) * f) + '" y2="' + (Y[k] + (Y[k + 1] - Y[k]) * f) + '"/>';
      }
    }
  }
  return '<svg class="ix-tree" viewBox="0 0 400 158" role="img" aria-label="A tree. One person passes a message to 2 people, and each of them passes it to 2 more.' + (full ? ' 8 people get it at step 3.' : '') + '">' + lines + dots + text + '</svg>';
}

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="ix-wy"><div class="ix-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="ix-wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}

const P2 = ['Added indices', 'Subtracted indices', 'Multiplied indices'];
const WHOLE = 'Type a whole number in each box.';

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'A message is passed on. Each person who gets it sends it to 2 new people. How many people get it at step 3?',
  sub: 'Posts and rumours spread like this, which is why they can reach a whole school in a day.',
  why: () => whyBox(treeSvg(true), 21, [
    'Each person sends it to 2 new people, so every step multiplies by 2: 2, then ' + mx('2 × 2 = 4') + ', then ' + mx('2 × 2 × 2 = 8') + '.',
    'It is not ' + mx('2 + 2 + 2 = 6') + '. Keep going and it grows fast: at step 10, ten 2s multiplied make 1024 people.']),
  build(stage, ctl, ctx) {
    const pic = h('<div class="ix-treebox">' + treeSvg(false) + '</div>');
    stage.append(pic);
    const ans = makeAnswer(ctl, 'People at step 3', ctx);
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 6) return '6 is 2 + 2 + 2. A step doesn’t add 2 people: every person from the step before sends it to 2 more.';
        if (v === 4) return 'That is step 2. Each of those 4 people now sends it to 2 new people.';
        if (v === 16) return 'That is one step too far. Step 3 is the 4 people from step 2 each sending it to 2 new people.';
        if (v === 14 || v === 15) return 'That adds up everyone so far. Count only the people who get it at step 3.';
        if (v === 9) return '9 is 3 × 3. The number that is multiplied at every step is 2, and there are 3 steps.';
        return attempt < 2 ? '4 people got it at step 2. Each of them sends it to 2 new people.'
                           : 'Follow the pattern on the right of the picture: 2, then 2 × 2, then 2 × 2 × 2.';
      },
      win: () => '8. Every step multiplies by 2, so step 3 is ' + mx('2 × 2 × 2 = 8') + '. There is a short way to write ' + mx('2 × 2 × 2') + ': ' + mx('2^3') + '.',
      won() { ans.mark('good'); ans.lock(); pic.innerHTML = treeSvg(true); },
      solve() { ans.set(8); }
    };
  }
},

/* 2 */ {
  bridge: true,
  prompt: 'Writing ' + mx('2 × 2 × 2') + ' as ' + mx('2^3') + ' is called <b>index notation</b>. The 2 is the <b>base</b> and the 3 is the <b>index</b>.',
  sub: 'The base is the number being multiplied. The index counts how many of them are multiplied. Say “2 to the power of 3”.',
  show(stage) { stage.append(h(stripPic([{ b: 2, n: 3, lab: 'three 2s multiplied: ' + mx('2^3') }]))); }
},

/* 3 */ {
  prompt: 'Write ' + mx('5 × 5 × 5 × 5') + ' as a power.',
  sub: 'Each tile is one factor. Type the base in the big box and the index in the small box.',
  why: () => whyBox(stripPic([{ b: 5, n: 4, lab: mx('5^4') }]), 0, [
    'The base is the number being multiplied: 5. The index counts how many 5s are multiplied: 4.',
    mx('5^4 = 5 × 5 × 5 × 5 = 625') + '. Swapping them gives ' + mx('4^5 = 4 × 4 × 4 × 4 × 4 = 1024') + ', a different number.']),
  build(stage, ctl, ctx) {
    const strip = h(stripPic([{ b: 5, n: 4, lab: '' }]));
    stage.append(strip);
    const bl = makeBlanks(ctl, mx('5 × 5 × 5 × 5 = {}^{}'), ctx);
    return {
      check() {
        const [b, n] = bl.vals();
        if (isNaN(b) || isNaN(n)) { bl.mark('bad'); return WHOLE; }
        if (b === 5 && n === 4) return true;
        bl.mark('bad');
        if (b === 4 && n === 5) return mx('4^5') + ' would be five 4s multiplied. The base is the number on the tiles. The index counts the tiles.';
        if (b === 625 && n === 1) return '625 is the value. Write it as a power: the number on the tiles, with the number of tiles as the index.';
        if (b === 20 || n === 20) return '20 is 5 + 5 + 5 + 5. These 5s are multiplied, so count how many there are instead of adding them.';
        if (b === 5) return 'The base is right. The index counts the tiles on the strip.';
        if (n === 4) return 'The index is right. The base is the number shown on every tile.';
        return 'The base is the number on each tile. The index is how many tiles there are.';
      },
      win: () => mx('5 × 5 × 5 × 5 = 5^4') + '. The base 5 is the factor, and the index 4 counts how many 5s are multiplied.',
      won() { bl.mark('good'); bl.lock(); $('.ix-lab', strip).innerHTML = mx('5^4'); },
      solve() { bl.set([5, 4]); }
    };
  }
},

/* 4 */ {
  prompt: 'Build ' + mx('2^3 × 2^4') + ' on the strip.',
  sub: 'Drag the 2 tile into a group, or tap + in the group. Tap a tile on the strip to take it off.',
  why: () => whyBox(stripPic([{ b: 2, n: 3, lab: mx('2^3') }, { b: 2, n: 4, lab: mx('2^4') }]), 0, [
    mx('2^3') + ' means three 2s multiplied: ' + mx('2 × 2 × 2 = 8') + '. ' + mx('2^4') + ' means four 2s multiplied: ' + mx('2 × 2 × 2 × 2 = 16') + '.',
    'So ' + mx('2^3 × 2^4') + ' is ' + mx('8 × 16 = 128') + '.']),
  then: {
    prompt: 'Multiplying joins the two groups into one strip. Write ' + mx('2^3 × 2^4') + ' as one power.',
    reset: false,
    why: () => whyBox(stripPic([{ b: 2, n: 7, lab: mx('2^7') }]), 0, [
      '3 twos joined to 4 twos make ' + mx('3 + 4 = 7') + ' twos, so ' + mx('2^3 × 2^4 = 2^7') + '.',
      'Check: ' + mx('2^7 = 128') + ', the same as ' + mx('8 × 16') + '. ' + mx('2^12') + ' is 4096 and ' + mx('4^7') + ' is 16 384, so neither of those can be right.']),
    build(stage, ctl, ctx, p1) {
      p1.join();
      const bl = makeBlanks(ctl, mx('2^3 × 2^4 = {}^{}'), ctx);
      return {
        check() {
          const [b, n] = bl.vals();
          if (isNaN(b) || isNaN(n)) { bl.mark('bad'); return WHOLE; }
          if (b === 2 && n === 7) return true;
          bl.mark('bad');
          if (b === 4 && n === 12) return 'Look at the joined strip. Every tile still shows 2, and there are not 12 of them. Count the tiles.';
          if (n === 12) return '12 is 3 × 4. But look at the joined strip: are there 12 twos on it? Count the tiles.';
          if (b === 4 && n === 7) return 'The index is right. But 4 is 2 × 2, and no tile shows 4. Joining two strips doesn’t change the number on any tile.';
          if (b === 128 && n === 1) return '128 is the value. Write it as a power of the number on the tiles.';
          if (b === 2) return 'The base is right. The index counts the 2s on the joined strip.';
          if (n === 7) return 'The index is right. The base is the number shown on every tile.';
          return 'The base is the number on each tile. The index is how many tiles the joined strip has.';
        },
        win: () => mx('2^3 × 2^4 = 2^7') + '. Three 2s joined to four 2s make seven 2s. The base stays 2, and the index is ' + mx('3 + 4') + '.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([2, 7]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const MAX = 6, n = [0, 0];
    let cur = 0, locked = false, joined = false, lab = '', refocus = false;
    const strip = h('<div class="ix-strip"></div>');
    stage.append(strip);
    const tray = h('<div class="tiles"><button type="button" class="tile num" aria-label="A factor of 2. Tap to add it to the chosen group, or drag it into a group.">2</button></div>');
    ctl.append(tray);
    function add(g) {
      if (locked || n[g] >= MAX) return;
      n[g]++; cur = g; draw(); ctx.touch(true);
    }
    function draw() {
      strip.replaceChildren();
      if (joined) { strip.append(h(grpHTML({ b: 2, n: 7, lab }))); return; }
      [0, 1].forEach(g => {
        if (g) strip.append(h(opHTML('×')));
        const z = h('<div class="ix-zone' + (cur === g && !locked ? ' sel' : '') + '" data-drop="g' + g + '"><div class="ix-row"></div><div class="ix-lab"></div></div>');
        const row = $('.ix-row', z);
        for (let i = 0; i < n[g]; i++) {
          const b = h('<button type="button" class="ix-t" aria-label="2, tap to take it off">2</button>');
          b.onclick = e => { e.stopPropagation(); if (locked) return; n[g]--; cur = g; refocus = true; draw(); ctx.touch(n[0] + n[1] > 0); };
          b.disabled = locked;
          row.append(b);
        }
        if (!locked && n[g] < MAX) {
          const a = h('<button type="button" class="ix-add" aria-label="Add a 2 to the ' + (g ? 'second' : 'first') + ' group">+</button>');
          a.onclick = e => { e.stopPropagation(); refocus = true; add(g); };
          row.append(a);
        }
        $('.ix-lab', z).innerHTML = n[g] ? mx('2^' + n[g]) : '<small>no 2s yet</small>';
        z.onclick = () => { if (locked) return; cur = g; draw(); };
        strip.append(z);
      });
      if (refocus) { refocus = false; const a = strip.querySelector('[data-drop="g' + cur + '"] .ix-add') || strip.querySelector('[data-drop="g' + cur + '"] .ix-t'); if (a) a.focus({ preventScroll: true }); }
    }
    const src = $('button', tray);
    src.onclick = () => add(cur);
    draggable(src, { accept: ['g0', 'g1'], onDrop: t => add(+t.getAttribute('data-drop')[1]) });
    draw();
    return {
      check() {
        if (n[0] === 3 && n[1] === 4) return true;
        if (n[0] === 4 && n[1] === 3) return 'Your strip shows ' + mx('2^4 × 2^3') + '. That has the same value, but the groups are the other way round.';
        if (!n[0] || !n[1]) return 'One group is still empty. ' + mx('2^3 × 2^4') + ' is two groups of 2s, multiplied together.';
        const g = n[0] !== 3 ? 0 : 1;
        return 'The ' + (g ? 'second' : 'first') + ' group shows ' + mx('2^' + n[g]) + '. The index counts the 2s in the group, so make it show ' + mx('2^' + [3, 4][g]) + '.';
      },
      win: () => 'The first group is three 2s multiplied and the second is four 2s multiplied. The × between them means the groups are multiplied too.',
      won() { locked = true; src.disabled = true; draw(); },
      solve() { n[0] = 3; n[1] = 4; draw(); },
      recap: () => 'The strip shows ' + mx('2^3 × 2^4') + '.',
      // Part 2: the two groups join into one strip; settle() writes its power underneath once it is answered.
      join() { joined = true; lab = 'How many 2s?'; tray.remove(); draw(); },
      settle() { lab = '7 twos: ' + mx('2^7'); draw(); }
    };
  }
},

/* 5 */ {
  prompt: 'Two students worked out ' + mx('2^3 × 2^4') + ' and neither got ' + mx('2^7') + '. What did each one do?',
  why: () => whyBox(stripPic([{ b: 2, n: 7, lab: '7 twos: ' + mx('2^7') }]), 0, [
    mx('2^12') + ' needs twelve 2s. The strip has ' + mx('3 + 4 = 7') + ', because joining adds the counts. ' + mx('3 × 4') + ' multiplies the indices.',
    mx('4^7') + ' needs seven 4s, but every tile is still a 2. Values: ' + mx('2^7 = 128') + ', ' + mx('2^12 = 4096') + ' and ' + mx('4^7') + ' is 16 384.']),
  build(stage, ctl, ctx) {
    stage.append(h(stripPic([{ b: 2, n: 3, lab: mx('2^3') }, { b: 2, n: 4, lab: mx('2^4') }])));
    const pk = makePick(ctl, [
      { lab: 'Mia wrote ' + mx('2^12') + '.', ans: 1, why: [
        '3 + 4 is 7, not 12. What could Mia have done with 3 and 4 to get 12?', '',
        'Mia’s base is still 2. Look at her index: what could she have done with 3 and 4 to get 12?'] },
      { lab: 'Jack wrote ' + mx('4^7') + '.', ans: 2, why: [
        'Jack did add the indices, and his 7 is right. His mistake is the 4. Where could a 4 come from?',
        '3 × 4 is 12, but Jack’s index is 7. Look at his base instead: where could a 4 come from?', ''] }
    ], ['Added indices', 'Multiplied indices', 'Multiplied bases'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Mia multiplied the indices, but the strip has 7 twos, not 12. Jack multiplied the bases, but every tile is still a 2. Joining strips changes how many tiles there are and nothing else.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 6 */ {
  bridge: true,
  prompt: 'When the bases are the same, multiplying <b>adds the indices</b>.',
  sub: 'You joined 3 twos to 4 twos and counted 7 twos: ' + mx('2^3 × 2^4 = 2^(3 + 4) = 2^7') + '. The base stays 2.',
  show(stage) { stage.append(h(stripPic([{ b: 2, n: 3, lab: mx('2^3') }, { b: 2, n: 4, lab: mx('2^4') }])), h(stripPic([{ b: 2, n: 7, lab: mx('2^(3 + 4) = 2^7') }]))); }
},

/* 7 */ {
  prompt: 'This strip shows ' + mx('7^5 ÷ 7^2') + ', with the 7s you divide by under the line. Cancel every pair you can.',
  sub: 'A 7 on top divided by a 7 underneath is 1, so the pair cancels. Tap a 7 that has a partner to cancel the pair.',
  why: () => whyBox(fracPic(7, 5, 2, 2), 0, [
    'The line means divide. ' + mx('7 ÷ 7 = 1') + ', and multiplying by 1 changes nothing, so a 7 on top cancels with a 7 underneath.',
    'There are two 7s underneath, so two pairs cancel.']),
  then: {
    prompt: 'Write what is left as one power.',
    reset: false,
    why: () => whyBox(fracPic(7, 5, 2, 2), 0, [
      'Dividing by ' + mx('7^2') + ' cancels 2 of the five 7s. ' + mx('5 − 2 = 3') + ' are left, so ' + mx('7^5 ÷ 7^2 = 7^3') + '.',
      'Check: ' + mx('7^5') + ' is 16 807 and ' + mx('7^2') + ' is 49. ' + mx('16 807 ÷ 49 = 343') + ', and ' + mx('7 × 7 × 7 = 343') + '.']),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('7^5 ÷ 7^2 = {}^{}'), ctx);
      return {
        check() {
          const [b, n] = bl.vals();
          if (isNaN(b) || isNaN(n)) { bl.mark('bad'); return WHOLE; }
          if (b === 7 && n === 3) return true;
          bl.mark('bad');
          if (n === 7) return '7 is 5 + 2. Adding is for joining strips. Dividing cancelled some 7s, so count the 7s that are not crossed out.';
          if (n === 10) return '10 is 5 × 2. Dividing cancelled some of the 7s. Count the ones that are not crossed out.';
          if (b === 1) return 'Each cancelled pair made 1, but the tiles that are left still show 7. The base is the number on those tiles.';
          if (n === 2 && b === 7) return '2 is how many 7s were cancelled. The answer is what is left on top.';
          if (b === 343 && n === 1) return '343 is the value. Write it as a power of the number on the tiles.';
          if (b === 7) return 'The base is right. The index counts the 7s that are not crossed out.';
          if (n === 3) return 'The index is right. The base is the number on the tiles that are left.';
          return 'Look at the tiles that are not crossed out. The base is the number on them, and the index is how many there are.';
        },
        win: () => mx('7^5 ÷ 7^2 = 7^3') + '. Two of the five 7s cancelled, so ' + mx('5 − 2 = 3') + ' are left. The base stays 7.',
        won() { bl.mark('good'); bl.lock(); p1.settle(); },
        solve() { bl.set([7, 3]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const cut = [false, false];
    let locked = false;
    const wrap = h('<div class="ix-strip"><span class="ix-divl">' + mx('7^5 ÷ 7^2') + ' =</span><span class="ix-frac"></span></div>');
    const live = h('<div class="live"></div>');
    stage.append(wrap, live);
    const frac = $('.ix-frac', wrap);
    function draw(focus) {
      const row = top => '<span class="ix-row">' + [0, 1, 2, 3, 4].slice(0, top ? 5 : 2).map(i => i < 2
        ? '<button type="button" class="ix-t' + (cut[i] ? ' off' : '') + '" data-i="' + i + '" data-r="' + (top ? 't' : 'b') + '"' + (locked ? ' disabled' : '') + ' aria-label="7 ' + (top ? 'on top' : 'underneath') + ', pair ' + (i + 1) + (cut[i] ? ', cancelled. Tap to put it back.' : '. Tap to cancel the pair.') + '">7</button>'
        : ftile(7)).join('') + '</span>';
      frac.innerHTML = row(true) + '<span class="ix-bar"></span>' + row(false);
      if (focus) { const b = frac.querySelector('[data-r="' + focus[0] + '"][data-i="' + focus[1] + '"]'); if (b) b.focus({ preventScroll: true }); }
    }
    const note = () => { live.innerHTML = '<span class="lab">Pairs cancelled</span>' + cut.filter(Boolean).length; };
    frac.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked) return;
      const i = +b.getAttribute('data-i');
      cut[i] = !cut[i];
      draw([b.getAttribute('data-r'), i]); note(); ctx.touch(true);
    });
    draw(); note();
    return {
      check() {
        const k = cut.filter(Boolean).length;
        if (k === 2) return true;
        return k === 0 ? 'Nothing is cancelled yet. A 7 on top and the 7 under it make 7 ÷ 7, which is 1.'
                       : 'There is still a 7 under the line. It can cancel with the 7 above it, because 7 ÷ 7 is 1.';
      },
      win: () => 'Each pair is ' + mx('7 ÷ 7 = 1') + ', so cancelling it doesn’t change the value. Nothing is left under the line.',
      won() { locked = true; draw(); },
      solve() { cut[0] = cut[1] = true; draw(); note(); },
      recap: () => 'Two pairs of 7s cancel in ' + mx('7^5 ÷ 7^2') + '.',
      settle() { live.innerHTML = '3 sevens left: ' + mx('7^3'); }
    };
  }
},

/* 8 */ {
  prompt: 'Write ' + mx('(5^2)^3') + ' as one power of 5.',
  sub: 'The strip starts with one ' + mx('5^2') + '. Add groups to help you.',
  why: () => whyBox(stripPic([0, 1, 2].map(() => ({ b: 5, n: 2, lab: mx('5^2') }))), 0, [
    mx('(5^2)^3') + ' means ' + mx('5^2 × 5^2 × 5^2') + ': 3 groups with two 5s in each. ' + mx('3 × 2 = 6') + ' fives, so ' + mx('5^6') + '.',
    mx('5^5') + ' would be ' + mx('5^2 × 5^3') + ', a group of two and a group of three. Check: ' + mx('25 × 25 × 25') + ' is 15 625, which is ' + mx('5^6') + '. ' + mx('5^5') + ' is only 3125.']),
  build(stage, ctl, ctx) {
    let k = 1, locked = false;
    const strip = h('<div class="ix-strip"></div>'), live = h('<div class="live"></div>');
    stage.append(strip, live);
    const tray = h('<div class="tray"><button type="button" class="ix-btn">− Remove a group</button><button type="button" class="ix-btn">+ Add a group of ' + mx('5^2') + '</button></div>');
    ctl.append(tray);
    const [less, more] = tray.querySelectorAll('button');
    function draw() {
      strip.innerHTML = Array.from({ length: k }, (_, i) => (i ? opHTML('×') : '') + grpHTML({ b: 5, n: 2, lab: mx('5^2') })).join('');
      live.innerHTML = '<span class="lab">Your strip shows</span>' + mx(k === 1 ? '5^2' : '(5^2)^' + k);
      less.disabled = locked || k <= 1; more.disabled = locked || k >= 6;
    }
    less.onclick = () => { if (k > 1) { k--; draw(); } };
    more.onclick = () => { if (k < 6) { k++; draw(); } };
    const bl = makeBlanks(ctl, mx('(5^2)^3 = 5^{}'), ctx);
    draw();
    return {
      check() {
        const n = bl.vals()[0];
        if (n === 6) return true;
        bl.mark('bad');
        if (isNaN(n)) return 'Type a whole number in the box.';
        const fix = k === 3 ? ' Count the 5s on your strip.' : ' Make your strip show ' + mx('(5^2)^3') + ', then count the 5s.';
        if (n === 5) return '5 is 2 + 3. That would be ' + mx('5^2 × 5^3') + ': a group of two 5s and a group of three. Here the 3 says how many groups of ' + mx('5^2') + ' there are.' + fix;
        if (n === 8) return '8 is 2 × 2 × 2. The 2 is how many 5s are in each group, and the 3 is how many groups there are.' + fix;
        if (n === 9) return '9 is 3 × 3. The 2 is how many 5s are in each group, and the 3 is how many groups there are.' + fix;
        if (n === 23) return 'The 2 and the 3 are two separate indices, not the number 23.' + fix;
        if (k !== 3) return 'Your strip shows ' + mx(k === 1 ? '5^2' : '(5^2)^' + k) + '. The index outside the brackets says how many groups of ' + mx('5^2') + ' are multiplied.' + fix;
        return 'Your strip is right: 3 groups with two 5s in each. Count every 5 on it.';
      },
      win: () => mx('(5^2)^3 = 5^6') + '. Three groups of two 5s is ' + mx('3 × 2 = 6') + ' fives. It is not ' + mx('5^5') + ': the groups repeat, so the indices multiply.',
      won() { locked = true; k = 3; draw(); bl.mark('good'); bl.lock(); },
      solve() { k = 3; draw(); bl.set([6]); }
    };
  }
},

/* 9 */ {
  bridge: true,
  prompt: 'Dividing <b>subtracts the indices</b>. A power of a power <b>multiplies the indices</b>.',
  sub: 'Pairs cancel: ' + mx('7^5 ÷ 7^2 = 7^(5 − 2) = 7^3') + '. Groups repeat: ' + mx('(5^2)^3 = 5^(2 × 3) = 5^6') + '. The base never changes.',
  show(stage) {
    stage.append(h('<div class="ix-two">' + fracPic(7, 5, 2, 2) + stripPic([0, 1, 2].map(() => ({ b: 5, n: 2, lab: mx('5^2') }))) + '</div>'));
  }
},

/* 10 */ {
  prompt: 'Which of these can be written as one power using an index law?',
  sub: 'Drag each card into a box, or tap it and then tap a box.',
  why: () => whyBox(stripPic([{ b: 2, n: 3, lab: mx('2^3') }, { b: 3, n: 2, lab: mx('3^2') }]), 0, [
    'With the same base, strips join or cancel: ' + mx('2^3 × 2^5 = 2^8') + ', ' + mx('3^4 ÷ 3^1 = 3^3') + ' and ' + mx('(3^2)^4 = 3^8') + '.',
    mx('2^3 × 3^2') + ' is three 2s and two 3s, so it is not a strip of one number. ' + mx('2^4 + 2^3') + ' is ' + mx('16 + 8 = 24') + ': the laws are for multiplying and dividing, not adding.']),
  build: sorter({
    items: [
      { e: '2^3 × 2^5', say: '2 to the power 3, times 2 to the power 5', bin: 'yes', why: 'In ' + mx('2^3 × 2^5') + ' both powers have base 2, so the two strips of 2s can join.' },
      { e: '2^3 × 3^2', say: '2 to the power 3, times 3 to the power 2', bin: 'no', why: 'Look at the bases in ' + mx('2^3 × 3^2') + '. A strip of 2s joined to a strip of 3s is not a strip of one number.' },
      { e: '3^4 ÷ 3', say: '3 to the power 4, divided by 3', bin: 'yes', why: 'In ' + mx('3^4 ÷ 3') + ', the 3 on its own is one factor of 3. It can cancel with one of the 3s in ' + mx('3^4') + '.' },
      { e: '2^4 + 2^3', say: '2 to the power 4, plus 2 to the power 3', bin: 'no', why: 'In ' + mx('2^4 + 2^3') + ' the powers are added. Adding doesn’t join the strips or cancel tiles.' },
      { e: '(3^2)^4', say: '3 to the power 2, all to the power 4', bin: 'yes', why: mx('(3^2)^4') + ' is 4 groups of two 3s. Every tile is a 3, so it is one strip.' }
    ],
    bins: [['yes', 'One power'], ['no', 'Not one power']],
    win: () => mx('2^3 × 2^5 = 2^8') + ', ' + mx('3^4 ÷ 3 = 3^3') + ' and ' + mx('(3^2)^4 = 3^8') + '. The laws need the same base, and they work for multiplying and dividing, never for adding.'
  })
},

/* 11 */ {
  prompt: 'Choose every expression that equals ' + mx('5^6') + '.',
  sub: 'More than one is right.',
  why: () => whyBox(stripPic([{ b: 5, n: 4, lab: mx('5^4') }, { b: 5, n: 2, lab: mx('5^2') }]), 0, [
    mx('5^4 × 5^2') + ' joins 4 fives and 2 fives: 6 fives. ' + mx('(5^3)^2') + ' is 2 groups of three 5s: 6 fives again.',
    mx('5^2 × 5^3') + ' is only ' + mx('2 + 3 = 5') + ' fives. ' + mx('5^12 ÷ 5^2') + ' cancels 2 of the twelve 5s, leaving 10.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('5^2 × 5^3'), mx('5^4 × 5^2'), mx('5^12 ÷ 5^2'), mx('(5^3)^2')], ctx, true);
    $('.choices', ctl).classList.add('four');
    return {
      check() {
        const s = ch.sel();
        if (s.includes(0)) { ch.mark(0, 'bad'); return mx('5^2 × 5^3') + ' joins 2 fives to 3 fives. How many fives is that? 2 × 3 would be for a power of a power.'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return mx('5^12 ÷ 5^2') + ' cancels 2 of the twelve 5s. 12 ÷ 2 divides the indices, which no law does.'; }
        if (!s.includes(1)) return 'There is another one. Look for two strips of 5s that join to make 6 fives.';
        if (!s.includes(3)) return 'There is another one. Look for groups of 5s that repeat to make 6 fives.';
        return true;
      },
      win: () => mx('5^4 × 5^2') + ' adds the indices: ' + mx('4 + 2 = 6') + '. ' + mx('(5^3)^2') + ' multiplies them: ' + mx('3 × 2 = 6') + '. The other two are ' + mx('5^5') + ' and ' + mx('5^10') + '.',
      won() { ch.mark(1, 'good'); ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([1, 3]); }
    };
  }
},

/* 12 */ {
  prompt: 'Write ' + mx('10^20 × 10^15') + ' as one power of 10.',
  sub: 'These strips are too long to draw, so the picture skips most of the tiles.',
  why: () => whyBox(stripPic([{ b: 10, dots: 1, lab: '20 tens' }, { b: 10, dots: 1, lab: '15 tens' }]), 0, [
    'You don’t need to see the tiles. A strip of 20 tens joined to a strip of 15 tens has ' + mx('20 + 15 = 35') + ' tens: ' + mx('10^35') + '.',
    mx('10^35') + ' is 1 followed by 35 zeros. ' + mx('10^300') + ' would have 300 zeros, far too many.']),
  build(stage, ctl, ctx) {
    stage.append(h(stripPic([{ b: 10, dots: 1, lab: mx('10^20') }, { b: 10, dots: 1, lab: mx('10^15') }])));
    const bl = makeBlanks(ctl, mx('10^20 × 10^15 = 10^{}'), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === 35) return true;
        bl.mark('bad');
        if (isNaN(n)) return 'Type a whole number in the box.';
        if (n === 300) return '300 is 20 × 15. Picture the strips: 20 tens joined to 15 tens. Is the joined strip 300 tiles long?';
        if (n === 5) return '5 is 20 − 15. Subtracting is for dividing, when tiles cancel. Here two strips join.';
        return 'One strip has 20 tens and the other has 15 tens. Multiplying joins them. How many tens are on the joined strip?';
      },
      win: () => mx('10^20 × 10^15 = 10^35') + '. 20 tens joined to 15 tens is 35 tens. The law does the counting when the strip is too long to draw.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([35]); }
    };
  }
},

/* 13 */ {
  prompt: 'Write ' + mx('3^6 ÷ 3^2 × 3^3') + ' as one power of 3.',
  sub: 'Work from left to right.',
  why: () => whyBox(fracPic(3, 6, 2, 2, opHTML('×') + grpHTML({ b: 3, n: 3, lab: mx('3^3') })), 0, [
    'First ' + mx('3^6 ÷ 3^2') + ': 2 of the six 3s cancel, leaving ' + mx('3^4') + '. Then ' + mx('3^4 × 3^3') + ': 4 threes join 3 threes to make ' + mx('3^7') + '.',
    'Check: ' + mx('729 ÷ 9 = 81') + ', and ' + mx('81 × 27 = 2187') + ', which is ' + mx('3^7') + '.']),
  then: {
    prompt: 'What happened to the indices at each step?',
    reset: false,
    why: () => whyBox(fracPic(3, 6, 2, 2, opHTML('×') + grpHTML({ b: 3, n: 3, lab: mx('3^3') })), 0, [
      'Step 1 divides, so pairs cancel and the indices are subtracted: ' + mx('6 − 2 = 4') + '.',
      'Step 2 multiplies, so the strips join and the indices are added: ' + mx('4 + 3 = 7') + '.']),
    build(stage, ctl, ctx, p1) {
      p1.steps();
      const pk = makePick(ctl, [
        { lab: 'Step 1: ' + mx('3^6 ÷ 3^2 = 3^4'), ans: 1, why: [
          '6 + 2 is 8, but step 1 gave ' + mx('3^4') + '. What do you do with 6 and 2 to get 4?', '',
          '6 × 2 is 12, but step 1 gave ' + mx('3^4') + '. What do you do with 6 and 2 to get 4?'] },
        { lab: 'Step 2: ' + mx('3^4 × 3^3 = 3^7'), ans: 0, why: ['',
          '4 − 3 is 1, but step 2 gave ' + mx('3^7') + '. What do you do with 4 and 3 to get 7?',
          '4 × 3 is 12, but step 2 gave ' + mx('3^7') + '. The powers are multiplied, but what happens to the indices 4 and 3?'] }
      ], P2, ctx);
      return {
        check() { return pk.judge(); },
        win: () => 'Dividing subtracted the indices, ' + mx('6 − 2 = 4') + ', and multiplying added them, ' + mx('4 + 3 = 7') + '. Each step used one law.',
        won() { pk.won(); },
        solve() { pk.solve(); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const live = h('<div class="live ix-big">' + mx('3^6 ÷ 3^2 × 3^3') + '</div>');
    stage.append(live);
    const bl = makeBlanks(ctl, mx('3^6 ÷ 3^2 × 3^3 = 3^{}'), ctx);
    return {
      check() {
        const n = bl.vals()[0];
        if (n === 7) return true;
        bl.mark('bad');
        if (isNaN(n)) return 'Type a whole number in the box.';
        if (n === 4) return 'That is ' + mx('3^6 ÷ 3^2') + ', the first step. The result is still multiplied by ' + mx('3^3') + '.';
        if (n === 1) return 'It looks like you multiplied ' + mx('3^2 × 3^3') + ' first. Work from left to right: do the division first, then multiply the result by ' + mx('3^3') + '.';
        if (n === 11) return '11 is 6 + 2 + 3. The first step is a division. What does dividing do to the indices?';
        if (n === 12) return 'The first step is right. In the second step the powers are multiplied, so the strips join. That doesn’t multiply the indices.';
        if (n === 9) return '9 is 6 ÷ 2 × 3. The indices count tiles: dividing cancels tiles and multiplying joins strips.';
        if (n === 36) return '36 is 6 × 2 × 3. The indices count tiles: dividing cancels tiles and multiplying joins strips.';
        if (n === 5) return 'Check each step. Dividing by ' + mx('3^2') + ' cancels 2 threes. Multiplying by ' + mx('3^3') + ' joins 3 more on.';
        return 'Do it in two steps. First ' + mx('3^6 ÷ 3^2') + ' as one power, then multiply that by ' + mx('3^3') + '.';
      },
      win: () => mx('3^6 ÷ 3^2 × 3^3 = 3^7') + '. Six 3s, cancel two, then join three more.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([7]); },
      recap: () => mx('3^6 ÷ 3^2 × 3^3 = 3^7'),
      // Part 2: the stage shows the two steps the student is asked about.
      steps() { live.classList.remove('ix-big'); live.innerHTML = mx('3^6 ÷ 3^2 × 3^3') + ' ' + mx('= 3^4 × 3^3') + ' ' + mx('= 3^7'); }
    };
  }
},

/* 14 */ {
  prompt: 'Three students simplify ' + mx('(2^3)^2') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stripPic([0, 1].map(() => ({ b: 2, n: 3, lab: mx('2^3') }))), 0, [
    mx('(2^3)^2') + ' means ' + mx('2^3 × 2^3') + ': 2 groups of three 2s. That is ' + mx('2 × 3 = 6') + ' twos, so ' + mx('2^6') + '.',
    'Check the values: ' + mx('2^3 = 8') + ' and ' + mx('8 × 8 = 64') + '. ' + mx('2^6') + ' is 64, but ' + mx('2^5') + ' is 32 and ' + mx('2^9') + ' is 512.']),
  build: claimsCard([
    { who: 'Lena', say: '“I got ' + mx('2^5') + ', because 3 + 2 = 5.”', agree: false,
      hint: mx('(2^3)^2') + ' means ' + mx('2^3 × 2^3') + '. How many 2s is that altogether?',
      why: 'Adding 3 + 2 is for ' + mx('2^3 × 2^2') + '. Here there are 2 groups of three 2s.' },
    { who: 'Omar', say: '“I got ' + mx('2^6') + '. It is ' + mx('2^3 × 2^3') + ', which is two groups of three 2s.”', agree: true,
      hint: 'Work out the values. ' + mx('2^3') + ' is 8, so ' + mx('(2^3)^2') + ' is 8 × 8. What is ' + mx('2^6') + '?',
      why: 'Right. Two groups of three 2s is six 2s, and ' + mx('8 × 8 = 64 = 2^6') + '.' },
    { who: 'Priya', say: '“I got ' + mx('2^9') + ', because ' + mx('3^2') + ' is 9.”', agree: false,
      hint: 'The 2 outside the brackets says how many groups of ' + mx('2^3') + ' there are. Does it square the 3?',
      why: mx('3^2') + ' treats the index 3 as a base. Two groups of three is ' + mx('2 × 3 = 6') + ', not ' + mx('3 × 3') + '.' }
  ], () => 'Omar has it. Lena added the indices, which is the law for multiplying two powers. Priya squared the index. A power of a power multiplies the indices: ' + mx('3 × 2 = 6') + '.')
},

/* 15 */ {
  prompt: 'Work out ' + mx('(4^2)^3 ÷ 4^5') + '. Give your answer as a whole number.',
  why: () => whyBox(fracPic(4, 6, 5, 5), 0, [
    mx('(4^2)^3') + ' is 3 groups of two 4s: ' + mx('4^6') + '. Dividing by ' + mx('4^5') + ' cancels 5 of the six 4s.',
    'One 4 is left: ' + mx('4^(6 − 5) = 4^1') + ', which is 4. Check: ' + mx('4096 ÷ 1024 = 4') + '.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, mx('(4^2)^3 ÷ 4^5') + ' =', ctx);
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 1) return 'Check the top first: ' + mx('(4^2)^3') + ' is 3 groups of two 4s. After 5 of them cancel, give the value of what is left, not its index.';
        if (v === 0) return mx('(4^2)^3') + ' is 3 groups of two 4s, so its index is not 2 + 3. Count the 4s in three groups of two.';
        if (v === 6) return '6 is the index of the top: ' + mx('(4^2)^3 = 4^6') + '. Now divide by ' + mx('4^5') + ' and give the value.';
        if (v === 16) return '16 is ' + mx('4^2') + '. Count again: how many 4s are in ' + mx('(4^2)^3') + ', and how many does dividing by ' + mx('4^5') + ' cancel?';
        if (v === 4096) return 'That is ' + mx('(4^2)^3') + ' on its own. It still has to be divided by ' + mx('4^5') + '.';
        if (v === 1024) return 'That is ' + mx('4^5') + ', the part you divide by. Start with ' + mx('(4^2)^3') + ' as one power of 4.';
        return attempt < 2 ? 'Do it in two steps. Write ' + mx('(4^2)^3') + ' as one power of 4, then divide by ' + mx('4^5') + '.'
                           : 'Three groups of two 4s on top, five 4s underneath. Cancel the pairs and see what is left.';
      },
      win: () => '4. ' + mx('(4^2)^3 = 4^6') + ', and ' + mx('4^6 ÷ 4^5 = 4^1') + '. One factor of 4 is just 4.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(4); }
    };
  }
},

/* 16 */ {
  prompt: 'Three students explain why ' + mx('6^2 × 6^5 = 6^7') + '. Whose explanation shows why it works?',
  why: () => whyBox(stripPic([{ b: 6, n: 2, lab: mx('6^2') }, { b: 6, n: 5, lab: mx('6^5') }]), 0, [
    'An index counts factors. ' + mx('6^2') + ' is 2 sixes and ' + mx('6^5') + ' is 5 sixes, so their product is ' + mx('2 + 5 = 7') + ' sixes multiplied.',
    'Every index law comes from counting factors: joining strips adds, cancelling pairs subtracts, and repeating a group multiplies.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      '<b>Ava:</b> “When you multiply powers you add the indices. That is the rule.”',
      '<b>Ben:</b> “' + mx('6^2') + ' is 2 sixes multiplied and ' + mx('6^5') + ' is 5 sixes multiplied. Together that is 7 sixes multiplied.”',
      '<b>Cam:</b> “Multiplying makes numbers bigger, so the index has to go up, and 2 + 5 = 7.”'
    ], ctx);
    $('.choices', ctl).classList.add('ix-one');
    const why = [
      'Ava states the rule, but a rule is not a reason. Which explanation says what the indices are counting?', '',
      'Cam gets 7, but “bigger” doesn’t say why the index is exactly 7 and not 10. Which explanation counts the factors?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ben’s. The index counts factors, so joining 2 sixes and 5 sixes gives 7 sixes. That is why the indices are added, and why the bases must match.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
}
];

const SECTIONS = [[0, 'Repeated factors'], [3, 'Multiplying'], [6, 'Dividing and powers of powers'], [9, 'Which law?'], [13, 'Check the working'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The index laws come from counting factors.';
  subEl.hidden = false; subEl.textContent = 'They work when the bases are the same. Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const t = (b, n) => '<span class="tile num still">' + b + '</span>'.repeat(n);
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + t(2, 3) + '</span><span>An index counts repeated factors: ' + mx('2 × 2 × 2 = 2^3') + '. The base is 2 and the index is 3.</span></li>' +
    '<li><span class="art">' + t(2, 2) + ' ' + t(2, 1) + '</span><span>Multiplying joins the strips, so add the indices: ' + mx('2^3 × 2^4 = 2^7') + '. Not ' + mx('2^12') + ', and not ' + mx('4^7') + '.</span></li>' +
    '<li><span class="art">' + t(7, 3) + '</span><span>Dividing cancels pairs, so subtract the indices: ' + mx('7^5 ÷ 7^2 = 7^3') + '.</span></li>' +
    '<li><span class="art">' + t(5, 2) + '</span><span>A power of a power repeats a group, so multiply the indices: ' + mx('(5^2)^3 = 5^6') + '.</span></li></ul>'));
}
