(function () {
  var WA = '5567993264269';
  var y = document.getElementById('ano');
  if (y) y.textContent = new Date().getFullYear();

  var b = document.querySelector('.burger'), m = document.querySelector('.menu');
  if (b && m) {
    b.addEventListener('click', function () {
      var open = m.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    m.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }
    });
  }

  var f = document.getElementById('f');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { return (document.getElementById(id).value || '').trim().slice(0, 600); };
      var out = document.getElementById('f-msg-out');
      out.textContent = '';
      if (!g('nome') || !g('inst') || !g('cid') || g('msg').length < 10) {
        out.textContent = 'Preencha nome, ' + (f.dataset.inst || 'órgão').toLowerCase() + ', cidade/UF e a necessidade (mínimo de 10 caracteres).';
        return;
      }
      var t = (f.dataset.intro || 'Olá, Leandro. Gostaria de solicitar um diagnóstico institucional.') + '\n\n' +
        'Nome: ' + g('nome') + '\n' + (f.dataset.inst || 'Órgão') + ': ' + g('inst') +
        (g('cargo') ? '\n' + (f.dataset.inst ? 'Ramo' : 'Cargo') + ': ' + g('cargo') : '') +
        '\nCidade/UF: ' + g('cid') + '\nNecessidade: ' + g('msg');
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
      var w = null;
      try { w = window.open(url, '_blank', 'noopener'); } catch (x) { w = null; }
      if (!w) {
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = 'Toque aqui para abrir a mensagem no WhatsApp';
        out.appendChild(a);
      }
    });
  }
})();

/* Redesenho 15/12: os autos (decorativo, aria-hidden; respeita prefers-reduced-motion) */
(function () {
  var h = document.documentElement;
  var mov = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) && 'IntersectionObserver' in window;
  if (mov) h.classList.add('mov');
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function fl(n) { return 'fls. ' + (n < 10 ? '0' + n : n); }

  // lombada que enche com a leitura
  var lomb = el('div', 'autos'); lomb.setAttribute('aria-hidden', 'true'); lomb.appendChild(el('i'));
  document.body.appendChild(lomb);
  var pend = false;
  function lido() {
    pend = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    lomb.style.setProperty('--lido', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
  }
  window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(lido); } }, { passive: true });
  lido();

  // numeração das folhas por seção e por cartão
  var n = 1;
  document.querySelectorAll('main > section').forEach(function (s) {
    var w = s.querySelector('.wrap');
    if (!w || s.classList.contains('hero')) return;
    n += 1;
    var f = el('span', 'fls', fl(n)); f.setAttribute('aria-hidden', 'true');
    w.insertBefore(f, w.firstChild);
    s.querySelectorAll('.card').forEach(function (c, i) { c.setAttribute('data-fl', fl(n) + '.' + (i + 1)); });
    if (mov) s.querySelectorAll('h2, .lead, .card, .step, .tl li, .tbl, details').forEach(function (x) { x.classList.add('revela'); });
  });

  // carimbo no retrato
  var p = document.querySelector('.portrait');
  if (p) {
    var c = el('div', 'carimbo'); c.setAttribute('aria-hidden', 'true');
    c.appendChild(el('b', null, 'fls. 01')); c.appendChild(document.createTextNode('autos em ordem'));
    p.appendChild(c);
    if (mov) requestAnimationFrame(function () { c.classList.add('bate'); });
  }

  // Método: dossiê fixo que recebe uma peça por etapa
  var steps = document.querySelector('#metodo .steps');
  var dos = null;
  if (steps) {
    var grade = el('div', 'metodo-grade');
    steps.parentNode.insertBefore(grade, steps);
    grade.appendChild(steps);
    dos = el('div', 'dossie'); dos.setAttribute('aria-hidden', 'true');
    var capa = el('div', 'capa', 'Processo administrativo'); capa.appendChild(el('b', null, 'Contratação pública'));
    dos.appendChild(capa);
    steps.querySelectorAll('.step').forEach(function (st, i) {
      var t = st.querySelector('h3'), k = st.querySelector('.k');
      var fo = el('div', 'folha');
      fo.appendChild(el('small', null, (k ? k.textContent : i + 1) + ', ' + fl(i + 2)));
      fo.appendChild(el('strong', null, t ? t.textContent : ''));
      for (var j = 0; j < 5; j++) fo.appendChild(el('span'));
      dos.appendChild(fo);
    });
    var selo = el('div', 'selo', 'conferido'); dos.appendChild(selo);
    grade.appendChild(dos);
  }

  if (!mov) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.revela').forEach(function (x) { io.observe(x); });

  if (steps && dos) {
    var folhas = dos.querySelectorAll('.folha'), lista = steps.querySelectorAll('.step');
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = Array.prototype.indexOf.call(lista, e.target);
        lista.forEach(function (s, k) { s.classList.toggle('viva', k === i); });
        folhas.forEach(function (f, k) { f.classList.toggle('entra', k <= i); });
        dos.querySelector('.selo').classList.toggle('bate', i === lista.length - 1);
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    lista.forEach(function (s) { io2.observe(s); });
  }
})();
