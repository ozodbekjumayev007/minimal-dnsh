'use strict';
/* DNSh minimallashtirish: hisoblash yadrosi (DOM ga bog'liq emas).
   Term (elementar konyunksiya) = '0','1','-' dan iborat satr; '-' = o'zgaruvchi qatnashmaydi. */
const Logic = (() => {
  const MAXN = 5;
  const pc = s => [...s].filter(c => c !== '-').length;            // rang (belgilar soni)
  const c1 = s => [...s].filter(c => c === '1').length;
  const bits = (m, n) => m.toString(2).padStart(n, '0');
  const covers = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== '-' && a[i] !== b[i]) return false; return true; }; // a ⊇ b
  // yutilish: K ∨ KM = K, takror: K ∨ K = K. Qaysi had qaysi hadga yutilgani yoziladi.
  const absorbT = arr => {
    const seen = new Set(), u = [], dup = [];
    arr.forEach(t => { if (seen.has(t)) dup.push(t); else { seen.add(t); u.push(t); } });
    u.sort((p, q) => pc(p) - pc(q));
    const kept = [], removed = [];
    for (const t of u) { const k = kept.find(k => covers(k, t)); if (k) removed.push({ t, by: k }); else kept.push(t); }
    return { kept, dup, removed };
  };
  const absorb = arr => absorbT(arr).kept;
  const points = t => { let r = ['']; for (const c of t) r = c === '-' ? r.flatMap(s => [s + '0', s + '1']) : r.map(s => s + c); return r.sort(); };
  const evalDnf = (ts, n) => { const o = new Uint8Array(1 << n); for (const t of ts) for (const p of points(t)) o[parseInt(p, 2)] = 1; return o; };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const defNames = n => n <= 4 ? ['x', 'y', 'z', 'u'].slice(0, n) : Array.from({ length: n }, (_, i) => 'x' + (i + 1));

  /* ---------- ko'rsatish ---------- */
  const vn = s => /^[A-Za-z]\d+$/.test(s) ? s[0] + '<sub>' + s.slice(1) + '</sub>' : s;
  const fmt = (t, N) => { let r = ''; for (let i = 0; i < t.length; i++) { if (t[i] === '1') r += vn(N[i]); else if (t[i] === '0') r += '<o>' + vn(N[i]) + '</o>'; } return r || '1'; };
  const fmtD = (ts, N) => ts.length ? ts.map(t => fmt(t, N)).join(' ∨ ') : '0';

  /* ---------- formula tahlili ---------- */
  function parseExpr(src) {
    const sub = '₀₁₂₃₄₅₆₇₈₉';
    src = src.normalize('NFD').replace(/[\u0304\u0305\u00af]/g, "'").replace(/[₀-₉]/g, c => sub.indexOf(c));
    const toks = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[A-Za-z]/.test(c)) { let j = i + 1; while (j < src.length && /\d/.test(src[j])) j++; toks.push({ t: 'v', v: src.slice(i, j) }); i = j; continue; }
      if (c === '0' || c === '1') toks.push({ t: 'c', v: +c });
      else if (c === '(' || c === ')') toks.push({ t: c });
      else if ('!¬~'.includes(c)) toks.push({ t: '!' });
      else if ("'’`".includes(c)) toks.push({ t: "'" });
      else if ('∨+|'.includes(c)) toks.push({ t: '|' });
      else if ('∧&*·'.includes(c)) toks.push({ t: '&' });
      else throw new Error('Noma’lum belgi: «' + c + '»');
      i++;
    }
    let p = 0;
    const peek = () => toks[p];
    const sf = t => t && (t.t === 'v' || t.t === 'c' || t.t === '(' || t.t === '!');
    const expr = () => { const l = [term()]; while (peek() && peek().t === '|') { p++; l.push(term()); } return l.length > 1 ? { k: 'o', l } : l[0]; };
    const term = () => { const l = [factor()]; while (peek() && (peek().t === '&' || sf(peek()))) { if (peek().t === '&') p++; l.push(factor()); } return l.length > 1 ? { k: 'a', l } : l[0]; };
    const factor = () => {
      const t = toks[p++]; if (!t) throw new Error('Ifoda tugallanmagan');
      let a;
      if (t.t === '!') a = { k: 'n', a: factor() };
      else if (t.t === 'v') a = { k: 'v', n: t.v };
      else if (t.t === 'c') a = { k: 'c', v: t.v };
      else if (t.t === '(') { a = expr(); if (!toks[p] || toks[p].t !== ')') throw new Error('Qavs yopilmagan'); p++; }
      else throw new Error('Kutilmagan belgi ifodada');
      while (peek() && peek().t === "'") { p++; a = { k: 'n', a }; }
      return a;
    };
    const ast = expr();
    if (p < toks.length) throw new Error('Ifodada ortiqcha belgi yoki yopuvchi qavs bor');
    return ast;
  }
  const collect = (a, s = new Set()) => { if (a.k === 'v') s.add(a.n); else if (a.k === 'n') collect(a.a, s); else if (a.l) a.l.forEach(x => collect(x, s)); return s; };
  const ev = (a, e) => a.k === 'v' ? e[a.n] : a.k === 'c' ? a.v : a.k === 'n' ? 1 - ev(a.a, e) : a.k === 'a' ? +a.l.every(x => ev(x, e)) : +a.l.some(x => ev(x, e));
  const orderVars = vs => { const pr = 'xyzu'; return vs.every(v => v.length === 1 && pr.includes(v)) ? [...vs].sort((a, b) => pr.indexOf(a) - pr.indexOf(b)) : [...vs].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); };
  function dnfTerms(ast, N) {
    const n = N.length, lit = a => a.k === 'v' ? [a.n, '1'] : (a.k === 'n' && a.a.k === 'v') ? [a.a.n, '0'] : null, out = [], dr = 0;
    for (const t of ast.k === 'o' ? ast.l : [ast]) {
      const s = Array(n).fill('-'); let bad = false;
      for (const l of t.k === 'a' ? t.l : [t]) { const q = lit(l); if (!q) return null; const i = N.indexOf(q[0]); if (s[i] !== '-' && s[i] !== q[1]) bad = true; s[i] = q[1]; }
      if (!bad) out.push(s.join('')); else dr++;
    }
    out.dropped = dr; return out;
  }

  /* ---------- kirish ---------- */
  const make = (n, names, f, start, startKind) => {
    const ones = []; f.forEach((v, m) => { if (v) ones.push(m); });
    return { n, names, f, ones, start: start || ones.map(m => bits(m, n)), startKind: start ? 'dnf' : 'sdnf', dropped: start ? (start.dropped || 0) : 0 };
  };
  function parse(mode, text) {
    if (!text.trim()) throw new Error('Maydon bo‘sh. Ma’lumot kiriting.');
    if (mode === 'v') {
      const s = text.replace(/[\s,;()]/g, '');
      if (!/^[01]+$/.test(s)) throw new Error('Vektorda faqat 0 va 1 bo‘lishi kerak.');
      const n = Math.log2(s.length);
      if (!Number.isInteger(n) || n < 1) throw new Error('Vektor uzunligi 2ⁿ bo‘lishi kerak (2, 4, 8, 16, 32). Sizda: ' + s.length + ' ta qiymat.');
      if (n > MAXN) throw new Error('Eng ko‘pi bilan ' + MAXN + ' ta o‘zgaruvchi qo‘llab-quvvatlanadi.');
      return make(n, defNames(n), [...s].map(Number));
    }
    if (mode === 's') {
      const tk = text.includes('(') ? [...text.matchAll(/\(([^)]*)\)/g)].map(m => m[1].replace(/[^01]/g, '')) : text.split(/[\s,;]+/).filter(Boolean);
      if (!tk.length || tk.some(t => !/^[01]+$/.test(t))) throw new Error('To‘plamlar faqat 0 va 1 dan iborat bo‘lsin, masalan: 001, 011, 110');
      const n = tk[0].length;
      if (tk.some(t => t.length !== n)) throw new Error('Barcha to‘plamlar bir xil uzunlikda bo‘lishi kerak.');
      if (n > MAXN) throw new Error('Eng ko‘pi bilan ' + MAXN + ' ta o‘zgaruvchi qo‘llab-quvvatlanadi.');
      const f = Array(1 << n).fill(0); tk.forEach(t => f[parseInt(t, 2)] = 1);
      return make(n, defNames(n), f);
    }
    const ast = parseExpr(text), vs = [...collect(ast)];
    if (!vs.length) throw new Error('Ifodada kamida bitta o‘zgaruvchi bo‘lishi kerak.');
    if (vs.length > MAXN) throw new Error('Eng ko‘pi bilan ' + MAXN + ' ta o‘zgaruvchi qo‘llab-quvvatlanadi.');
    const N = orderVars(vs), n = N.length, f = [];
    for (let m = 0; m < 1 << n; m++) { const e = {}; N.forEach((v, i) => e[v] = (m >> (n - 1 - i)) & 1); f.push(ev(ast, e)); }
    const st = dnfTerms(ast, N);
    return make(n, N, f, st && st.length ? st : null);
  }

  /* ---------- Mak-Klaski ---------- */
  function mccluskey(n, ones) {
    const levels = [], primes = []; let cur = ones.map(m => ({ s: bits(m, n), m: [m] }));
    while (cur.length) {
      const g = {}; cur.forEach(t => (g[c1(t.s)] = g[c1(t.s)] || []).push(t));
      const used = new Set(), nx = new Map();
      for (const k of Object.keys(g).map(Number)) {
        if (!g[k + 1]) continue;
        for (const a of g[k]) for (const b of g[k + 1]) {
          let d = -1, cnt = 0;
          for (let i = 0; i < n; i++) if (a.s[i] !== b.s[i]) { if (a.s[i] === '-' || b.s[i] === '-') { cnt = 9; break; } cnt++; d = i; }
          if (cnt !== 1) continue;
          const s = a.s.slice(0, d) + '-' + a.s.slice(d + 1);
          used.add(a.s); used.add(b.s);
          if (!nx.has(s)) nx.set(s, { s, m: [...new Set([...a.m, ...b.m])].sort((x, y) => x - y) });
        }
      }
      levels.push({ items: [...cur].sort((a, b) => c1(a.s) - c1(b.s) || (a.s < b.s ? -1 : 1)), used });
      primes.push(...cur.filter(t => !used.has(t.s)).map(t => t.s));
      cur = [...nx.values()];
    }
    return { levels, primes };
  }

  /* ---------- Bleyk ---------- */
  function consensus(a, b) {
    let o = 0, r = '';
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== '-' && b[i] !== '-' && a[i] !== b[i]) { o++; r += '-'; } else r += a[i] !== '-' ? a[i] : b[i];
    }
    return o === 1 ? r : null;
  }
  function blake(terms) {
    const first = absorbT(terms); let T = first.kept; const rounds = [];
    for (;;) {
      const pairs = [], add = [];
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const c = consensus(T[i], T[j]); if (!c) continue;
        const old = T.some(k => covers(k, c));
        pairs.push({ a: T[i], b: T[j], c, old });
        if (!old && !add.includes(c)) add.push(c);
      }
      if (!add.length) return { first, rounds, result: T, last: pairs };
      const ab = absorbT([...T, ...add]);
      rounds.push({ pairs, added: add, removed: ab.removed, T: ab.kept }); T = ab.kept;
    }
  }

  /* ---------- Nelson ---------- */
  function nelson(n, f) {
    const zeros = []; f.forEach((v, m) => { if (!v) zeros.push(bits(m, n)); });
    let P = ['-'.repeat(n)]; const steps = [];
    for (const z of zeros) {
      const raw = []; let zero = 0, idem = 0;
      for (const t of P) for (let i = 0; i < n; i++) {
        const v = z[i] === '0' ? '1' : '0';
        if (t[i] === '-') raw.push(t.slice(0, i) + v + t.slice(i + 1));
        else if (t[i] === v) { raw.push(t); idem++; }      // xx = x
        else zero++;                                        // xx̄ = 0
      }
      const ab = absorbT(raw); P = ab.kept;
      steps.push({ z, zero, idem, dup: ab.dup.length, removed: ab.removed, raw: raw.length <= 60 ? raw : null, T: P });
      if (P.length > 30000) throw new Error('Nelson usulida ifoda juda kattalashib ketdi (bu usul bu funksiya uchun og‘ir).');
    }
    return { zeros, steps, result: P };
  }

  /* ---------- Petrik ---------- */
  function petrick(primes, ones, n) {
    const seen = new Set(), clauses = [];
    ones.forEach(m => { const b = bits(m, n), c = primes.map((p, i) => covers(p, b) ? i : -1).filter(i => i >= 0), k = c.join(); if (!seen.has(k)) { seen.add(k); clauses.push(c); } });
    const pcB = x => { let c = 0; while (x) { c += Number(x & 1n); x >>= 1n; } return c; };
    let P = [0n];
    for (const c of [...clauses].sort((a, b) => a.length - b.length)) {
      const nx = new Set(); for (const p of P) for (const i of c) nx.add(p | (1n << BigInt(i)));
      const arr = [...nx].map(v => [v, pcB(v)]).sort((a, b) => a[1] - b[1]), kept = [];
      for (const [v] of arr) if (!kept.some(k => (k & v) === k)) kept.push(v);
      P = kept;
      if (P.length > 50000) throw new Error('Petrik ifodasi juda katta.');
    }
    return { clauses, sets: P.map(v => primes.map((_, i) => i).filter(i => (v >> BigInt(i)) & 1n)) };
  }

  /* ---------- yechish va tekshirish ---------- */
  function solve(pb) {
    const { n, f, ones } = pb, R = { pb };
    if (!ones.length) { R.zero = true; return R; }
    R.qm = mccluskey(n, ones);
    R.primes = [...R.qm.primes].sort();
    R.blake = blake(pb.start);
    try { R.nelson = nelson(n, f); } catch (e) { R.nelsonErr = e.message; }
    R.pet = petrick(R.primes, ones, n);
    const cost = s => s.reduce((a, i) => a + pc(R.primes[i]), 0);
    R.tup = R.pet.sets.map(s => ({ s, c: cost(s) })).sort((a, b) => a.c - b.c || a.s.length - b.s.length || (a.s.join() < b.s.join() ? -1 : 1));
    R.min = R.tup[0].c; R.minSets = R.tup.filter(t => t.c === R.min);
    R.core = new Set(R.pet.clauses.filter(c => c.length === 1).map(c => c[0]));
    const key = a => [...a].sort().join('|'), ref = key(R.primes), ch = [], P = R.primes.length;
    const eq = ts => same(evalDnf(ts, n), f), tr = ts => ts.map(i => R.primes[i]);
    ch.push(['Bleyk natijasi Mak-Klaski natijasi bilan bir xil', key(R.blake.result) === ref]);
    if (R.nelson) ch.push(['Nelson natijasi Mak-Klaski natijasi bilan bir xil', key(R.nelson.result) === ref]);
    ch.push(['Qisqartirilgan DNSh asl funksiya bilan bir xil chinlik jadvaliga ega', eq(R.primes)]);
    ch.push(['Qisqartirilgan DNShdagi hech bir konyunksiya boshqasiga yutilmaydi', R.primes.every((a, i) => R.primes.every((b, j) => i === j || !covers(a, b)))]);
    ch.push(['Barcha ' + R.tup.length + ' ta tupikli DNSh asl funksiyaga teng', R.tup.every(t => eq(tr(t.s)))]);
    ch.push(['Tupikli DNShlarning birortasidan ham konyunksiya tashlab bo‘lmaydi', R.tup.every(t => t.s.every(x => !eq(tr(t.s.filter(y => y !== x)))))]);
    ch.push(['Minimal DNSh(lar) asl funksiyaga teng', R.minSets.every(t => eq(tr(t.s)))]);
    if (P <= 16) {
      const pm = R.primes.map(p => points(p).reduce((a, x) => a | (1n << BigInt(parseInt(x, 2))), 0n)); let full = 0n; ones.forEach(m => full |= 1n << BigInt(m));
      let best = Infinity;
      for (let k = 1; k < (1 << P); k++) { let u = 0n, c = 0; for (let i = 0; i < P; i++) if ((k >> i) & 1) { u |= pm[i]; c += pc(R.primes[i]); } if (u === full && c < best) best = c; }
      ch.push(['Barcha qoplamalarni to‘liq sanab chiqish bilan minimal belgilar soni (' + best + ') tasdiqlandi', best === R.min]);
    }
    R.checks = ch; return R;
  }
  return { parse, solve, fmt, fmtD, vn, bits, points, pc, covers };
})();