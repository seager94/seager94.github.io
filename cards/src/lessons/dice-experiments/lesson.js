/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "24 − 18 = 6" -> maths markup. Single lower-case letters become variables.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v">' + t + '</i>' : t).join(' ') + '</span>';
}
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const val = x => typeof x === 'function' ? x() : x;
const nf = n => Number(n).toLocaleString('en-AU');
const DIGITS = 'Type a whole number, using digits only.';
function shuffled(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// A stacked fraction. data-say is what the speaker button reads.
const ORD = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 8: 'eighth', 10: 'tenth' };
const sayFr = (a, b) => ORD[b] && a > 0 && a < b ? (a === 1 ? 'one ' + ORD[b] : a + ' ' + ORD[b] + 's') : a + ' over ' + b;
const fr = (a, b) => '<span class="dx-fr" data-say="' + sayFr(a, b) + '"><span>' + nf(a) + '</span><span>' + nf(b) + '</span></span>';
const svgFr = (x, y, a, b) => '<g class="dx-sfr"><text x="' + x + '" y="' + y + '" text-anchor="middle">' + a + '</text><line x1="' + (x - 7) + '" y1="' + (y + 4) + '" x2="' + (x + 7) + '" y2="' + (y + 4) + '"/><text x="' + x + '" y="' + (y + 18) + '" text-anchor="middle">' + b + '</text></g>';
const SIXTH = fr(1, 6);

/* ---------- this student's data (kept in the browser, like the frame's progress) ---------- */
const DKEY = 'card-lesson:' + LESSON.slug + ':v' + LESSON.version + ':data';
// r1, r2: the two sets of 30 rolls. sim: the computer's 100, 1,000 and 10,000 rolls. w: wrong tries per card. brk: when the break ends.
const freshD = () => ({ r1: [], r2: [], sim: {}, w: {}, brk: 0 });
let D = freshD();
try { const d = JSON.parse(localStorage.getItem(DKEY)); if (d && Array.isArray(d.r1) && Array.isArray(d.r2)) D = Object.assign(freshD(), d); } catch (_) {}
const saveD = () => { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch (_) {} };
const resetD = () => { D = freshD(); saveD(); };
$('#restart').addEventListener('click', resetD);
$('#again').addEventListener('click', resetD);

const rollDie = () => 1 + Math.floor(Math.random() * 6);
const countsOf = r => [1, 2, 3, 4, 5, 6].map(f => r.filter(x => x === f).length);
// A card that needs rolls the student has not made (only when cards are opened out of order) gets them rolled for it.
function fill30(r) { let ch = false; while (r.length < 30) { r.push(rollDie()); ch = true; } if (ch) saveD(); return countsOf(r); }
const own30 = () => fill30(D.r1), own60 = () => fill30(D.r2);

// N rolls: the count of sixes, the running fraction of sixes (sampled for the graph), and whether the line moves more
// in the first tenth of the rolls than in the rest.
function runSim(N, rand) {
  const cut = N / 10, step = Math.max(1, Math.round(N / 150)), pts = [];
  let s = 0, lo1 = 1, hi1 = 0, lo2 = 1, hi2 = 0;
  for (let i = 1; i <= N; i++) {
    if (rand() * 6 < 1) s++;
    if (i < 6) continue;
    const f = s / i;
    if (i <= cut) { lo1 = Math.min(lo1, f); hi1 = Math.max(hi1, f); } else { lo2 = Math.min(lo2, f); hi2 = Math.max(hi2, f); }
    if (i <= 40 || i % step === 0 || i === N) pts.push([i, +Math.min(0.5, f).toFixed(4)]);
  }
  return { s, pts, jump: hi1 - lo1 > hi2 - lo2 };
}
function simN(N) {
  if (!D.sim[N]) { let r; do { r = runSim(N, Math.random); } while (N === 1000 && !r.jump); D.sim[N] = r; saveD(); }
  return D.sim[N];
}
// Other students, for the new versions of a question: fixed tallies, and rolls from a seeded generator.
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const OTH = {};
function person(name, c1, c2, seed) {
  return { own: false, who: name, lab: name + '’s', of: name + '’s', c1, c2, n: c1[5], n2: c2 ? c2[5] : 0,
    sim(N) { const k = name + N; if (!OTH[k]) { const rnd = mulberry(seed * 7919 + N); let r; do { r = runSim(N, rnd); } while (N === 1000 && !r.jump); OTH[k] = r; } return OTH[k]; } };
}
const JO = person('Jo', [4, 6, 5, 7, 5, 3], [5, 4, 6, 4, 5, 6], 11);
const ALI = person('Ali', [6, 3, 4, 5, 4, 8], [4, 5, 6, 5, 6, 4], 23);
const RIA = person('Ria', [5, 4, 6, 5, 5, 5], null, 37);
const ME = { own: true, who: 'You', lab: 'My', of: 'your', get c1() { return own30(); }, get c2() { return own60(); }, get n() { return own30()[5]; }, get n2() { return own60()[5]; }, sim: simN };

// The gap between a fraction and 1/6, as a percentage to one decimal place. Cards mark against this displayed value.
const gap = (a, b) => Math.round(Math.abs(a / b - 1 / 6) * 1000 + 1e-9) / 10;
const gtxt = g => g.toFixed(1) + '%';
const POOL = [114, 121, 109, 122, 116, 118];      // a class pool of 700 rolls, faces 1 to 6

/* ---------- read aloud ---------- */
const SYN = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
if (SYN) { try { SYN.getVoices(); } catch (_) {} }
function sayText(el) {
  if (el.hasAttribute('data-say')) return el.getAttribute('data-say');
  const c = el.cloneNode(true);
  c.querySelectorAll('[data-say]').forEach(n => n.replaceWith(' ' + n.getAttribute('data-say') + ' '));
  c.querySelectorAll('.dx-spk, svg').forEach(n => n.remove());
  return c.textContent;
}
const sayFix = t => t.replace(/÷/g, ' divided by ').replace(/×/g, ' times ').replace(/=/g, ' equals ').replace(/[“”…]/g, ' ').replace(/\s+/g, ' ').trim();
function stopSpeak() { if (SYN) { try { SYN.cancel(); } catch (_) {} } }
function speakCard(btn) {
  const was = btn.classList.contains('on');
  stopSpeak();
  if (was) { btn.classList.remove('on'); return; }
  const els = [promptEl, subEl].concat([...stage.querySelectorAll('.dx-say')], [...ctl.querySelectorAll('.choice, .dx-say')]);
  const lines = els.filter(e => !e.closest('[hidden]')).map(e => sayFix(sayText(e))).filter(Boolean);
  const vs = SYN.getVoices();
  const voice = vs.find(v => /^en[-_]AU/i.test(v.lang)) || vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
  btn.classList.add('on');
  lines.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 0.9; u.lang = voice ? voice.lang : 'en-AU';
    if (voice) u.voice = voice;
    if (i === lines.length - 1) u.onend = u.onerror = () => btn.classList.remove('on');
    SYN.speak(u);
  });
}
// The speaker button sits at the end of the prompt. No speech in this browser: no button.
function addSpeak() {
  if (!SYN) return;
  const b = h('<button type="button" class="dx-spk" aria-label="Read this card aloud"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor"/><path d="M13 7a4 4 0 0 1 0 6M15.2 4.6a7.2 7.2 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>');
  b.onclick = () => speakCard(b);
  promptEl.append(' ', b);
}

/* ---------- anti-guessing: tries, worked examples and new versions ---------- */
// Every scored card is a list of three versions of one question. A wrong try locks the card for 3 seconds, then clears
// and reshuffles it. The 2nd wrong try on a version shows that version worked through, then swaps in the next version.
// After the 6th wrong try (two new versions used) the card shows the answer with its working and lets the student go on.
let LIVE = null, HOLD = 0, MUTE = false;
function freeHold() {
  HOLD++;
  [$('#stage'), $('#ctl')].forEach(e => { e.inert = false; e.classList.remove('dx-hold'); });
}
function hold(swap, c) {
  const my = ++HOLD;
  [stage, ctl].forEach(e => { e.inert = true; e.classList.add('dx-hold'); });
  if (swap) setTimeout(() => { if (my === HOLD) { primary.disabled = true; primary.textContent = 'New question'; } }, 0);
  setTimeout(() => {
    if (my !== HOLD) return;
    if (swap) { primary.disabled = false; return; }       // stays locked until New question is pressed
    freeHold();
    if (c.again) c.again();
  }, 3000);
}
// New question: swap the version in before the frame's own handler takes the card back to Check.
$('#primary').addEventListener('click', () => { if (LIVE && LIVE.pending && LIVE.at === S.i && mode === 'retry') LIVE.swap(); });

function guard(vs, isThen) {
  return function (stage, ctl, ctx, p1) {
    const at = S.i, key = at + (isThen ? 'b' : 'a');
    let w = D.w[key] || 0, ver = Math.min(2, w >> 1), cur = null;
    freeHold(); stopSpeak();
    if (w) attempts = w;                                   // tries used before a reload still count
    const gctx = { touch(r) { if (!MUTE) ctx.touch(r); }, submit() { ctx.submit(); } };
    function mount(first) {
      const v = vs[ver];
      if (!first || ver) { promptEl.innerHTML = val(v.prompt); const s = val(v.sub); subEl.innerHTML = s || ''; subEl.hidden = !s; }
      ctl.replaceChildren();
      if (!isThen || ver) { stage.replaceChildren(); stage.hidden = false; }
      MUTE = true;
      try { cur = v.build(stage, ctl, gctx, p1); } finally { MUTE = false; }
      addSpeak();
    }
    const live = LIVE = { at, pending: false, why: () => val(vs[ver].why) || '', swap() { live.pending = false; freeHold(); mount(false); } };
    mount(true);
    return {
      check() {
        const r = cur.check();
        if (r === true) return true;
        w++; D.w[key] = w; saveD();
        if (w >= 6) {
          cur.solve();
          setTimeout(() => { if (S.i === at && LIVE === live) finishCard('info', false, 'Here’s the answer.'); }, 0);
          return '';
        }
        const swap = w % 2 === 0;
        hold(swap, cur);
        if (!swap) return r;
        const eg = cur.win();
        ver++; live.pending = true;
        return '<b>Worked example:</b> ' + eg + ' <b>Now try a new question.</b>';
      },
      win: () => cur.win(),
      won() { freeHold(); if (cur.won) cur.won(); },
      solve() { cur.solve(); },
      recap: () => cur.recap ? cur.recap() : val(vs[ver].prompt)
    };
  };
}
function card(vs, then) {
  const why = () => LIVE ? LIVE.why() : '';
  const c = { get prompt() { return val(vs[0].prompt); }, get sub() { return val(vs[0].sub); }, reset: false, why, build: guard(vs, false) };
  if (then) c.then = { get prompt() { return val(then[0].prompt); }, get sub() { return val(then[0].sub); }, reset: false, why, build: guard(then, true) };
  return c;
}
function bridgeInit() { freeHold(); stopSpeak(); LIVE = null; addSpeak(); }

/* ---------- components ---------- */
// Choices: items are HTML strings, or { html, say } when the label is a picture. The order is shuffled, and
// again() clears the selection and shuffles once more.
function makeChoices(host, items, ctx, multi, cls) {
  const wrap = h('<div class="choices' + (cls ? ' ' + cls : '') + '" role="group"></div>');
  const btns = items.map(it => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + (it.html || it) + '</button>');
    if (it.say) b.setAttribute('data-say', it.say);
    b.onclick = () => {
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
      ctx.touch(sel().length > 0);
    };
    return b;
  });
  const mix = () => shuffled(btns).forEach(b => wrap.append(b));
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  mix();
  host.append(wrap);
  return {
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; }),
    again() { btns.forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('bad', 'good'); }); mix(); },
    show(on) { wrap.hidden = !on; }
  };
}

// A sentence with one or more whole-number boxes. parts: a string is text, null is a box.
function makeAnswer(host, parts, ctx) {
  if (typeof parts === 'string') parts = [parts, null];
  let n = 0;
  const row = h('<div class="answer dx-say">' + parts.map((p, k) => p == null
    ? '<input id="ans' + (n++) + '" type="text" inputmode="numeric" autocomplete="off" maxlength="6" data-say="blank">'
    : parts[k + 1] === null ? '<label for="ans' + n + '">' + p + '</label>' : '<span>' + p + '</span>').join('') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = inp => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; };
  return {
    value: () => num(inps[0]),
    values: () => inps.map(num),
    mark: (c, i) => (i == null ? inps : [inps[i]]).forEach(x => x.classList.add(c)),
    set: v => [].concat(v).forEach((x, i) => { inps[i].value = x; }),
    lock: () => inps.forEach(x => { x.disabled = true; }),
    enable: on => inps.forEach(x => { x.disabled = !on; }),
    again() { inps.forEach(x => { x.value = ''; x.classList.remove('bad', 'good'); }); },
    show(on) { row.hidden = !on; }
  };
}

// Answer boxes inside an expression: each {} becomes a box that takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer dx-blanks dx-say">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="6" data-say="blank">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    inps,
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; }),
    again() { inps.forEach(n => { n.value = ''; n.classList.remove('bad', 'good'); }); }
  };
}
// A fraction typed as two boxes: top number over bottom number.
function makeFrac(host, label, ctx) {
  const b = makeBlanks(host, '<span>' + label + '</span><span class="dx-fbx">{}<i></i>{}</span>', ctx);
  b.inps[0].setAttribute('aria-label', 'Top number of the fraction');
  b.inps[1].setAttribute('aria-label', 'Bottom number of the fraction');
  return b;
}

// Two-tier question (Treagust 1988): an answer and a reason. Ready when both are chosen.
function makeTiers(host, q1, a, q2, r, ctx) {
  const box = h('<div class="dx-tiers"></div>');
  host.append(box);
  let A = null, R = null;
  const sub = { touch: () => ctx.touch(A.sel().length > 0 && R.sel().length > 0), submit: ctx.submit };
  box.append(h('<p class="dx-tl dx-say">' + q1 + '</p>'));
  A = makeChoices(box, a, sub, false, a.length === 2 ? 'dx-row2' : 'dx-row3');
  box.append(h('<p class="dx-tl dx-say">' + q2 + '</p>'));
  R = makeChoices(box, r, sub, false, 'dx-col1');
  return {
    sel: () => [A.sel()[0], R.sel()[0]],
    A, R,
    set(p) { A.set([p[0]]); R.set([p[1]]); },
    lock() { A.lock(); R.lock(); },
    again() { A.again(); R.again(); }
  };
}

// A die face. n = 0 draws a blank die.
const PIP = [[], [4], [0, 6], [0, 4, 6], [0, 1, 5, 6], [0, 1, 4, 5, 6], [0, 1, 2, 3, 5, 6]];
const PXY = [[0.27, 0.27], [0.73, 0.27], [0.27, 0.5], [0.73, 0.5], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]];
function dieG(x, y, sz, n) {
  return '<rect class="dx-d" x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (sz - 2) + '" height="' + (sz - 2) + '" rx="' + (sz * 0.18).toFixed(1) + '"/>' +
    PIP[n].map(k => '<circle class="dx-pip" cx="' + (x + PXY[k][0] * sz).toFixed(1) + '" cy="' + (y + PXY[k][1] * sz).toFixed(1) + '" r="' + (sz * 0.085).toFixed(1) + '"/>').join('');
}
const dieSvg = (n, cls) => '<svg class="dx-die' + (cls ? ' ' + cls : '') + '" viewBox="0 0 40 40" role="img" aria-label="' + (n ? 'Die face ' + n : 'Die') + '">' + dieG(0, 0, 40, n) + '</svg>';
// A row of dice, with an optional question-mark die at the end.
const diceRow = (faces, q) => '<div class="dx-dice">' + faces.map(f => dieSvg(f)).join('') + (q ? '<span class="dx-qd" aria-label="next roll">?</span>' : '') + '</div>';

// Tally marks: bundles of five, the fifth mark drawn across the other four.
function tallySvg(n) {
  let s = '';
  for (let k = 0; k < n; k++) {
    const x = Math.floor(k / 5) * 40, j = k % 5;
    s += j < 4 ? '<path d="M' + (x + 5 + j * 7) + ' 3V23"/>' : '<path d="M' + x + ' 20L' + (x + 31) + ' 6"/>';
  }
  return '<svg class="dx-tm" viewBox="0 0 244 26" aria-hidden="true">' + s + '</svg>';
}
// Tally chart. rows: [{ lab (HTML), say, n, hi, num }]. With tap: true a row can be chosen. num: true prints the count.
function makeTally(host, rows, o, onPick) {
  o = o || {};
  const wrap = h('<div class="dx-tally' + (o.wide ? ' wide' : '') + '"' + (o.tap ? ' role="group" aria-label="Tally chart"' : '') + '></div>');
  let sel = null, locked = false;
  const els = rows.map((r, i) => {
    const el = h(o.tap
      ? '<button type="button" class="dx-trow dx-say" aria-pressed="false" data-say="' + r.say + '" aria-label="' + r.say + '"></button>'
      : '<div class="dx-trow"></div>');
    el.innerHTML = '<span class="dx-tlab">' + r.lab + '</span><span class="dx-tmk">' + tallySvg(r.n) + '</span><span class="dx-tnum"' + (r.num ? '' : ' hidden') + '>' + r.n + '</span>';
    if (r.hi) el.classList.add('hi');
    if (o.tap) el.onclick = () => { if (locked) return; sel = i; paint(); if (onPick) onPick(i); };
    wrap.append(el);
    return el;
  });
  function paint() { els.forEach((el, i) => { el.classList.remove('bad', 'good'); if (o.tap) el.setAttribute('aria-pressed', i === sel); }); }
  host.append(wrap);
  return {
    sel: () => sel,
    set(i) { sel = i; paint(); },
    setN(i, n) { rows[i].n = n; $('.dx-tmk', els[i]).innerHTML = tallySvg(n); $('.dx-tnum', els[i]).textContent = n; },
    showNum(i) { $('.dx-tnum', els[i]).hidden = false; },
    mark(i, c) { els[i].classList.add(c); },
    enable(on) { if (o.tap) els.forEach(el => { el.disabled = !on; }); },
    lock() { locked = true; },
    again() { sel = null; paint(); }
  };
}
const faceRows = (c, hi, nums) => c.map((n, i) => ({ lab: dieSvg(i + 1), say: 'The row for face ' + (i + 1), n, hi: i === hi, num: !!nums && (nums === true || nums.includes(i)) }));
function tallyHtml(rows, o) { const d = document.createElement('div'); makeTally(d, rows, o); return d.innerHTML; }

// The die and its Roll button. o: { per, total, n(): rolls made so far, roll(): makes one roll and returns the face, done() }.
function makeRoller(host, o) {
  const box = h('<div class="dx-roller"><div class="dx-big"></div><button type="button" class="dx-roll">' + (o.per > 1 ? 'Roll ' + o.per : 'Roll') + '</button><p class="dx-count" aria-live="polite"></p></div>');
  const big = $('.dx-big', box), btn = $('.dx-roll', box), cnt = $('.dx-count', box);
  function paint(face) {
    const n = o.n();
    if (face != null) big.innerHTML = dieSvg(face, 'pop');
    cnt.textContent = n >= o.total ? 'All ' + o.total + ' rolls done.' : 'Rolls: ' + n + ' of ' + o.total;
    btn.hidden = n >= o.total;
  }
  btn.onclick = () => {
    let f = null;
    for (let k = 0; k < o.per && o.n() < o.total; k++) f = o.roll();
    paint(f);
    if (o.n() >= o.total) o.done();
  };
  big.innerHTML = dieSvg(0);
  paint(null);
  host.append(box);
  return { paint };
}

// Number line from 0 to 1 cut into n equal steps. Tap a mark, or use Tab and Enter.
function makeLine(host, n, ctx) {
  const X = k => 30 + k / n * 360, wd = 360 / n;
  let s = '<line class="dx-nl-ax" x1="30" y1="46" x2="390" y2="46"/>';
  for (let k = 0; k <= n; k++) {
    s += '<g class="dx-tick" data-k="' + k + '" tabindex="0" role="button" aria-pressed="false" aria-label="Mark ' + (k + 1) + ' of ' + (n + 1) + ', counting from 0">' +
      '<rect class="dx-tk-hit" x="' + (X(k) - wd / 2) + '" y="20" width="' + wd + '" height="52"/><line class="dx-tk" x1="' + X(k) + '" y1="34" x2="' + X(k) + '" y2="58"/><circle class="dx-tk-dot" cx="' + X(k) + '" cy="46" r="9"/></g>';
  }
  s += '<text class="dx-nl-n" x="30" y="80" text-anchor="middle">0</text><text class="dx-nl-n" x="390" y="80" text-anchor="middle">1</text>' +
    '<text class="dx-nl-w" x="30" y="14" text-anchor="middle">impossible</text><text class="dx-nl-w" x="390" y="14" text-anchor="middle">certain</text>';
  if (n % 2 === 0) s += svgFr(210, 76, 1, 2) + '<text class="dx-nl-w" x="210" y="14" text-anchor="middle">even chance</text>';
  const wrap = h('<div class="dx-nl-wrap"><svg class="dx-nl" viewBox="-14 0 448 98" role="group" aria-label="Number line from 0 to 1 in ' + n + ' equal steps">' + s + '</svg></div>');
  const ticks = [...wrap.querySelectorAll('.dx-tick')];
  let sel = null, locked = false;
  function paint() { ticks.forEach((t, k) => { t.classList.remove('bad', 'good'); t.classList.toggle('on', k === sel); t.setAttribute('aria-pressed', k === sel); }); }
  function pick(k) { if (locked) return; sel = k; paint(); ctx.touch(true); }
  ticks.forEach((t, k) => {
    t.addEventListener('click', () => pick(k));
    t.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); pick(k); });
  });
  host.append(wrap);
  return {
    sel: () => sel,
    set(k) { sel = k; paint(); },
    mark(k, c) { ticks[k].classList.add(c); },
    lock() { locked = true; ticks.forEach(t => t.removeAttribute('tabindex')); },
    again() { sel = null; paint(); }
  };
}
function lineStill(n, k) {
  const d = document.createElement('div'), ln = makeLine(d, n, { touch() {} });
  ln.set(k); ln.mark(k, 'good'); ln.lock();
  return d.innerHTML;
}

// Spinner with equal sectors. cols: one colour key per sector.
const SC = { r: ['#D93A3A', 'red', '#fff'], b: ['#2F6FED', 'blue', '#fff'], g: ['#7BD49A', 'green', '#1C1E21'], y: ['#FFCB3D', 'yellow', '#1C1E21'], n: ['#E6E9EE', '', '#1C1E21'] };
function spinSvg(cols, lab) {
  const n = cols.length, R = 46, p = a => (R * Math.cos(a)).toFixed(2) + ' ' + (R * Math.sin(a)).toFixed(2);
  let s = '';
  cols.forEach((c, i) => {
    const a0 = i / n * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / n * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
    s += '<path d="M0 0L' + p(a0) + 'A' + R + ' ' + R + ' 0 0 1 ' + p(a1) + 'Z" fill="' + SC[c][0] + '" stroke="#fff" stroke-width="1.5"/>';
    if (lab && SC[c][1]) s += '<text class="dx-sp-t" fill="' + SC[c][2] + '" x="' + (28 * Math.cos(am)).toFixed(1) + '" y="' + (28 * Math.sin(am) + 3.5).toFixed(1) + '" text-anchor="middle">' + SC[c][1] + '</text>';
  });
  return '<svg class="dx-spin" viewBox="-52 -58 104 112" aria-hidden="true">' + s + '<circle r="46" fill="none" stroke="#2B2D2F" stroke-width="2"/><circle r="3.5" fill="#2B2D2F"/><path d="M-6 -58H6L0 -45Z" fill="#2B2D2F"/></svg>';
}
function spinSay(cols) {
  const names = ['r', 'b', 'g', 'y'].filter(c => cols.includes(c)).map(c => cols.filter(x => x === c).length + ' ' + SC[c][1]);
  return 'A spinner with ' + cols.length + ' equal sectors: ' + andList(names);
}
const spinPic = (cols, lab) => '<div class="dx-pic dx-say" data-say="' + spinSay(cols) + '">' + spinSvg(cols, lab) + '</div>';
const sectors = (r, b, g) => 'r'.repeat(r) + 'b'.repeat(b) + 'g'.repeat(g);
// Results of a hidden spinner: [[colour key, count], ...].
const resRow = res => '<div class="dx-res dx-say" data-say="' + res.map(x => SC[x[0]][1] + ' ' + x[1]).join(', ') + '">' +
  res.map(x => '<span class="dx-res-i"><i style="background:' + SC[x[0]][0] + '"></i>' + SC[x[0]][1] + ' <b>' + x[1] + '</b></span>').join('') + '</div>';

// Class pool bar chart: the count sits on each bar and the die face under it.
function poolSvg(hi) {
  let s = '<line class="dx-nl-ax" x1="20" y1="132" x2="340" y2="132"/>';
  POOL.forEach((c, i) => {
    const x = 34 + i * 52, bh = c / 130 * 100;
    s += '<rect class="dx-bar' + (i === hi ? ' hi' : '') + '" x="' + x + '" y="' + (132 - bh).toFixed(1) + '" width="34" height="' + bh.toFixed(1) + '" rx="3"/>' +
      '<text class="dx-bar-n" x="' + (x + 17) + '" y="' + (126 - bh).toFixed(1) + '" text-anchor="middle">' + c + '</text>' + dieG(x + 5, 138, 24, i + 1);
  });
  const say = 'Class pool of 700 rolls. ' + POOL.map((c, i) => 'Face ' + (i + 1) + ': ' + c).join('. ');
  return '<div class="dx-pic dx-say" data-say="' + say + '"><svg class="dx-pool" viewBox="0 0 360 166" role="img" aria-label="' + say + '">' + s + '</svg></div>';
}

// Gap chart: one lane per sample. The dot is the sample's fraction of sixes, the dashed line is 1/6, and the bar
// between them is the gap. rows: [{ name, a, b }] for the fraction a / b.
function lanes(rows) {
  const x0 = 112, x1 = 232, top = 34, rh = 34, H = top + rows.length * rh + 2;
  const X = f => x0 + Math.min(f, 1 / 3) * 3 * (x1 - x0), px = X(1 / 6);
  let s = svgFr(px, 11, 1, 6);
  rows.forEach((r, i) => {
    const y = top + i * rh + rh / 2, x = X(r.a / r.b);
    s += '<text class="dx-ln-name" x="0" y="' + (y + 4.5) + '">' + r.name + '</text><line class="dx-ln-tr" x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '"/>' +
      '<line class="dx-ln-gap" x1="' + x.toFixed(1) + '" y1="' + y + '" x2="' + px + '" y2="' + y + '"/><circle class="dx-ln-dot" cx="' + x.toFixed(1) + '" cy="' + y + '" r="6"/>' +
      '<text class="dx-ln-v" x="' + (x1 + 12) + '" y="' + (y - 2) + '">' + nf(r.a) + ' / ' + nf(r.b) + '</text><text class="dx-ln-g" x="' + (x1 + 12) + '" y="' + (y + 13) + '">gap ' + gtxt(gap(r.a, r.b)) + '</text>';
  });
  s += '<line class="dx-p" x1="' + px + '" y1="' + (top - 2) + '" x2="' + px + '" y2="' + H + '"/>';
  const say = rows.map(r => r.name + ': ' + r.a + ' sixes out of ' + r.b + ', a gap of ' + gap(r.a, r.b).toFixed(1) + ' percent from one sixth').join('. ');
  return '<div class="dx-pic dx-say" data-say="' + say + '"><svg class="dx-lanes" viewBox="0 0 340 ' + H + '" role="img" aria-label="' + say + '">' + s + '</svg></div>';
}
const lane30 = P => ({ name: P.lab + ' 30 rolls', a: P.n, b: 30 });
const laneN = (P, N) => ({ name: nf(N) + ' rolls', a: P.sim(N).s, b: N });

// Line graph with labelled axes (from stories-from-graphs, cut down to what this lesson uses).
// o: { x: { max, step, every, fmt, title }, y: { max, step, every, fmt, title }, lines: [{ pts: [[x, y], ...] }], dots: bool, alt }
const GL = 46, GT = 28, GW = 360, GH = 180, GB = GT + GH, GVW = GL + GW + 34, GVH = GB + 42;
function gScale(o) {
  const x0 = o.x.min || 0;
  return { X: v => GL + (v - x0) / (o.x.max - x0) * GW, Y: v => GB - v / o.y.max * GH };
}
function makeGraph(host, o) {
  const { X, Y } = gScale(o), x0 = o.x.min || 0, fx = o.x.fmt || String, fy = o.y.fmt || String;
  const nx = Math.round((o.x.max - x0) / o.x.step), ny = Math.round(o.y.max / o.y.step);
  const ex = o.x.every || 1, ey = o.y.every || 1;
  const path = pts => pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
  let s = '<rect class="sg-bg" x="' + GL + '" y="' + GT + '" width="' + GW + '" height="' + GH + '"/>';
  for (let k = 0; k <= nx; k++) {
    const v = x0 + k * o.x.step;
    if (k) s += '<line class="sg-l" x1="' + X(v) + '" y1="' + GT + '" x2="' + X(v) + '" y2="' + GB + '"/>';
    if (k % ex === 0) s += '<text class="sg-n" x="' + X(v) + '" y="' + (GB + 17) + '" text-anchor="middle">' + fx(v) + '</text>';
  }
  for (let k = 0; k <= ny; k++) {
    const v = k * o.y.step;
    if (k) s += '<line class="sg-l" x1="' + GL + '" y1="' + Y(v) + '" x2="' + (GL + GW) + '" y2="' + Y(v) + '"/>';
    if (k % ey === 0) s += '<text class="sg-n" x="' + (GL - 7) + '" y="' + (Y(v) + 4.5) + '" text-anchor="end">' + fy(v) + '</text>';
  }
  s += '<path class="sg-ax" d="M' + GL + ' ' + (GT - 6) + 'V' + GB + 'H' + (GL + GW + 6) + '"/>' +
    '<text class="sg-t" x="4" y="' + (GT - 13) + '">' + o.y.title + '</text>' +
    '<text class="sg-t" x="' + (GL + GW / 2) + '" y="' + (GB + 36) + '" text-anchor="middle">' + o.x.title + '</text>';
  o.lines.forEach(ln => {
    s += '<polyline class="sg-line" points="' + path(ln.pts) + '"/>';
    if (o.dots !== false) s += ln.pts.map(p => '<circle class="sg-dot" r="4" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>').join('');
  });
  const wrap = h('<div class="sg-wrap"><svg class="sg" viewBox="0 0 ' + GVW + ' ' + GVH + '" role="img" aria-label="' + (o.alt || 'Line graph').replace(/"/g, '') + '">' + s + '<g class="sg-top"></g></svg></div>');
  const top = $('.sg-top', wrap), line = $('.sg-line', wrap);
  host.append(wrap);
  return {
    // Draw extra SVG (guides, value labels) on top of the graph.
    add(str) { top.insertAdjacentHTML('beforeend', str); },
    // Redraw the first line, for a graph that grows as the rolls come in.
    setLine(pts) { line.setAttribute('points', path(pts)); }
  };
}
// The running fraction of sixes over N rolls, with a dashed line at 1/6.
const simOpts = (N, pts) => ({ x: { max: N, step: N / 10, every: 2, fmt: nf, title: 'Number of rolls' }, y: { max: 0.5, step: 0.1, fmt: v => v.toFixed(1), title: 'Fraction of rolls that are sixes' },
  lines: [{ pts }], dots: false, alt: 'Line graph of the fraction of sixes after each roll, up to ' + nf(N) + ' rolls, with a dashed line at one sixth' });
function simGraph(host, N, pts) {
  const o = simOpts(N, pts), g = makeGraph(host, o), y = gScale(o).Y(1 / 6);
  g.add('<line class="dx-p" x1="' + GL + '" y1="' + y + '" x2="' + (GL + GW) + '" y2="' + y + '"/>' + svgFr(GL + GW + 18, y - 3, 1, 6));
  return g;
}
function simStill(P, N) { const d = document.createElement('div'); simGraph(d, N, P.sim(N).pts); return d.innerHTML; }

/* ---------- still pictures for Why? panels and bridges ---------- */
const wy = (pic, lines) => '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const bigPic = html => '<div class="dx-bigpic">' + html + '</div>';

/* ---------- question makers: each returns one version of a card ---------- */
function choiceV(o) {
  return { prompt: o.prompt, sub: o.sub, why: o.why, build(stage, ctl, ctx) {
    if (o.pic) stage.append(h('<div class="dx-picbox">' + val(o.pic) + '</div>')); else stage.hidden = true;
    const ch = makeChoices(ctl, val(o.items), ctx, o.multi, o.cls), ok = () => [].concat(val(o.ok));
    return {
      check() {
        const s = ch.sel(), k = ok();
        if (o.multi ? s.length === k.length && s.every(i => k.includes(i)) : k.includes(s[0])) return true;
        if (!o.multi) ch.mark(s[0], 'bad');
        return typeof o.fb === 'function' ? o.fb(o.multi ? s : s[0], k) : o.fb[s[0]];
      },
      win: () => val(o.win),
      won() { const s = ch.sel(); ch.lock(); s.forEach(i => ch.mark(i, 'good')); },
      solve() { const k = ok(); ch.set(o.multi ? k : [k[0]]); },
      again: () => ch.again()
    };
  } };
}
function numV(o) {
  return { prompt: o.prompt, sub: o.sub, why: o.why, build(stage, ctl, ctx) {
    if (o.pic) stage.append(h('<div class="dx-picbox">' + val(o.pic) + '</div>')); else stage.hidden = true;
    const ans = makeAnswer(ctl, val(o.parts), ctx);
    return {
      check() { const v = ans.value(); if (!isNaN(v) && o.ok(v)) return true; ans.mark('bad'); return isNaN(v) ? DIGITS : o.fb(v); },
      win: () => val(o.win),
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(val(o.sol)); },
      again: () => ans.again()
    };
  } };
}
function fracV(o) {
  return { prompt: o.prompt, sub: o.sub, why: o.why, build(stage, ctl, ctx) {
    if (o.pic) stage.append(h('<div class="dx-picbox">' + val(o.pic) + '</div>')); else stage.hidden = true;
    const bl = makeFrac(ctl, val(o.label), ctx);
    return {
      check() {
        const [a, b] = bl.vals();
        if (!isNaN(a) && !isNaN(b) && a >= 0 && b > 0 && o.ok(a, b)) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b) || a < 0 || b < 0) return 'Type a whole number in each box, using digits only.';
        if (b === 0) return 'The bottom number of a fraction cannot be 0. It counts all the tries.';
        return o.fb(a, b);
      },
      win: () => val(o.win),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set(val(o.sol)); },
      again: () => bl.again()
    };
  } };
}
// o: { q1, a, q2, r, ok: [answer, reason], fa: feedback per wrong answer, fr: feedback per wrong reason }
function tierV(o) {
  return { prompt: o.prompt, sub: o.sub, why: o.why, build(stage, ctl, ctx) {
    if (o.pic) stage.append(h('<div class="dx-picbox">' + val(o.pic) + '</div>')); else stage.hidden = true;
    const t = makeTiers(ctl, o.q1 || 'Pick an answer:', o.a, o.q2 || 'Pick a reason:', o.r, ctx);
    return {
      check() {
        const [x, y] = t.sel();
        if (x === o.ok[0] && y === o.ok[1]) return true;
        if (x !== o.ok[0]) t.A.mark(x, 'bad');
        if (y !== o.ok[1]) t.R.mark(y, 'bad');
        return x !== o.ok[0] ? o.fa[x] : o.fr[y];
      },
      win: () => val(o.win),
      won() { t.lock(); t.A.mark(o.ok[0], 'good'); t.R.mark(o.ok[1], 'good'); },
      solve() { t.set(o.ok); },
      again: () => t.again()
    };
  } };
}

/* ---------- card 1: where the chance sits on the line ---------- */
function lineV(o) {
  return { prompt: o.prompt, sub: o.sub, why: () => wy(lineStill(o.n, 1), o.whyT), build(stage, ctl, ctx) {
    stage.append(h('<div class="dx-picbox">' + o.pic + '</div>'));
    const ln = makeLine(stage, o.n, ctx);
    return {
      check() {
        const k = ln.sel();
        if (k === 1) return true;
        ln.mark(k, 'bad');
        if (k === 0) return 'That mark means impossible. Can ' + o.it + ' happen at all?';
        if (k === o.n) return 'That mark means certain. Does ' + o.it + ' happen every single time?';
        if (k * 2 === o.n) return 'That mark is an even chance, like heads on a coin. “It happens or it doesn’t” are not equal chances here. ' + o.count;
        return 'The line is cut into ' + o.n + ' equal steps, one for each ' + o.unit + '. ' + o.count;
      },
      win: () => o.win,
      won() { ln.mark(1, 'good'); ln.lock(); },
      solve() { ln.set(1); },
      again: () => ln.again()
    };
  } };
}

/* ---------- cards 4 to 7 and 10: the 30-roll experiments ---------- */
function expBox(stage) {
  const box = h('<div class="dx-exp"><div class="dx-exp-l"></div><div class="dx-exp-r"></div></div>');
  stage.append(box);
  return [box.firstElementChild, box.lastElementChild];
}
const FACE = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
const ONE = ['one', 'two', 'three', 'four', 'five', 'six'];
const cnt = (n, f) => n + ' ' + (n === 1 ? ONE[f] : FACE[f]);
const DOTS = ['one dot', 'two dots', 'three dots', 'four dots', 'five dots', 'six dots'];

// Roll 30 times, then tap the row for sixes.
const rollOwn = {
  prompt: 'Roll the die 30 times. Then tap the row that shows your sixes.',
  sub: 'Press Roll. The tally chart fills itself.',
  why: () => wy(tallyHtml(faceRows(own30(), 5)), [
    'Each row starts with a die face. The bottom row starts with the face that has six dots, so its marks are your sixes.',
    'Every roll added one tally mark, so the 6 rows hold all 30 of your rolls.'
  ]),
  build(stage, ctl, ctx) {
    const [l, r] = expBox(stage);
    const tl = makeTally(r, faceRows(countsOf(D.r1)), { tap: true }, () => ctx.touch(D.r1.length >= 30));
    const ro = makeRoller(l, { per: 1, total: 30, n: () => D.r1.length,
      roll() { const f = rollDie(); D.r1.push(f); saveD(); tl.setN(f - 1, D.r1.filter(x => x === f).length); return f; },
      done() { tl.enable(true); } });
    tl.enable(D.r1.length >= 30);
    return {
      check() {
        const s = tl.sel();
        if (s === 5) return true;
        tl.mark(s, 'bad');
        return 'That row starts with the die face showing ' + DOTS[s] + '. Look at the die face at the start of each row: which one stands for a 6?';
      },
      win: () => 'The bottom row is for sixes. Your chart shows what really happened in your 30 rolls.',
      won() { tl.mark(5, 'good'); tl.lock(); },
      solve() { const c = own30(); c.forEach((n, i) => tl.setN(i, n)); ro.paint(D.r1[29]); tl.enable(true); tl.set(5); },
      again: () => tl.again()
    };
  }
};
function rowV(P, f) {
  return { prompt: 'Here are ' + P.lab + ' 30 rolls. Tap the row that shows ' + P.lab + ' ' + FACE[f] + '.',
    why: () => wy(tallyHtml(faceRows(P.c1, f)), ['Each row starts with a die face. The row for ' + FACE[f] + ' starts with the face that has ' + DOTS[f] + '.', 'The 6 rows together hold all 30 rolls.']),
    build(stage, ctl, ctx) {
      const tl = makeTally(stage, faceRows(P.c1), { tap: true }, () => ctx.touch(true));
      return {
        check() { const s = tl.sel(); if (s === f) return true; tl.mark(s, 'bad'); return 'That row starts with the die face showing ' + DOTS[s] + '. Count the dots on the face at the start of each row.'; },
        win: () => 'The row for ' + FACE[f] + ' starts with the die face showing ' + DOTS[f] + '.',
        won() { tl.mark(f, 'good'); tl.lock(); },
        solve() { tl.set(f); },
        again: () => tl.again()
      };
    } };
}
// Count the tally marks in one row.
function countV(P, f) {
  const c = () => P.c1;
  return numV({
    prompt: P.own ? 'How many sixes did you roll? Count the tally marks in the highlighted row.' : 'Here are ' + P.lab + ' 30 rolls. How many ' + FACE[f] + ' did ' + P.who + ' roll?',
    pic: () => tallyHtml(faceRows(c(), f)),
    parts: () => [P.own ? 'I rolled' : P.who + ' rolled', null, FACE[f]],
    ok: v => v === c()[f], sol: () => c()[f],
    fb(v) {
      const n = c()[f];
      if (v === 30) return '30 is all the rolls. Count only the marks in the highlighted row.';
      if (c().some((x, i) => i !== f && x === v)) return 'That is the count for a different row. Count the marks in the highlighted row only.';
      if (Math.abs(v - n) <= 2) return 'Close. A bundle with a line across it is 5 marks. Count the bundles in fives, then add the loose marks.';
      return 'Count the marks in the highlighted row. A bundle with a line across it is 5 marks.';
    },
    win: () => (P.own ? 'You rolled ' : P.who + ' rolled ') + cnt(c()[f], f) + ': ' + bundles(c()[f]) + '.',
    why: () => wy(tallyHtml(faceRows(c(), f, [f])), ['A bundle with a line across it is 5 marks. Count the bundles in fives, then add the loose marks.', 'Here: ' + bundles(c()[f]) + ', so the count is ' + c()[f] + '.'])
  });
}
function bundles(n) {
  const b = Math.floor(n / 5), l = n % 5;
  if (!n) return 'no marks at all';
  return (b ? plural(b, 'bundle') + ' of 5' : '') + (b && l ? ' and ' : '') + (l ? plural(l, 'loose mark') : '');
}
// The fraction of one face, typed as two boxes.
function fracOfV(P, f) {
  const n = () => P.c1[f];
  return fracV({
    prompt: () => P.own ? 'You rolled ' + cnt(n(), 5) + ' in 30 rolls. Type your fraction of sixes.' : P.who + ' rolled ' + cnt(n(), f) + ' in 30 rolls. Type ' + P.lab + ' fraction of ' + FACE[f] + '.',
    pic: () => tallyHtml(faceRows(P.c1, f, [f])),
    label: () => 'Fraction of ' + FACE[f] + ' =',
    ok: (a, b) => a * 30 === n() * b, sol: () => [n(), 30],
    fb(a, b) {
      const k = n();
      if (a === 30 && b === k) return 'Your numbers are upside down. The top number counts the ' + FACE[f] + '. The bottom number counts all the rolls.';
      if (a === 1 && b === 6) return 'That is the probability. This asks what really happened: the ' + FACE[f] + ' out of all the rolls.';
      if (b === 6) return 'The 6 on the bottom is the number of faces on the die. Use the number of rolls instead.';
      if (a === k) return 'The top number is right. The bottom number is how many rolls were made altogether.';
      if (b === 30) return 'The bottom number is right. The top number is the count of ' + FACE[f] + ': read it from the highlighted row.';
      return 'Fraction of ' + FACE[f] + ' = number of ' + FACE[f] + ' over number of rolls.';
    },
    win: () => fr(n(), 30) + ': ' + n() + ' ' + FACE[f] + ' out of 30 rolls.' + (n() === 5 ? ' That equals ' + SIXTH + ', because 5 × 6 = 30.' : ''),
    why: () => wy(bigPic(fr(n(), 30)), ['The top number counts what you are looking for: ' + n() + ' ' + FACE[f] + '.', 'The bottom number counts every roll: 30.'])
  });
}
// More, fewer or the same as the prediction of 5.
function moreV(P) {
  const n = () => P.n, rows = () => [{ lab: 'Predicted', n: 5, num: true }, { lab: P.own ? 'My rolls' : P.lab + ' rolls', n: n(), num: true, hi: true }];
  return choiceV({
    prompt: () => P.own ? 'You predicted 5 sixes. Did you roll more, fewer or the same?' : P.who + ' predicted 5 sixes in 30 rolls and rolled ' + n() + '. Is that more, fewer or the same?',
    pic: () => tallyHtml(rows(), { wide: true }),
    items: ['More than 5', 'Fewer than 5', 'The same: exactly 5'], cls: 'dx-row3',
    ok: () => n() > 5 ? 0 : n() < 5 ? 1 : 2,
    fb: ['More means the bottom row has extra marks past one full bundle of 5. Compare the two rows.', 'Fewer means the bottom row stops before a full bundle of 5. Compare the two rows.', 'The prediction row is exactly one bundle of 5. Is the bottom row exactly one bundle too?'],
    win: () => n() === 5 ? 'The same: exactly 5 sixes. That happens in only about 1 experiment in 5.'
      : (P.own ? 'You rolled ' : P.who + ' rolled ') + n() + ': ' + Math.abs(n() - 5) + (n() > 5 ? ' more' : ' fewer') + ' than the 5 predicted. Landing near 5, not on it, is normal.',
    why: () => wy(tallyHtml(rows(), { wide: true }), ['The prediction is one sixth of 30, which is 5. The real count was ' + n() + '.', 'A prediction says where results are likely to land. Real rolls land near it, sometimes on it.'])
  });
}
// Roll another 30 (five at a time), then type the sixes.
const rollTwo = {
  prompt: 'Roll another 30. How many sixes this time?',
  sub: 'Each press rolls the die 5 times.',
  why: () => wy(tallyHtml(faceRows(own60(), 5, [5])), ['The highlighted row is the row for sixes. Count its bundles in fives, then add the loose marks.', 'These are 30 new rolls, so the count can be different from your first 30.']),
  build(stage, ctl, ctx) {
    const [l, r] = expBox(stage);
    const tl = makeTally(r, faceRows(countsOf(D.r2), 5));
    const ans = makeAnswer(ctl, ['Sixes in my second 30 rolls:', null], ctx);
    const ro = makeRoller(l, { per: 5, total: 30, n: () => D.r2.length,
      roll() { const f = rollDie(); D.r2.push(f); saveD(); tl.setN(f - 1, D.r2.filter(x => x === f).length); return f; },
      done() { ans.enable(true); } });
    ans.enable(D.r2.length >= 30);
    return {
      check() {
        const v = ans.value(), n = countsOf(D.r2)[5];
        if (v === n) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 30) return '30 is all the rolls. Count only the marks in the highlighted row.';
        if (v === own30()[5]) return 'That was your first 30 rolls. Count the highlighted row in this new chart.';
        return 'Count the marks in the highlighted row. A bundle with a line across it is 5 marks.';
      },
      win: () => 'Your second 30 rolls gave ' + cnt(countsOf(D.r2)[5], 5) + '.',
      won() { ans.mark('good'); ans.lock(); tl.showNum(5); },
      solve() { const c = own60(); c.forEach((n, i) => tl.setN(i, n)); ro.paint(D.r2[29]); ans.enable(true); ans.set(c[5]); },
      again: () => ans.again(),
      recap: () => 'Second 30 rolls: ' + cnt(countsOf(D.r2)[5], 5) + '.'
    };
  }
};
function count2V(P) {
  return numV({
    prompt: P.who + ' rolled another 30. How many sixes this time?',
    pic: () => tallyHtml(faceRows(P.c2, 5)),
    parts: ['Sixes in ' + P.lab + ' second 30 rolls:', null],
    ok: v => v === P.n2, sol: P.n2,
    fb: v => v === 30 ? '30 is all the rolls. Count only the marks in the highlighted row.' : v === P.n ? 'That was ' + P.lab + ' first 30 rolls. Count the highlighted row in this chart.' : 'Count the marks in the highlighted row. A bundle with a line across it is 5 marks.',
    win: P.lab + ' second 30 rolls gave ' + P.n2 + ' sixes: ' + bundles(P.n2) + '.',
    why: () => wy(tallyHtml(faceRows(P.c2, 5, [5])), ['The highlighted row is the row for sixes: ' + bundles(P.n2) + '.', 'These are 30 new rolls, so the count can be different from the first 30.'])
  });
}
// Part 2: the same number of sixes both times?
function sameV(P) {
  const rows = () => [{ lab: 'First 30', n: P.n, num: true }, { lab: 'Second 30', n: P.n2, num: true }];
  const v = choiceV({
    prompt: P.own ? 'Did you get the same number of sixes as the first time?' : 'Did ' + P.who + ' get the same number of sixes both times?',
    pic: () => tallyHtml(rows(), { wide: true }),
    items: ['Yes, the same number', 'No, more sixes the second time', 'No, fewer sixes the second time'], cls: 'dx-row3',
    ok: () => P.n2 === P.n ? 0 : P.n2 > P.n ? 1 : 2,
    fb: ['Count the marks in each row. Do the two rows match exactly?', 'More the second time means the bottom row is longer. Compare the two rows.', 'Fewer the second time means the bottom row is shorter. Compare the two rows.'],
    win: () => P.n2 === P.n ? 'The same this time: ' + P.n + ' and ' + P.n2 + '. That is chance too. Roll again and the counts will likely differ.'
      : 'First ' + P.n + ', then ' + P.n2 + '. Same die, same number of rolls, different result. Small experiments jump around.',
    why: () => wy(tallyHtml(rows(), { wide: true }), ['The die did not change and the chance of a 6 stayed at ' + SIXTH + '.', 'Each set of 30 rolls is a fresh run of chance, so the counts move around from one set to the next.'])
  });
  const build = v.build;
  v.build = (stage, ctl, ctx) => { stage.replaceChildren(); stage.hidden = false; return build(stage, ctl, ctx); };
  return v;
}

/* ---------- cards 13 to 15: the computer's rolls ---------- */
// o: { prompt(P), items(P), ok(P), fb(sel, ok, P), win(P), lanes(P), multi, cls, whyT(P) }
function simV(N, P, o) {
  return { prompt: () => o.prompt(P), why: () => wy(simStill(P, N), o.whyT(P)), build(stage, ctl, ctx) {
    const box = h('<div class="dx-sim"><div class="dx-sim-g"></div><div class="dx-sim-s"></div></div>');
    stage.append(box);
    const g = simGraph(box.firstElementChild, N, []), side = box.lastElementChild;
    const ch = makeChoices(ctl, o.items(P), ctx, o.multi, o.cls);
    let shown = false, run = 0;
    ch.show(false);
    function reveal(animate) {
      const sim = P.sim(N), my = ++run;
      const finish = () => {
        if (my !== run) return;
        shown = true;
        g.setLine(sim.pts);
        side.innerHTML = '<p class="dx-read dx-say"><b>' + nf(N) + ' rolls:</b> ' + nf(sim.s) + ' sixes</p>' + lanes(o.lanes(P));
        ch.show(true);
      };
      if (!animate) return finish();
      side.innerHTML = '<p class="dx-read">Rolling…</p>';
      let k = 2;
      const inc = Math.max(1, Math.ceil(sim.pts.length / 70));
      const step = () => {
        if (my !== run || !box.isConnected) return;
        if (k >= sim.pts.length) return finish();
        g.setLine(sim.pts.slice(0, k)); k += inc;
        requestAnimationFrame(step);
      };
      step();
    }
    if (P.own && !D.sim[N]) {
      const btn = h('<button type="button" class="dx-roll">Roll ' + nf(N) + '</button>');
      btn.onclick = () => reveal(true);
      side.append(btn, h('<p class="dx-read">The computer rolls a die ' + nf(N) + ' times.</p>'));
    } else reveal(false);
    const ok = () => [].concat(o.ok(P));
    return {
      check() {
        const s = ch.sel(), k = ok();
        if (o.multi ? s.length === k.length && s.every(i => k.includes(i)) : k.includes(s[0])) return true;
        if (!o.multi) ch.mark(s[0], 'bad');
        return o.fb(o.multi ? s : s[0], k, P);
      },
      win: () => o.win(P),
      won() { const s = ch.sel(); ch.lock(); s.forEach(i => ch.mark(i, 'good')); },
      solve() { if (!shown) reveal(false); const k = ok(); ch.set(o.multi ? k : [k[0]]); },
      again: () => ch.again()
    };
  } };
}
const whose = P => P.own ? 'my' : P.lab;
const SIM100 = {
  prompt: P => (P.own ? 'Now the computer rolls for you. Press Roll 100. Is the new fraction closer to ' + SIXTH + ' than your 30 rolls?'
    : 'Here are ' + P.lab + ' 100 computer rolls. Is that fraction closer to ' + SIXTH + ' than ' + P.lab + ' 30 rolls?'),
  lanes: P => [lane30(P), laneN(P, 100)],
  items: P => ['Yes: the 100 rolls are closer', 'No: ' + whose(P) + ' 30 rolls are closer', 'They are the same distance away'], cls: 'dx-row3',
  ok(P) { const a = gap(P.sim(100).s, 100), b = gap(P.n, 30); return a < b ? 0 : a > b ? 1 : 2; },
  fb: s => s === 2 ? 'Read the two gap labels beside the graph. Are they exactly the same size?' : 'Closer means a smaller gap from the dashed line. Read the two gap labels beside the graph again.',
  win(P) {
    const a = gap(P.sim(100).s, 100), b = gap(P.n, 30);
    return a < b ? 'Yes. The 100 rolls have a gap of ' + gtxt(a) + ' and the 30 rolls a gap of ' + gtxt(b) + '. More rolls usually land closer.'
      : a > b ? 'Not this time: the 30 rolls were closer (gap ' + gtxt(b) + ' against ' + gtxt(a) + '). 100 rolls is still a small sample, so that can happen.'
      : 'Both gaps are ' + gtxt(a) + ': the same distance. 100 rolls is still a small sample.';
  },
  whyT: P => ['The dashed line is ' + SIXTH + '. The gap is how far a fraction of sixes sits from that line.', '30 rolls: gap ' + gtxt(gap(P.n, 30)) + '. 100 rolls: gap ' + gtxt(gap(P.sim(100).s, 100)) + '. The smaller gap is closer.']
};
const SIM1000 = {
  prompt: P => (P.own ? 'Press Roll 1,000. Then tap every sentence that is true for your rolls.' : 'Here are ' + P.lab + ' 1,000 computer rolls. Tap every sentence that is true.'),
  lanes: P => [lane30(P), laneN(P, 1000)],
  items: P => ['The line jumps around most in the first 100 rolls.', 'After 1,000 rolls, the fraction is closer to ' + SIXTH + ' than ' + whose(P) + ' 30 rolls.',
    'The line sits on the dashed line the whole time.', 'After 1,000 rolls, the fraction of sixes is above 0.5.'],
  multi: true,
  ok(P) {
    const sim = P.sim(1000), t = [];
    if (sim.jump) t.push(0);
    if (gap(sim.s, 1000) < gap(P.n, 30)) t.push(1);
    if (sim.pts.every(p => Math.abs(p[1] - 1 / 6) < 0.002)) t.push(2);
    if (sim.s / 1000 > 0.5) t.push(3);
    return t;
  },
  fb(s, k) {
    if (s.includes(2) && !k.includes(2)) return 'Look at the left end of the graph. Is the line on the dashed line there?';
    if (s.includes(3) && !k.includes(3)) return 'Find 0.5 on the left axis. Is the right-hand end of the line above it?';
    if (s.includes(0) !== k.includes(0)) return 'Compare the left end of the line with the right end. Where does it move up and down more?';
    return 'Compare the two gaps beside the graph. Which is smaller: the 30 rolls or the 1,000 rolls?';
  },
  win(P) { const sim = P.sim(1000); return 'The line is bumpy for the first 100 rolls, then flattens out near the dashed line. After 1,000 rolls: ' + sim.s + ' sixes, a gap of ' + gtxt(gap(sim.s, 1000)) + '.'; },
  whyT: P => ['Early on, each new roll moves the fraction a lot, so the line jumps. Later, one more roll hardly moves it.', 'After 1,000 rolls the gap is ' + gtxt(gap(P.sim(1000).s, 1000)) + '. The 30 rolls had a gap of ' + gtxt(gap(P.n, 30)) + '.']
};
const SIZES = [30, 100, 1000, 10000];
const gapsOf = P => SIZES.map(N => N === 30 ? gap(P.n, 30) : gap(P.sim(N).s, N));
const SIM10K = {
  prompt: P => (P.own ? 'Press Roll 10,000. Which of your experiments ended closest to ' + SIXTH + '?' : 'Here are ' + P.lab + ' 10,000 computer rolls. Which of ' + P.lab + ' experiments ended closest to ' + SIXTH + '?'),
  lanes: P => [lane30(P), laneN(P, 100), laneN(P, 1000), laneN(P, 10000)],
  items: () => ['30 rolls', '100 rolls', '1,000 rolls', '10,000 rolls'], cls: 'dx-row4',
  ok(P) { const g = gapsOf(P), m = Math.min(...g); return g.map((x, i) => x === m ? i : -1).filter(i => i >= 0); },
  fb: () => 'Read the gap label for that experiment. Is there a smaller gap in the chart?',
  win(P) {
    const g = gapsOf(P), m = Math.min(...g), best = g.map((x, i) => x === m ? nf(SIZES[i]) + ' rolls' : '').filter(Boolean);
    return 'Closest: the ' + andList(best) + ', with a gap of ' + gtxt(m) + '.' + (g[3] === m ? ' The biggest sample settled nearest the dashed line.' : ' Chance can do that, but the biggest sample is still the safest bet.');
  },
  whyT: P => ['The closest experiment is the one with the smallest gap from the dashed line.', 'Gaps: ' + gapsOf(P).map((x, i) => nf(SIZES[i]) + ' rolls ' + gtxt(x)).join(', ') + '.']
};

/* ---------- card 23: build a sentence ---------- */
// segs: a string is fixed text; an array is a gap with its tap pieces.
function makeSentence(host, segs, ctx) {
  const slots = segs.filter(s => Array.isArray(s)), pick = slots.map(() => null);
  let locked = false, k = 0;
  const box = h('<div class="dx-sen"><p class="dx-sen-live dx-say">' + segs.map(s => Array.isArray(s) ? '<span class="dx-slot" data-k="' + (k++) + '"></span>' : s).join(' ') + '</p></div>');
  const gaps = [...box.querySelectorAll('.dx-slot')];
  const rows = slots.map((opts, i) => {
    const row = h('<div class="dx-sen-row" role="group" aria-label="Pieces for gap ' + (i + 1) + '"><span class="dx-sen-n">' + (i + 1) + '</span></div>');
    const btns = opts.map((t, j) => {
      const b = h('<button type="button" class="dx-piece dx-say" aria-pressed="false">' + t + '</button>');
      b.onclick = () => { if (locked) return; pick[i] = j; paint(); ctx.touch(pick.every(p => p !== null)); };
      return b;
    });
    shuffled(btns).forEach(b => row.append(b));
    box.append(row);
    return { row, btns };
  });
  function paint() {
    gaps.forEach((g, i) => {
      g.classList.remove('bad', 'good');
      g.classList.toggle('full', pick[i] !== null);
      if (pick[i] === null) { g.textContent = i + 1; g.setAttribute('data-say', 'gap ' + (i + 1)); } else { g.innerHTML = slots[i][pick[i]]; g.removeAttribute('data-say'); }
      rows[i].btns.forEach((b, j) => b.setAttribute('aria-pressed', pick[i] === j));
    });
  }
  paint();
  host.append(box);
  return {
    sel: () => pick.slice(),
    set(a) { a.forEach((v, i) => { pick[i] = v; }); paint(); },
    mark(i, c) { gaps[i].classList.add(c); },
    lock() { locked = true; rows.forEach(r => { r.row.hidden = true; }); },
    again() { pick.fill(null); paint(); rows.forEach(r => shuffled(r.btns).forEach(b => r.row.append(b))); }
  };
}
function senV(P) {
  const calc = () => {
    const n = P.n, big = P.sim(10000).s, a = gap(n, 30), b = gap(big, 10000);
    const t = a > b ? 0 : a < b ? 1 : 2;
    return { n, big, a, b, t, c: t === 0 ? 0 : 3 };
  };
  return { prompt: P.own ? 'Build a true sentence about your rolls. Tap one piece for each gap.' : 'Build a true sentence about ' + P.lab + ' rolls. Tap one piece for each gap.',
    why: () => { const d = calc(); return wy(lanes([lane30(P), laneN(P, 10000)]), [
      'The 30 rolls gave ' + fr(d.n, 30) + ', a gap of ' + gtxt(d.a) + '. The 10,000 rolls have a gap of ' + gtxt(d.b) + '.',
      d.t === 0 ? 'Small samples jump around more, so 30 rolls often land further from ' + SIXTH + ' than 10,000 rolls do.' : 'Small samples jump around, and sometimes a jump lands right beside ' + SIXTH + '. That is luck, not a better experiment.'
    ]); },
    build(stage, ctl, ctx) {
      const d = calc();
      stage.append(h('<div class="dx-picbox">' + lanes([lane30(P), laneN(P, 10000)]) + '</div>'));
      const wrong = [fr(d.n, 6), d.n > 0 ? fr(30, d.n) : fr(6, 30), fr(d.n, 100)].slice(0, 2);
      const sn = makeSentence(ctl, [P.lab + ' 30 rolls gave', [fr(d.n, 30)].concat(wrong), ', which is',
        ['further from', 'closer to', 'the same distance from'], SIXTH + ' than ' + whose(P) + ' 10,000 rolls, because',
        ['small samples jump around more', 'a 6 was overdue', 'the die remembers its rolls', 'a small sample can land close by luck'], '.'], ctx);
      return {
        check() {
          const s = sn.sel();
          if (s[0] === 0 && s[1] === d.t && s[2] === d.c) return true;
          if (s[0] !== 0) { sn.mark(0, 'bad'); return 'Check gap 1. A fraction of sixes is the number of sixes over the number of rolls.'; }
          if (s[1] !== d.t) { sn.mark(1, 'bad'); return 'Check gap 2. Compare the two gap labels in the chart: which sample sits further from the dashed line?'; }
          sn.mark(2, 'bad');
          if (s[2] === 1) return 'Check gap 3. “Overdue” would mean the die keeps count of its rolls. Can a die do that?';
          if (s[2] === 2) return 'Check gap 3. A die is a plastic cube. Can it remember anything?';
          return d.t === 0 ? 'Check gap 3. These 30 rolls did not land close. Why are 30 rolls often far from the dashed line?'
            : 'Check gap 3. These 30 rolls landed close. Was that because 30 rolls is a better experiment, or was it luck?';
        },
        win: () => d.t === 0 ? 'Thirty rolls is a small sample, so it jumps around more and often lands further from ' + SIXTH + ' than 10,000 rolls.'
          : 'This time the 30 rolls landed close. Small samples jump around, and sometimes a jump lands right beside ' + SIXTH + '.',
        won() { [0, 1, 2].forEach(i => sn.mark(i, 'good')); sn.lock(); },
        solve() { sn.set([0, d.t, d.c]); },
        again: () => sn.again()
      };
    } };
}

/* ---------- card 24: agree or disagree ---------- */
function claimsV(prompt, claims, win, whyPic, whyT) {
  return { prompt, why: () => wy(val(whyPic), whyT), build(stage, ctl, ctx) {
    stage.hidden = true;
    const pick = claims.map(() => null);
    let locked = false;
    const list = h('<div class="claims dx-claims"></div>');
    const rows = claims.map((c, i) => {
      const row = h('<div class="claim"><span class="av" aria-hidden="true">' + c.who[0] + '</span><p class="dx-say"><span class="who">' + c.who + ':</span> ' + c.say + '</p><div class="yn" role="group" aria-label="' + c.who + '">' +
        '<button type="button" aria-pressed="false">Agree</button><button type="button" aria-pressed="false">Disagree</button></div></div>');
      const btns = row.querySelectorAll('.yn button');
      btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
      return { row, btns };
    });
    const mix = () => shuffled(rows).forEach(r => list.append(r.row));
    function paint(i) {
      const r = rows[i];
      r.btns[0].setAttribute('aria-pressed', pick[i] === true);
      r.btns[1].setAttribute('aria-pressed', pick[i] === false);
      r.row.classList.remove('bad', 'good');
    }
    mix();
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        return 'Look again at what ' + andList(wrong.map(i => claims[i].who)) + ' said. ' + claims[wrong[0]].hint;
      },
      win: () => win,
      won() { locked = true; rows.forEach((r, i) => { r.row.classList.add('good'); r.row.append(h('<p class="why">' + claims[i].why + '</p>')); r.btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); },
      again() { pick.fill(null); rows.forEach((_, i) => paint(i)); mix(); }
    };
  } };
}

/* ---------- challenge: which spinner made the results? ---------- */
// o: { prompt, res, spins: [colour strings], ok, fb: [...], win, whyT }
function spinV(o) {
  return { prompt: o.prompt, why: () => wy(spinSvg(o.spins[o.ok].split(''), o.spins[o.ok].length <= 5), o.whyT), build(stage, ctl, ctx) {
    stage.replaceChildren(); stage.hidden = false;
    stage.append(h(resRow(o.res)));
    const ch = makeChoices(ctl, o.spins.map(s => ({ html: spinSvg(s.split(''), s.length <= 5), say: spinSay(s.split('')) })), ctx, false, 'dx-spins');
    return {
      check() { const s = ch.sel()[0]; if (s === o.ok) return true; ch.mark(s, 'bad'); return o.fb[s]; },
      win: () => o.win,
      won() { ch.lock(); ch.mark(o.ok, 'good'); },
      solve() { ch.set([o.ok]); },
      again: () => ch.again()
    };
  } };
}
const QUARTERS = ['rrbg', 'rbg', 'rbbg', 'rrbb', 'bbrg', 'ggrb'];
const TENS = [sectors(6, 3, 1), sectors(5, 3, 2), sectors(6, 2, 2), sectors(4, 4, 2)];

/* ---------- cards ---------- */
const EXACT = (prompt, k, n, share) => tierV({
  prompt,
  a: ['Yes, it will be exactly ' + k, 'Not for sure: near ' + k + ', maybe more or fewer', 'No: any number from 0 to ' + n + ' is just as likely'],
  r: [share + ' of ' + n + ' is ' + k + ', so it must come out as ' + k, 'Each try is chance, so the count lands near ' + k + ', not always on it', 'It is random, so a prediction tells you nothing'],
  ok: [1, 1],
  fa: ['A prediction is a best guess, not a promise. Could the real count come out one or two away from ' + k + '?', '', 'Is getting ' + n + ' out of ' + n + ' as likely as getting ' + k + '? Some counts are much more likely than others.'],
  fr: ['Nothing forces the count to reach ' + k + '. Each try is chance.', '', 'The prediction does tell you something: where the count is likely to land. Near which number?'],
  win: 'Not for sure. ' + share + ' of ' + n + ' is ' + k + ', so ' + k + ' is the best guess. Real results land near ' + k + ': sometimes on it, often a little over or under.',
  why: () => wy(bigPic(mx(n + ' ÷ ' + (n / k) + ' = ' + k)), [share + ' of ' + n + ' is ' + k + '. That is the most likely count, so it is the best prediction.', 'Chance still decides each try, so real counts spread out around ' + k + '.'])
});
const DUE = (prompt, pic, thing, it, p, who) => tierV({
  prompt, pic,
  a: ['Yes, ' + thing + ' is more likely now', 'No, the chance is the same as always', 'No, ' + thing + ' is less likely now'],
  r: [thing[0].toUpperCase() + thing.slice(1) + ' is overdue, so it has to come soon', 'The ' + it + ' has no memory: every try starts fresh', who + ' is on an unlucky run, and runs keep going'],
  ok: [1, 1],
  fa: ['It feels like ' + thing + ' is due. But look at the ' + it + ': has anything about it changed?', '', 'A run of bad luck does not change the ' + it + '. Has anything about it changed?'],
  fr: ['“Overdue” would mean the ' + it + ' keeps count of what has happened. Can it do that?', '', 'A run is only what has already happened. Does the ' + it + ' know about it?'],
  win: 'The chance is still ' + p + '. The ' + it + ' has no memory, so what happened before changes nothing.',
  why: () => wy(pic, ['The ' + it + ' is the same object as before, so the chance is the same as before: ' + p + '.', 'It cannot remember earlier results, so nothing is ever “due”.'])
});
const NTH = (prompt, yes, no, r0, many, r2, p, fa0, whyPic) => tierV({
  prompt, a: [yes, no], r: [r0, many, r2], ok: [1, 1],
  fa: [fa0, ''],
  fr: ['Check that against real results: do they come in such a neat pattern?', '', 'Check that against real results: do they come in such a neat pattern?'],
  win: 'No. ' + p + ' does not tell you what one try will be. It tells you about many tries.',
  why: () => wy(whyPic, ['A probability does not say what happens on any one try.', many + '.'])
});
const HALF = (prompt, a, r, p, count, whyPic) => tierV({
  prompt, a, r, ok: [1, 1],
  fa: ['“It happens or it doesn’t” are two outcomes, but are they equally likely? ' + count, '', count],
  fr: ['Two outcomes only share the chance evenly when they are equally likely. ' + count, '', 'More tries make the fraction settle. Which fraction does it settle near? ' + count],
  win: 'About ' + p + ', not one half. The outcomes are not equally likely, so they do not share the chance evenly.',
  why: () => wy(val(whyPic), ['Two outcomes are only 50-50 when they are equally likely.', 'Count the equally likely outcomes instead. The fraction settles near ' + p + '.'])
});
const BIGGER = (prompt, small, big, p, thing) => tierV({
  prompt,
  q1: 'Which usually lands closer to the probability?', q2: 'Why?',
  a: ['A small sample, like ' + small, 'A large sample, like ' + big, 'Neither: size makes no difference'],
  r: ['With more ' + thing + ', lucky and unlucky runs even out', 'With fewer ' + thing + ', there is less that can go wrong', 'Every sample is random, so none is better than another'],
  ok: [1, 0],
  fa: ['Think about the graph: was the line near the dashed line after a few ' + thing + ', or after many?', '', 'Think about the graph: did the line behave the same after a few ' + thing + ' as after many?'],
  fr: ['', 'Fewer ' + thing + ' means one lucky run changes the fraction a lot. Is that safer or riskier?', 'Every sample is random, but do small and large samples jump around by the same amount?'],
  win: 'Large samples usually land closer to ' + p + '. With more ' + thing + ', the lucky and unlucky runs even out.',
  why: () => wy(simStill(JO, 10000), ['In a small sample, one lucky run moves the fraction a long way.', 'In a large sample, lucky and unlucky runs even out, so the fraction settles near the probability.'])
});
const JUMPY = (prompt, sizes, thing) => choiceV({
  prompt, items: sizes.concat('They all jump around the same amount'), ok: 0,
  fb: ['', 'Think about the graph. Was the line bumpy at the start, with few ' + thing + ', or at the end, with many?', 'Think about the graph. Was the line bumpy at the start, with few ' + thing + ', or at the end, with many?',
    'Compare the two ends of the graph. Does the line move the same amount at the start as at the end?'],
  win: sizes[0] + '. The smaller the sample, the more its fraction jumps around from one experiment to the next.',
  why: () => wy(simStill(JO, 1000), ['At the left of the graph there are only a few ' + thing + ', and the line jumps up and down.', 'At the right there are many ' + thing + ', and the line hardly moves. Small samples jump around the most.'])
});
const PCT = (frac, dec, ans, lo, digit, times) => numV({
  prompt: 'Write ' + frac + ' as a percent, to the nearest whole number.', sub: dec,
  parts: [frac + ' is about', null, '%'],
  ok: v => v === ans, sol: ans,
  fb: v => v === lo ? 'Look at the digit after ' + lo + '. It is ' + digit + ', so which way do you round?' :
    v > 100 ? 'A fraction less than one whole is less than 100%. Multiplying by 100 moves the digits two places.' :
    v < 10 ? 'Percent means out of 100. Multiply the decimal by 100.' : 'Multiply the decimal by 100, then round to the nearest whole number.',
  win: mx(times) + ', which rounds to ' + ans + '%.',
  why: () => wy(bigPic(frac + ' ≈ ' + ans + '%'), ['Percent means out of 100, so multiply the decimal by 100.', dec + ' Times 100, then rounded to the nearest whole number, gives ' + ans + '%.'])
});
const REDFRAC = (cols, col, trap, trapFb) => {
  const n = cols.length, k = cols.filter(c => SC[c][1] === col).length, g = [5, 4, 3, 2].find(d => k % d === 0 && n % d === 0) || 1;
  const same = fr(k, n) + (g > 1 ? ' = ' + fr(k / g, n / g) : '');
  return fracV({
    prompt: 'This spinner is spun 1,000 times. About what fraction of the spins land on ' + col + '?', pic: spinPic(cols, true), label: 'Fraction that land on ' + col + ' ≈',
    ok: (x, y) => x * n === k * y, sol: [k, n],
    fb(x, y) {
      if (Math.abs(x / y - trap) < 0.011) return trapFb;
      if (x * n === y) return 'That is the share for one sector. How many sectors are ' + col + '?';
      if (y === 1000) return 'About what share of the spinner is ' + col + '? The spins land on ' + col + ' in that same share.';
      return 'Count the equal sectors for the bottom number. Count the ' + col + ' sectors for the top number.';
    },
    win: col[0].toUpperCase() + col.slice(1) + ' covers ' + k + ' of the ' + n + ' equal sectors, so about ' + same + ' of the spins land on ' + col + '. The colours do not get equal shares.',
    why: () => wy(spinSvg(cols, true), ['The sectors are equally likely, not the colours. Count sectors: ' + k + ' of the ' + n + ' are ' + col + '.', 'So the chance of ' + col + ' is ' + same + ', and about that share of 1,000 spins land on ' + col + '.'])
  });
};
const PRED = (prompt, parts, ans, n, k, half, faces) => numV({
  prompt, parts, ok: v => v === ans, sol: ans,
  fb: v => v === half ? 'That is half of them. “It happens or it doesn’t” are not equal chances. ' + faces :
    v === n ? 'That would be every single one. ' + faces :
    v === k ? k + ' is the number of equal outcomes. Share the ' + n + ' tries into ' + k + ' equal groups.' :
    v === 1 ? 'One is how many you expect in ' + k + ' tries. There are ' + n + ' tries here.' : 'One out of every ' + k + ' is expected. Share ' + n + ' into ' + k + ' equal groups.',
  win: 'About ' + ans + ': ' + mx(n + ' ÷ ' + k + ' = ' + ans) + '. One out of every ' + k + ' is expected.',
  why: () => wy(bigPic(mx(n + ' ÷ ' + k + ' = ' + ans)), ['The chance is 1 out of ' + k + ', so expect about one in every ' + k + ' tries.', 'Share the ' + n + ' tries into ' + k + ' equal groups: ' + ans + ' in each.'])
});
const POOLV = f => fracV({
  prompt: 'A class pooled their rolls: 700 altogether. What fraction of the class rolls were ' + FACE[f] + '?',
  pic: () => poolSvg(f), label: 'Fraction of ' + FACE[f] + ' =',
  ok: (a, b) => a * 700 === POOL[f] * b, sol: [POOL[f], 700],
  fb(a, b) {
    if (a === 700 && b === POOL[f]) return 'Your numbers are upside down. The top number counts the ' + FACE[f] + '. The bottom number counts all the rolls.';
    if (b === 30) return '30 was your own experiment. How many rolls did the class make altogether?';
    if (b === 6) return 'The 6 on the bottom is the number of faces on the die. Use the number of rolls instead.';
    if (a !== POOL[f] && POOL.includes(a)) return 'That count belongs to a different bar. Find the bar above the die face with ' + DOTS[f] + '.';
    if (a === POOL[f]) return 'The top number is right. The bottom number is how many rolls the class made altogether.';
    return 'Fraction of ' + FACE[f] + ' = number of ' + FACE[f] + ' over number of rolls.';
  },
  win: fr(POOL[f], 700) + ': ' + POOL[f] + ' ' + FACE[f] + ' out of 700 rolls. That is about ' + (POOL[f] / 700).toFixed(3) + ', or ' + (POOL[f] / 7).toFixed(1) + '%.',
  why: () => wy(poolSvg(f), ['The top number counts the ' + FACE[f] + ': ' + POOL[f] + '. The bottom number counts every roll: 700.', mx(POOL[f] + ' ÷ 700 ≈ ' + (POOL[f] / 700).toFixed(3)) + ', which is ' + (POOL[f] / 7).toFixed(1) + '%.'])
});
const CLOSEST = P => choiceV({
  prompt: P.own ? 'Your 30 rolls or the class pool of 700: which fraction of sixes is closest to ' + SIXTH + '?' : P.lab + ' 30 rolls or the class pool of 700: which fraction of sixes is closest to ' + SIXTH + '?',
  pic: () => lanes([lane30(P), { name: 'Class pool', a: 118, b: 700 }]),
  items: () => [whose(P)[0].toUpperCase() + whose(P).slice(1) + ' 30 rolls: ' + fr(P.n, 30), 'The class pool: ' + fr(118, 700), 'They are equally close'], cls: 'dx-row3',
  ok: () => { const a = gap(P.n, 30), b = gap(118, 700); return a < b ? 0 : a > b ? 1 : 2; },
  fb: ['Read the gap label for the 30 rolls. Is the class pool’s gap bigger or smaller?', 'Read both gap labels. Is one of them 0.0%?', 'Read the two gap labels. Are they exactly the same size?'],
  win: () => P.n === 5 ? fr(5, 30) + ' is exactly ' + SIXTH + ', because 5 × 6 = 30. So the 30 rolls are closest this time: a lucky landing.'
    : 'The class pool: ' + fr(118, 700) + ' is only ' + gtxt(gap(118, 700)) + ' from ' + SIXTH + '. The 30 rolls are ' + gtxt(gap(P.n, 30)) + ' away.',
  why: () => wy(lanes([lane30(P), { name: 'Class pool', a: 118, b: 700 }]), ['The closest fraction has the smallest gap from the dashed line at ' + SIXTH + '.',
    '30 rolls: gap ' + gtxt(gap(P.n, 30)) + '. Class pool of 700: gap ' + gtxt(gap(118, 700)) + '.'])
});
const PCTRED = (res, i, lo, hi) => {
  const col = SC[res[i][0]][1], n = res[i][1];
  return { prompt: 'Challenge: a hidden spinner was spun 1,000 times. Estimate the chance of ' + col + ' as a percent.',
    why: () => wy(resRow(res), [n + ' out of 1,000 is the same as ' + (n / 10) + ' out of 100.', 'So the chance of ' + col + ' is about ' + Math.round(n / 10) + '%. An estimate from ' + lo + ' to ' + hi + ' is fine.']),
    build(stage, ctl, ctx) {
      stage.append(h(resRow(res)));
      const ans = makeAnswer(ctl, ['The chance of ' + col + ' is about', null, '%'], ctx);
      return {
        check() {
          const v = ans.value();
          if (v >= lo && v <= hi) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === n) return 'That is the count. Percent means out of 100: ' + n + ' out of 1,000 is how many out of 100?';
          if (v === Math.round(n / 100)) return 'That is out of 10. Percent means out of 100.';
          if (v === (res.length === 3 ? 33 : 50)) return 'The colours did not come up equally often. Use the count for ' + col + '.';
          return 'Use the count for ' + col + ' out of the 1,000 spins, then write it out of 100.';
        },
        win: () => n + ' out of 1,000 is about ' + Math.round(n / 10) + ' out of 100, so the chance of ' + col + ' is about ' + Math.round(n / 10) + '%.',
        won() { ans.mark('good'); ans.lock(); },
        solve() { ans.set(Math.round(n / 10)); },
        again: () => ans.again(),
        recap: () => 'The chance of ' + col + ' is about ' + Math.round(n / 10) + '%.'
      };
    } };
};
const R1 = [['r', 503], ['b', 248], ['g', 249]], R2 = [['r', 248], ['b', 502], ['g', 250]], R3 = [['r', 251], ['b', 252], ['g', 497]];
const eightDice = [3, 1, 5, 2, 4, 4, 1, 3];
const coinRow = (t, q) => '<div class="dx-dice">' + t.split('').map(c => '<span class="dx-coin">' + c + '</span>').join('') + (q ? '<span class="dx-qd">?</span>' : '') + '</div>';

const cards = [

/* 1 */ card([
  lineV({ prompt: 'A die has 6 faces. Tap the mark that shows the chance of rolling a 6.', sub: 'Games run on chance. Know the chances and you play smarter.',
    n: 6, pic: diceRow([1, 2, 3, 4, 5, 6]), it: 'rolling a 6', unit: 'face', count: 'How many of the 6 faces show a 6?',
    win: 'One face out of 6 equal faces shows a 6, so the chance is ' + SIXTH + ': one step along from 0. Unlikely, but not impossible.',
    whyT: ['The 6 faces are equally likely, and one of them is a 6. So the chance is 1 out of 6.', '“6 or not 6” is not 50-50: there is one way to roll a 6 and five ways not to.'] }),
  lineV({ prompt: 'A spinner has 8 equal sectors. One is red. Tap the mark that shows the chance of landing on red.',
    n: 8, pic: spinPic('rnnnnnnn'.split('')), it: 'landing on red', unit: 'sector', count: 'How many of the 8 sectors are red?',
    win: 'One sector out of 8 equal sectors is red, so the chance is ' + fr(1, 8) + ': one step along from 0.',
    whyT: ['The 8 sectors are equally likely, and one of them is red. So the chance is 1 out of 8.', '“Red or not red” is not 50-50: one sector is red and seven are not.'] }),
  lineV({ prompt: 'A bag holds 10 counters. One is red. Tap the mark that shows the chance of pulling out the red one.',
    n: 10, pic: '<div class="dx-dice dx-say" data-say="10 counters: 1 red and 9 grey"><span class="dx-ctr r"></span>' + '<span class="dx-ctr"></span>'.repeat(9) + '</div>', it: 'pulling out the red counter', unit: 'counter', count: 'How many of the 10 counters are red?',
    win: 'One counter out of 10 is red, so the chance is ' + fr(1, 10) + ': one step along from 0.',
    whyT: ['The 10 counters are equally likely, and one of them is red. So the chance is 1 out of 10.', '“Red or not red” is not 50-50: one counter is red and nine are not.'] })
]),

/* 2 */ card([
  PRED('You are about to roll a die 30 times. About how many sixes do you predict?', ['I predict about', null, 'sixes'], 5, 30, 6, 15, 'How many of the 6 faces show a 6?'),
  PRED('Kai will roll a die 60 times. About how many fours should Kai predict?', ['Kai should predict about', null, 'fours'], 10, 60, 6, 30, 'How many of the 6 faces show a 4?'),
  PRED('A spinner has 5 equal sectors and one is red. About how many reds in 40 spins?', ['About', null, 'reds'], 8, 40, 5, 20, 'How many of the 5 sectors are red?')
]),

/* 3 */ card([
  EXACT('You predicted 5 sixes in 30 rolls. Will you get exactly 5?', 5, 30, 'One sixth'),
  EXACT('Kai predicts 10 fours in 60 rolls. Will Kai get exactly 10?', 10, 60, 'One sixth'),
  EXACT('Zoe predicts 10 heads in 20 coin flips. Will Zoe get exactly 10?', 10, 20, 'One half')
]),

/* 4 */ card([rollOwn, rowV(JO, 3), rowV(ALI, 1)]),

/* 5 */ card([countV(ME, 5), countV(JO, 3), countV(ALI, 5)]),

/* 6 */ card([fracOfV(ME, 5), fracOfV(JO, 5), fracOfV(ALI, 5)]),

/* 7 */ card([moreV(ME), moreV(JO), moreV(ALI)]),

/* 8 */ card([
  DUE('Jo has rolled no 6 in her last 8 rolls. Is a 6 more likely on her next roll?', diceRow(eightDice, true), 'a 6', 'die', SIXTH, 'Jo'),
  DUE('Tai flips a coin and gets tails 5 times in a row. Is heads more likely on the next flip?', coinRow('TTTTT', true), 'heads', 'coin', fr(1, 2), 'Tai'),
  DUE('A spinner has 4 equal colours. Lin has not landed on red for 10 spins. Is red more likely on the next spin?', spinPic('rbgy'.split(''), true), 'red', 'spinner', fr(1, 4), 'Lin')
]),

/* 9 */ card([
  NTH('The chance of a 6 is ' + SIXTH + '. Does that mean your 6th roll will be a 6?', 'Yes, the 6th roll will be a 6', 'No, the 6th roll could be any face',
    'One sixth means one 6 in every six rolls, so it comes by roll 6', 'One sixth is about many rolls: about one sixth of them are sixes', 'A die shows each face once before any face repeats',
    SIXTH, 'Think about your own 30 rolls. Did a 6 turn up exactly once in every six rolls?', diceRow([2, 5, 2, 1, 4], true)),
  NTH('The chance of heads is ' + fr(1, 2) + '. Kai’s first flip is tails. Does that mean the 2nd flip will be heads?', 'Yes, the 2nd flip will be heads', 'No, the 2nd flip could be heads or tails',
    'One half means one head in every two flips', 'One half is about many flips: about half of them are heads', 'A coin always swaps sides from one flip to the next',
    fr(1, 2), 'Can a coin land tails twice in a row?', coinRow('T', true)),
  NTH('A spinner lands on red with a chance of ' + fr(1, 4) + '. Does that mean every 4th spin is red?', 'Yes, every 4th spin is red', 'No, any spin could be red or not',
    'One quarter means one red in every four spins', 'One quarter is about many spins: about a quarter of them are red', 'A spinner visits each colour in turn',
    fr(1, 4), 'Could a spinner land on red twice in a row, or miss red for 6 spins?', spinSvg('rbgy'.split(''), true))
], null),

/* 10 */ card([rollTwo, count2V(JO), count2V(ALI)], [sameV(ME), sameV(JO), sameV(ALI)]),

/* 11 (bridge) */ {
  bridge: true,
  prompt: 'Small experiments <b>jump around</b>. The same die gives a different number of sixes each time.',
  sub: 'The chance of a 6 did not change. Chance did the rest.',
  show(stage) {
    bridgeInit();
    stage.append(h('<div class="dx-picbox">' + tallyHtml([
      { lab: 'My first 30', n: ME.n, num: true }, { lab: 'My second 30', n: ME.n2, num: true },
      { lab: 'Jo’s first 30', n: JO.n, num: true }, { lab: 'Jo’s second 30', n: JO.n2, num: true },
      { lab: 'Ali’s first 30', n: ALI.n, num: true }, { lab: 'Ali’s second 30', n: ALI.n2, num: true }], { wide: true }) + '</div>'));
  }
},

/* 12 (bridge): movement break */ {
  bridge: true,
  prompt: 'Movement break: <b>stand up</b> and move for 5 minutes.',
  sub: 'Continue unlocks when the timer reaches 0:00.',
  show(stage) {
    bridgeInit();
    const at = S.i;
    if (!D.brk) { D.brk = Date.now() + 300000; saveD(); }
    const box = h('<div class="dx-brk"><div class="dx-timer" role="timer" aria-label="Time left in the break"></div><ol class="dx-steps">' +
      '<li class="dx-say">Stand up and push your chair in.</li><li class="dx-say">Reach up tall, then touch your toes. Do it 5 times.</li><li class="dx-say">Walk one slow lap of the room, then sit back down.</li></ol><p class="dx-brk-n" aria-live="polite"></p></div>');
    stage.append(box);
    const tm = $('.dx-timer', box), note = $('.dx-brk-n', box);
    const left = () => Math.max(0, Math.ceil((D.brk - Date.now()) / 1000));
    const paint = () => { const s = left(); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const over = () => { note.textContent = 'Break over. Sit down and press Continue.'; };
    paint();
    if (left() === 0) return over();
    // The frame ticks a bridge off as soon as it opens. Take that back until the countdown ends.
    setTimeout(() => { if (S.i !== at || !box.isConnected || left() === 0) return; S.done[at] = false; S.first[at] = false; primary.disabled = true; drawProgress(); save(); }, 0);
    const iv = setInterval(() => {
      if (!box.isConnected) return clearInterval(iv);
      paint();
      if (left() > 0) return;
      clearInterval(iv); over();
      S.done[at] = true; S.first[at] = true; primary.disabled = false; drawProgress(); save();
    }, 250);
  }
},

/* 13 */ card([simV(100, ME, SIM100), simV(100, JO, SIM100), simV(100, RIA, SIM100)]),

/* 14 */ card([simV(1000, ME, SIM1000), simV(1000, JO, SIM1000), simV(1000, RIA, SIM1000)]),

/* 15 */ card([simV(10000, ME, SIM10K), simV(10000, JO, SIM10K), simV(10000, RIA, SIM10K)]),

/* 16 */ card([POOLV(5), POOLV(0), POOLV(3)]),

/* 17 */ card([
  JUMPY('You repeat each experiment many times. Which one’s fraction of sixes jumps around the most?', ['30 rolls', '700 rolls', '10,000 rolls'], 'rolls'),
  JUMPY('You repeat each coin experiment many times. Which one’s fraction of heads jumps around the most?', ['10 flips', '200 flips', '5,000 flips'], 'flips'),
  JUMPY('You repeat each spinner experiment many times. Which one’s fraction of reds jumps around the most?', ['20 spins', '400 spins', '8,000 spins'], 'spins')
]),

/* 18 */ card([
  tierV({ prompt: 'You roll 10,000 times again. Will you get exactly 1,667 sixes?', sub: '10,000 ÷ 6 is about 1,667.',
    a: ['Yes, exactly 1,667', 'No, but close to 1,667', 'No: it could be anywhere from 0 to 10,000'],
    r: ['The chance is one sixth, so the count has to match it', 'Chance makes every run a little different, so it lands near, not on', 'Dice are random, so every count is equally likely'],
    ok: [1, 1],
    fa: ['10,000 ÷ 6 does not even come out as a whole number. And does chance ever promise an exact count?', '', 'Look at your graph: after 10,000 rolls, was the line far from the dashed line, or near it?'],
    fr: ['Did your 30 rolls have to match one sixth exactly? Chance does not force a count.', '', 'Is 10,000 sixes in a row as likely as about 1,667? Look at where your graph ended.'],
    win: () => 'No, but close. 10,000 ÷ 6 = 1,666.7, so the count lands near 1,667, not on it. Your own 10,000 rolls gave ' + nf(simN(10000).s) + ' sixes.',
    why: () => wy(simStill(ME, 10000), ['10,000 ÷ 6 = 1,666.7, which is not a whole number, so no run can hit one sixth exactly.', 'Your 10,000 rolls gave ' + nf(simN(10000).s) + ' sixes: near 1,667. Another run would land near it again, on a different number.']) }),
  tierV({ prompt: 'Mia rolls a die 600 times. Will Mia get exactly 100 sixes?', sub: '600 ÷ 6 = 100.',
    a: ['Yes, exactly 100', 'Not for sure, but close to 100', 'No: it could be anywhere from 0 to 600'],
    r: ['The chance is one sixth, so the count has to match it', 'Chance makes every run a little different, so it lands near 100', 'Dice are random, so every count is equally likely'],
    ok: [1, 1],
    fa: ['Did your own 30 rolls give exactly 5 sixes every time? Chance does not promise an exact count.', '', 'Is 600 sixes in a row as likely as about 100?'],
    fr: ['Chance does not force a count. Did your 30 rolls have to match one sixth exactly?', '', 'Is 600 sixes in a row as likely as about 100?'],
    win: 'Not for sure, but close. 600 ÷ 6 = 100 is the best guess, and real counts land near it: 96 or 105 would be no surprise.',
    why: () => wy(bigPic(mx('600 ÷ 6 = 100')), ['One sixth of 600 is 100, so 100 is the best prediction.', 'Chance decides every roll, so real counts land near 100, not always on it.']) }),
  tierV({ prompt: 'Noah flips a coin 1,000 times. Will Noah get exactly 500 heads?', sub: '1,000 ÷ 2 = 500.',
    a: ['Yes, exactly 500', 'Not for sure, but close to 500', 'No: it could be anywhere from 0 to 1,000'],
    r: ['The chance is one half, so the count has to match it', 'Chance makes every run a little different, so it lands near 500', 'Coins are random, so every count is equally likely'],
    ok: [1, 1],
    fa: ['Chance does not promise an exact count. Could 1,000 flips give 497 heads?', '', 'Is 1,000 heads in a row as likely as about 500?'],
    fr: ['Chance does not force a count. Could 1,000 flips give 497 heads?', '', 'Is 1,000 heads in a row as likely as about 500?'],
    win: 'Not for sure, but close. 1,000 ÷ 2 = 500 is the best guess, and real counts land near it: 489 or 512 would be no surprise.',
    why: () => wy(bigPic(mx('1,000 ÷ 2 = 500')), ['One half of 1,000 is 500, so 500 is the best prediction.', 'Chance decides every flip, so real counts land near 500, not always on it.']) })
]),

/* 19 */ card([
  HALF('Kim says, “It is a 6 or not a 6, so after 10,000 rolls about half are sixes.” Is Kim right?',
    ['Yes: about one half are sixes', 'No: about one sixth are sixes', 'No: about one third are sixes'],
    ['There are two outcomes: a 6 or not a 6', 'There are 6 equally likely faces, and one is a 6', 'With that many rolls, everything evens out to a half'],
    SIXTH, 'How many faces show a 6, and how many do not?', () => simStill(ME, 10000)),
  HALF('A spinner has 5 equal sectors and one is red. Ben says, “Red or not red, so after 5,000 spins about half are red.” Is Ben right?',
    ['Yes: about one half are red', 'No: about one fifth are red', 'No: about one quarter are red'],
    ['There are two outcomes: red or not red', 'There are 5 equally likely sectors, and one is red', 'With that many spins, everything evens out to a half'],
    fr(1, 5), 'How many sectors are red, and how many are not?', spinSvg('rnnnn'.split(''))),
  HALF('A bag holds 1 red counter and 9 grey ones. Counters are pulled out and put back 2,000 times. Eve says, “Red or not red, so about half are red.” Is Eve right?',
    ['Yes: about one half are red', 'No: about one tenth are red', 'No: about one ninth are red'],
    ['There are two outcomes: red or not red', 'There are 10 equally likely counters, and one is red', 'With that many pulls, everything evens out to a half'],
    fr(1, 10), 'How many counters are red, and how many are not?', '<div class="dx-dice"><span class="dx-ctr r"></span>' + '<span class="dx-ctr"></span>'.repeat(9) + '</div>')
]),

/* 20 */ card([
  REDFRAC('rrbg'.split(''), 'red', 1 / 3,
    'There are 3 colours, but they do not get equal shares of the spinner. Count the equal sectors, then count the red ones.'),
  REDFRAC('bbbr'.split(''), 'blue', 1 / 2,
    'There are 2 colours, but they do not get equal shares of the spinner. Count the equal sectors, then count the blue ones.'),
  REDFRAC('gggrb'.split(''), 'green', 1 / 3,
    'There are 3 colours, but they do not get equal shares of the spinner. Count the equal sectors, then count the green ones.')
]),

/* 21 */ card([
  PCT(SIXTH, '1 ÷ 6 = 0.1666…', 17, 16, 6, '0.1666… × 100 = 16.66…'),
  PCT(fr(1, 3), '1 ÷ 3 = 0.3333…', 33, 33, 3, '0.3333… × 100 = 33.33…'),
  PCT(fr(2, 3), '2 ÷ 3 = 0.6666…', 67, 66, 6, '0.6666… × 100 = 66.66…')
]),

/* 22 (bridge) */ {
  bridge: true,
  prompt: 'The more rolls, the closer the fraction of sixes <b>settles</b> to the probability, ' + SIXTH + '.',
  sub: 'Small samples jump around. Big samples settle.',
  show(stage) {
    bridgeInit();
    stage.append(h('<div class="dx-picbox dx-brg">' + simStill(ME, 10000) + '</div>'));
  }
},

/* 23 */ card([senV(ME), senV(JO), senV(RIA)]),

/* 24 */ card([
  claimsV('Three students talk about rolling a die. Agree or disagree with each one.', [
    { who: 'Leo', say: '“I have rolled no 6 for ages, so the die is due a 6.”', agree: false, hint: 'Can a die keep track of what it has rolled?', why: 'The die has no memory. The chance stays the same.' },
    { who: 'Mia', say: '“A chance of ' + SIXTH + ' means one 6 in every six rolls.”', agree: false, hint: 'Did your own sixes turn up exactly once in every six rolls?', why: 'The chance describes many rolls, not each set of six.' },
    { who: 'Tan', say: '“More rolls bring the fraction of sixes closer to ' + SIXTH + '.”', agree: true, hint: 'Think about the right-hand end of your 10,000-roll graph.', why: 'More rolls settle closer to the probability.' }
  ], 'Only Tan is right. The die has no memory, and one sixth describes many rolls, not each set of six.', () => simStill(ME, 10000),
    ['Nothing is ever “due”, and a chance of ' + SIXTH + ' does not promise one 6 in each set of six rolls.', 'What it does promise: over more and more rolls, the fraction of sixes settles near ' + SIXTH + '.']),
  claimsV('Three students talk about flipping a coin. Agree or disagree with each one.', [
    { who: 'Ava', say: '“After 1,000 flips the fraction of heads is usually nearer ' + fr(1, 2) + ' than after 10 flips.”', agree: true, hint: 'What did more rolls do to your fraction of sixes?', why: 'More flips settle closer to the probability.' },
    { who: 'Ben', say: '“Four tails in a row means heads is due next.”', agree: false, hint: 'Can a coin remember its last four flips?', why: 'The coin has no memory. Heads is still one half.' },
    { who: 'Cal', say: '“A chance of ' + fr(1, 2) + ' means exactly 5 heads in every 10 flips.”', agree: false, hint: 'Would 10 real flips always give exactly 5 heads?', why: 'One half describes many flips. Ten flips jump around.' }
  ], 'Only Ava is right. The coin has no memory, and one half describes many flips, not every set of 10.', coinRow('TTTT', true),
    ['Nothing is ever “due”, and a chance of ' + fr(1, 2) + ' does not promise 5 heads in each set of 10 flips.', 'Over more and more flips, the fraction of heads settles near ' + fr(1, 2) + '.']),
  claimsV('A spinner has 4 equal sectors: red, blue, green and yellow. Agree or disagree with each student.', [
    { who: 'Dee', say: '“Red or not red: two outcomes, so the chance of red is ' + fr(1, 2) + '.”', agree: false, hint: 'How many of the 4 equal sectors are red?', why: 'One of 4 equal sectors is red: one quarter.' },
    { who: 'Eli', say: '“No red for 6 spins, but the chance of red next spin is still ' + fr(1, 4) + '.”', agree: true, hint: 'Does the spinner remember its last 6 spins?', why: 'The spinner has no memory.' },
    { who: 'Fay', say: '“In 400 spins I expect about 100 reds, but not exactly 100.”', agree: true, hint: 'What is one quarter of 400? Would real spins always land exactly on it?', why: 'One quarter of 400 is 100, and results land near it.' }
  ], 'Eli and Fay are right. Red is 1 of 4 equal sectors, the spinner has no memory, and results land near the prediction.', spinSvg('rbgy'.split(''), true),
    ['Red is 1 of 4 equally likely sectors, so its chance is ' + fr(1, 4) + ', not ' + fr(1, 2) + '.', 'The spinner has no memory, and 400 spins land near 100 reds, not always on it.'])
]),

/* 25 */ card([
  tierV({ prompt: 'Why did your 30 rolls and your 10,000 rolls give different fractions of sixes?',
    q1: 'Why are the two fractions different?', q2: 'What happens to the fraction as you roll more?',
    a: ['The die changed between experiments', 'Chance: every set of rolls comes out a little different', 'A counting mistake: they should be equal'],
    r: ['It settles closer to ' + SIXTH, 'It drifts further from ' + SIXTH, 'Nothing: more rolls make no difference'],
    ok: [1, 0],
    fa: ['It was the same die every time, with the same 6 faces. What else decides each roll?', '', 'Your two sets of 30 rolls were counted for you. Did they have to match?'],
    fr: ['', 'Look at the right-hand end of your graph. Is the line moving away from the dashed line, or staying near it?', 'Compare the left and right ends of your graph. Does the line behave the same at both ends?'],
    win: 'Chance makes every set of rolls come out a little different. The more rolls, the closer the fraction settles to ' + SIXTH + '.',
    why: () => wy(simStill(ME, 10000), ['The die never changes. Chance makes each set of rolls a little different.', 'Small sets jump around a lot. As the rolls pile up, the fraction settles near ' + SIXTH + '.']) }),
  tierV({ prompt: 'Why do 20 coin flips and 5,000 coin flips give different fractions of heads?',
    q1: 'Why are the two fractions different?', q2: 'What happens to the fraction as you flip more?',
    a: ['The coin changed between experiments', 'Chance: every set of flips comes out a little different', 'A counting mistake: they should be equal'],
    r: ['It settles closer to ' + fr(1, 2), 'It drifts further from ' + fr(1, 2), 'Nothing: more flips make no difference'],
    ok: [1, 0],
    fa: ['It is the same coin, with the same two sides. What else decides each flip?', '', 'Would two sets of 20 flips have to give the same number of heads?'],
    fr: ['', 'Think about your dice graph. Did the line move away from the dashed line as the rolls piled up?', 'Think about your dice graph. Did the line behave the same at both ends?'],
    win: 'Chance makes every set of flips come out a little different. The more flips, the closer the fraction settles to ' + fr(1, 2) + '.',
    why: () => wy(simStill(JO, 10000), ['The coin never changes. Chance makes each set of flips a little different.', 'It works like the dice graph: small sets jump around, and big sets settle near the probability.']) }),
  tierV({ prompt: 'Why do 40 spins and 4,000 spins of the same spinner give different fractions of reds?',
    q1: 'Why are the two fractions different?', q2: 'What happens to the fraction as you spin more?',
    a: ['The spinner changed between experiments', 'Chance: every set of spins comes out a little different', 'A counting mistake: they should be equal'],
    r: ['It settles closer to the probability of red', 'It drifts further from the probability of red', 'Nothing: more spins make no difference'],
    ok: [1, 0],
    fa: ['It is the same spinner, with the same sectors. What else decides each spin?', '', 'Would two sets of 40 spins have to give the same number of reds?'],
    fr: ['', 'Think about your dice graph. Did the line move away from the dashed line as the rolls piled up?', 'Think about your dice graph. Did the line behave the same at both ends?'],
    win: 'Chance makes every set of spins come out a little different. The more spins, the closer the fraction settles to the probability.',
    why: () => wy(simStill(JO, 10000), ['The spinner never changes. Chance makes each set of spins a little different.', 'It works like the dice graph: small sets jump around, and big sets settle near the probability.']) })
]),

/* 26 */ card([CLOSEST(ME), CLOSEST(JO), CLOSEST(RIA)]),

/* 27 */ card([
  BIGGER('Why is a big pool of rolls usually closer to ' + SIXTH + ' than one student’s 30 rolls?', '30 rolls', '700 rolls', 'the probability', 'rolls'),
  BIGGER('Why are 2,000 coin flips usually closer to ' + fr(1, 2) + ' heads than 20 flips?', '20 flips', '2,000 flips', 'the probability', 'flips'),
  BIGGER('Why are 4,000 spins usually closer to the probability of red than 40 spins?', '40 spins', '4,000 spins', 'the probability', 'spins')
]),

/* 28: challenge */ card([PCTRED(R1, 0, 48, 52), PCTRED([['r', 748], ['b', 252]], 0, 73, 77), PCTRED([['r', 199], ['b', 801]], 1, 78, 82)], [
  spinV({ prompt: 'Which spinner made these results?', res: R1, spins: QUARTERS.slice(0, 4), ok: 0,
    fb: ['', 'Equal thirds would give about 333 of each colour. Which colour came up about half the time?', 'On this spinner blue has 2 of the 4 sectors, so blue would come up most. Which colour came up most?', 'This spinner has no green, but green came up 249 times.'],
    win: 'Red came up about half the time, so 2 of the 4 sectors are red. Blue and green came up about a quarter each: 1 sector each.',
    whyT: ['503 out of 1,000 is about one half, so red needs half the spinner: 2 of 4 sectors.', '248 and 249 are each about one quarter, so blue and green get 1 sector each.'] }),
  spinV({ prompt: 'A new hidden spinner. Which spinner made these results?', res: R2, spins: ['bbrg', 'rbg', 'rrbg', 'rrbb'], ok: 0,
    fb: ['', 'Equal thirds would give about 333 of each colour. Which colour came up about half the time?', 'On this spinner red has 2 of the 4 sectors, so red would come up most. Which colour came up most?', 'This spinner has no green, but green came up 250 times.'],
    win: 'Blue came up about half the time, so 2 of the 4 sectors are blue. Red and green came up about a quarter each: 1 sector each.',
    whyT: ['502 out of 1,000 is about one half, so blue needs half the spinner: 2 of 4 sectors.', '248 and 250 are each about one quarter, so red and green get 1 sector each.'] }),
  spinV({ prompt: 'A new hidden spinner. Which spinner made these results?', res: R3, spins: ['ggrb', 'rbg', 'rrbg', 'ggbb'], ok: 0,
    fb: ['', 'Equal thirds would give about 333 of each colour. Which colour came up about half the time?', 'On this spinner red has 2 of the 4 sectors, so red would come up most. Which colour came up most?', 'This spinner has no red, but red came up 251 times.'],
    win: 'Green came up about half the time, so 2 of the 4 sectors are green. Red and blue came up about a quarter each: 1 sector each.',
    whyT: ['497 out of 1,000 is about one half, so green needs half the spinner: 2 of 4 sectors.', '251 and 252 are each about one quarter, so red and blue get 1 sector each.'] })
]),

/* 29: challenge */ card([
  spinV({ prompt: 'Challenge: 1,000 spins of a hidden spinner with 10 equal sectors. Which spinner made these results?', res: [['r', 603], ['b', 296], ['g', 101]], spins: TENS, ok: 0,
    fb: ['', 'With 5 of 10 sectors red you would expect about 500 reds. How many reds were there?', 'Here blue and green have 2 sectors each, so they would come up about equally often. Did they?', 'Here red and blue have 4 sectors each, so they would come up about equally often. Did they?'],
    win: 'About 600 red, 300 blue and 100 green in 1,000 spins means 6 red, 3 blue and 1 green sector out of 10.',
    whyT: ['Each of the 10 sectors should come up about 100 times in 1,000 spins.', '603 is about 6 lots of 100, 296 about 3 lots and 101 about 1 lot: 6 red, 3 blue, 1 green.'] }),
  spinV({ prompt: 'A new hidden spinner with 10 equal sectors. Which spinner made these results?', res: [['r', 398], ['b', 403], ['g', 199]], spins: TENS, ok: 3,
    fb: ['With 6 of 10 sectors red you would expect about 600 reds. How many reds were there?', 'With 5 of 10 sectors red you would expect about 500 reds. How many reds were there?', 'Here blue and green have 2 sectors each, so they would come up about equally often. Did they?', ''],
    win: 'About 400 red, 400 blue and 200 green in 1,000 spins means 4 red, 4 blue and 2 green sectors out of 10.',
    whyT: ['Each of the 10 sectors should come up about 100 times in 1,000 spins.', '398 and 403 are each about 4 lots of 100, and 199 is about 2 lots: 4 red, 4 blue, 2 green.'] }),
  spinV({ prompt: 'A new hidden spinner with 10 equal sectors. Which spinner made these results?', res: [['r', 502], ['b', 297], ['g', 201]], spins: TENS, ok: 1,
    fb: ['With 6 of 10 sectors red you would expect about 600 reds. How many reds were there?', '', 'Here blue and green have 2 sectors each, so they would come up about equally often. Did they?', 'Here red and blue have 4 sectors each, so they would come up about equally often. Did they?'],
    win: 'About 500 red, 300 blue and 200 green in 1,000 spins means 5 red, 3 blue and 2 green sectors out of 10.',
    whyT: ['Each of the 10 sectors should come up about 100 times in 1,000 spins.', '502 is about 5 lots of 100, 297 about 3 lots and 201 about 2 lots: 5 red, 3 blue, 2 green.'] })
])
];

const SECTIONS = [[0, 'Predict'], [3, 'My experiment'], [11, 'Movement break'], [12, 'More rolls'], [22, 'Explain it'], [25, 'Exit'], [27, 'Challenge']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  freeHold(); stopSpeak(); LIVE = null;
  const ks = scored(), firsts = ks.filter(k => S.first[k]).length;
  promptEl.innerHTML = 'Well done. Now open the <b>Blooket 7.3</b> link on Daymap.';
  subEl.hidden = false; subEl.innerHTML = 'Right on the first try: <b>' + firsts + ' out of ' + ks.length + '</b>. Four ideas to keep:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = inner => '<svg viewBox="0 0 40 40" aria-hidden="true">' + inner + '</svg>';
  const ax = '<path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M4 22H38" fill="none" stroke="#2B2D2F" stroke-width="1.5" stroke-dasharray="2.5 2.5"/>';
  const ln = d => '<path d="' + d + '" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + art(dieG(4, 4, 32, 6)) + '</span><span class="dx-say">A probability tells you about many rolls, not about one roll.</span></li>' +
    '<li><span class="art">' + art(ax + ln('M6 8L10 30L14 12L18 28L22 16L26 26')) + '</span><span class="dx-say">Small samples jump around: 30 rolls can give 3 sixes one time and 8 the next.</span></li>' +
    '<li><span class="art">' + art(ax + ln('M6 8L9 30L12 14L16 26L20 20L26 23L36 22')) + '</span><span class="dx-say">More trials settle near the probability: 10,000 rolls land close to one sixth.</span></li>' +
    '<li><span class="art">' + art(dieG(4, 4, 32, 0) + '<text x="20" y="27" text-anchor="middle" font-size="20" font-weight="700" fill="#2B2D2F">?</text>') + '</span><span class="dx-say">The die has no memory. A 6 is never “due”.</span></li></ul>'));
  addSpeak();
}
