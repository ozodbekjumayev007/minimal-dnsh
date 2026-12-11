'use strict';
const L = Logic, $ = id => document.getElementById(id);
const HINT = {
  f: 'Formulani yozing. <b>∨</b> yoki <b>+</b> — dizyunksiya; <b>∧</b>, <b>*</b> yoki yonma-yon yozish — konyunksiya; inkor — <b>!</b> yoki <b>’</b> (x’ = x̄). Qavslar mumkin. KNSh ham bo‘ladi: (x ∨ y)(x’ ∨ z).',
  v: '2ⁿ ta qiymat (0 yoki 1), bo‘shliqlar mumkin. Tartib: 000…0 dan 111…1 gacha. 3 ta o‘zgaruvchi — x, y, z; 4 ta — x, y, z, u; undan ko‘p bo‘lsa x₁…xₙ.',
  s: 'f = 1 bo‘ladigan to‘plamlar: <code>001, 011, 110</code> yoki <code>(0,0,1); (0,1,1)</code>. Barchasi bir xil uzunlikda bo‘lsin.'
};
const EX = [
  ['1-misol: x̄₂x₃ ∨ x̄₁x₃ ∨ x₁x₂', 'f', "x2' x3 ∨ x1' x3 ∨ x1 x2"],
  ['3-misol (Nelson): (x ∨ y)(x̄ ∨ y ∨ z)', 'f', "(x ∨ y)(x' ∨ y ∨ z)"],
  ['4-misol (Mak-Klaski): 1001 1001 1101 0011', 'v', '1001 1001 1101 0011'],
  ['5–6-misol (tupikli DNSh): 01111110', 'v', '01111110'],
  ['7-misol: N = {000,001,101,111,110,010}', 's', '000, 001, 101, 111, 110, 010'],
  ['8-misol: N = {000,011,010,101,110,111}', 's', '000, 011, 010, 101, 110, 111'],
  [' x̄ȳ ∨ xȳu ∨ yz̄u', 'f', "x'y' ∨ xy'u ∨ yz'u"],
  [' 0011 1011 1000 1101', 'v', '0011 1011 1000 1101']
];
let mode = 'f';
const setMode = m => {
  mode = m; document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('hint').innerHTML = HINT[m]; $('sym').style.display = m === 'f' ? '' : 'none';
};
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => setMode(b.dataset.m));
$('ex').innerHTML = '<option value="">Namunadagi misolni tanlang…</option>' + EX.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('');
$('ex').onchange = e => { if (e.target.value === '') return; const x = EX[+e.target.value]; setMode(x[1]); $('inp').value = x[2]; run(); };
document.querySelectorAll('.sym button').forEach(b => b.onclick = () => {
  const t = $('inp'), s = t.selectionStart, e = t.selectionEnd; t.value = t.value.slice(0, s) + b.textContent + t.value.slice(e);
  t.focus(); t.selectionStart = t.selectionEnd = s + b.textContent.length;
});
$('go').onclick = run;
$('clr').onclick = () => { $('inp').value = ''; $('out').innerHTML = ''; $('ex').value = ''; };
$('inp').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); });

const table = (head, rows) => `<div class="tw"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.cls ? ` class="${r.cls}"` : ''}>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tup = s => '(' + s.split('').join(',') + ')';

function run() {
  let R;
  try { R = L.solve(L.parse(mode, $('inp').value)); }
  catch (e) { $('out').innerHTML = `<div class="err"><b>Xatolik:</b> ${e.message}</div>`; return; }
  $('out').innerHTML = render(R);
}

function render(R) {
  const pb = R.pb, N = pb.names, n = pb.n, F = t => L.fmt(t, N), D = ts => L.fmtD(ts, N), sel = k => $('m_' + k).checked;
  const sec = (t, b, open = true) => `<details class="card"${open ? ' open' : ''}><summary>${t}</summary>${b}</details>`;
  const lab = i => `K<sub>${i + 1}</sub>`;
  const vec = pb.f.join('').replace(/(.{4})(?=.)/g, '$1 ');
  let h = sec('1. Kirish ma’lumoti',
    `<p>O‘zgaruvchilar (${n} ta): <b class="f">${N.map(L.vn).join(', ')}</b></p><p>Qiymatlar vektori: <code>${vec}</code></p>` +
    `<p>Chinlik to‘plami N<sub>f</sub> = <span class="f">{${pb.ones.map(m => tup(L.bits(m, n))).join('; ') || '∅'}}</span></p>` +
    (pb.startKind === 'dnf' ? `<p>Kiritilgan DNSh: <span class="f">${D(pb.start)}</span></p>` : '') +
    `<details><summary class="sm">To‘liq chinlik jadvali</summary>${table(['№', N.map(L.vn).join(' '), 'f'], pb.f.map((v, m) => [m, L.bits(m, n).split('').join(' '), v]))}</details>`);
  if (R.zero) return h + sec('Natija', '<p class="big">Funksiya aynan 0 ga teng: uning birorta ham elementar konyunksiyasi yo‘q, DNSh = 0.</p>');

  /* usullar */
  if (sel('t')) h += sec('2. Jadval (intervallar) usuli', `<p>N<sub>f</sub> ning barcha maksimal intervallari topiladi; har biriga mos konyunksiya 2-ta’rifga ko‘ra qisqartirilgan DNShga kiradi.</p>` +
    table(['Konyunksiya', 'Maksimal interval N<sub>K</sub>', 'Rang'], R.primes.map(p => [`<span class="f">${F(p)}</span>`, '{' + L.points(p).map(tup).join(', ') + '}', L.pc(p)])) +
    `<p class="big f">${D(R.primes)}</p>`, false);

  if (sel('b')) {
    const b = R.blake;
    let s = `<p>Boshlang‘ich ${pb.startKind === 'dnf' ? 'DNSh' : 'SDNF (mintermlar)'}: <span class="f">${D(pb.start)}</span></p>`;
    s += `<p>Yutilish va idempotentlikdan so‘ng: <span class="f">${D(b.first)}</span></p>`;
    b.steps.forEach((st, i) => s += `<p><b>${i + 1}-qadam.</b> xK₁ ∨ x̄K₂ = xK₁ ∨ x̄K₂ ∨ K₁K₂ qoidasi bilan qo‘shildi: <span class="f">${D(st.added)}</span><br>Yutilishdan so‘ng: <span class="f">${D(st.T)}</span></p>`);
    if (!b.steps.length) s += '<p>Yangi birlashtirish natijasi (konsensus) hosil bo‘lmadi.</p>';
    h += sec('3. Bleyk usuli', s + `<p class="big f">${D(b.result)}</p>`, false);
  }
  if (sel('n')) {
    if (R.nelsonErr) h += sec('4. Nelson usuli', `<p class="err">${R.nelsonErr}</p>`, false);
    else {
      const k = R.nelson, cl = z => '(' + [...z].map((c, i) => c === '0' ? L.vn(N[i]) : `<o>${L.vn(N[i])}</o>`).join(' ∨ ') + ')';
      h += sec('4. Nelson usuli', `<p>MKNSh (f = 0 bo‘lgan to‘plamlar bo‘yicha): <span class="f">${k.zeros.map(cl).join('') || '1'}</span></p>` +
        `<p>Qavslar ketma-ket ochiladi (xx̄ = 0, xx = x), har qadamdan so‘ng yutilish qo‘llanadi:</p>` +
        table(['Ko‘paytiriladigan qavs', 'Yutilishdan so‘ng hadlar soni'], k.steps.map(x => [`<span class="f">${cl(x.z)}</span>`, x.count])) +
        `<p class="big f">${D(k.result)}</p>`, false);
    }
  }
  if (sel('m')) {
    const q = R.qm;
    let s = '<p>Mintermlar birlar soni bo‘yicha guruhlanadi; faqat bitta razryadda farq qiladigan qo‘shni guruh satrlari birlashtirilib, o‘sha razryad “–” bilan almashtiriladi. Birlashmagan satrlar — oddiy implikantlar.</p>';
    q.levels.forEach((lv, i) => s += `<h3>${i + 1}-bosqich</h3>` + table(['Birlar soni', 'Mintermlar', 'Kod', 'Holat'], lv.items.map(t => [[...t.s].filter(c => c === '1').length, t.m.join(', '), `<code>${t.s}</code>`, lv.used.has(t.s) ? '✓ birlashtirildi' : '<b>oddiy implikant</b>'])));
    h += sec('5. Mak-Klaski usuli', s + `<p>Oddiy implikantlar: ${R.primes.map(p => `<code>${p}</code>`).join(' ')}</p><p class="big f">${D(R.primes)}</p>`, false);
  }

  /* qisqartirilgan DNSh */
  const okAll = R.checks.slice(0, R.nelson ? 2 : 1).every(c => c[1]);
  h += sec('Qisqartirilgan DNSh', `<p class="big f">${D(R.primes)}</p><p class="sm">Maksimal intervallar soni: ${R.primes.length}. ${okAll ? '<span class="ok">✓ Bleyk, Nelson va Mak-Klaski bir xil natija berdi.</span>' : '<span class="bad">✗ Usullar natijasi mos kelmadi!</span>'}</p>`);

  /* implikantlar matritsasi */
  const pick = new Set(R.minSets[0].s);
  const mat = R.primes.map((p, i) => { const r = [`<b>${lab(i)}</b> = <span class="f">${F(p)}</span>`, ...pb.ones.map(m => L.covers(p, L.bits(m, n)) ? '+' : '')]; r.cls = (R.core.has(i) ? 'core ' : '') + (pick.has(i) ? 'pick' : ''); return r; });
  h += sec('6. Implikantlar matritsasi', table(['', ...pb.ones.map(m => `<span class="f">${tup(L.bits(m, n))}</span>`)], mat) +
    `<p class="sm">Yashil qator — yadro implikant (qandaydir ustunda yagona “+” bor, uni tashlab bo‘lmaydi): ${R.core.size ? [...R.core].map(i => `${lab(i)}`).join(', ') : 'yo‘q'}. Chap chekkada ko‘k chiziq — birinchi minimal DNShga kirgan qatorlar.</p>`);

  /* Petrik */
  const clx = R.pet.clauses.map(c => '(' + c.map(lab).join(' ∨ ') + ')').join('');
  h += sec('7. Tupikli DNShlar (Petrik usuli)',
    `<p>Har bir minterm kamida bitta konyunksiya bilan qoplanishi kerak. Takrorlanmaydigan shartlar ko‘paytmasi:</p><p class="f">${clx}</p>` +
    `<p>Qavslarni ochib, yutilish qo‘llangach <b>${R.tup.length} ta</b> tupikli DNSh hosil bo‘ldi:</p>` +
    table(['№', 'Tupikli DNSh', 'Tarkibi', 'Belgilar soni'], R.tup.map((t, i) => { const r = [i + 1, `<span class="f">${D(t.s.map(j => R.primes[j]))}</span>`, t.s.map(lab).join(' ∨ '), t.c]; if (t.c === R.min) r.cls = 'min'; return r; })) +
    `<p class="sm">K<sub>i</sub> belgilari: ${R.primes.map((p, i) => `${lab(i)} = <span class="f">${F(p)}</span>`).join('; ')}</p>`, false);

  /* minimal */
  h += sec('Minimal DNSh', R.minSets.map(t => `<p class="big f">${D(t.s.map(j => R.primes[j]))}</p>`).join('') +
    `<p>Belgilar soni: <b>${R.min}</b>, konyunksiyalar soni: <b>${R.minSets[0].s.length}</b>. ${R.minSets.length > 1 ? `Eng kam belgili <b>${R.minSets.length} ta</b> minimal DNSh mavjud.` : 'Minimal DNSh yagona.'}</p>`);

  /* tekshiruv */
  h += sec('Tekshiruv', `<ul class="chk">${R.checks.map(c => `<li class="${c[1] ? 'ok' : 'bad'}">${c[1] ? '✓' : '✗'} ${c[0]}</li>`).join('')}</ul>`, false);
  return h;
}
setMode('f');