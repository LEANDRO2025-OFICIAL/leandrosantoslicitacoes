(function () {
  'use strict';
  var EMAIL = 'lslicitacoes22@gmail.com';
  var doc = document.documentElement;
  doc.classList.add('js');

  /* Tema */
  var temaBotao = document.querySelector('.tema-botao');
  function temaAtual() {
    var t = doc.getAttribute('data-tema');
    if (t) return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  }
  function rotular() {
    if (!temaBotao) return;
    var atual = temaAtual();
    var proximo = atual === 'escuro' ? 'claro' : 'escuro';
    temaBotao.textContent = temaBotao.getAttribute('data-rotulo-' + proximo);
    temaBotao.setAttribute('aria-pressed', atual === 'escuro' ? 'true' : 'false');
  }
  if (temaBotao) {
    temaBotao.addEventListener('click', function () {
      var novo = temaAtual() === 'escuro' ? 'claro' : 'escuro';
      doc.setAttribute('data-tema', novo);
      try { localStorage.setItem('ls-tema', novo); } catch (e) {}
      rotular();
    });
    rotular();
  }

  /* Ano do rodapé */
  var y = document.getElementById('ano');
  if (y) y.textContent = new Date().getFullYear();

  /* Menu */
  var topo = document.getElementById('topo');
  var botao = document.querySelector('.menu-botao');
  var menu = document.getElementById('menu');
  function fechar() { if (menu) menu.classList.remove('aberto'); if (botao) botao.setAttribute('aria-expanded', 'false'); }
  if (botao && menu) {
    botao.addEventListener('click', function () {
      var aberto = menu.classList.toggle('aberto');
      botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') fechar(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) { fechar(); botao.focus(); }
    });
  }

  function aoRolar() { if (topo) topo.classList.toggle('rolou', window.scrollY > 8); }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* Seção atual no menu da página inicial (não é animação, vale sempre) */
  (function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('.topo .menu a[href^="#"], .topo .menu a[href^="index.html#"]'));
    if (!document.body.classList.contains('inicio') || !links.length) return;
    var secoes = [];
    Array.prototype.forEach.call(document.querySelectorAll('main > section[id]'), function (el) {
      var l = links.filter(function (a) { return a.getAttribute('href').split('#')[1] === el.id; })[0];
      if (l) secoes.push({ el: el, link: l });
    });
    var agendado = false;
    function atualizar() {
      agendado = false;
      var linha = window.innerHeight * 0.35, atual = null;
      secoes.forEach(function (s) {
        var r = s.el.getBoundingClientRect();
        if (r.top <= linha && r.bottom > linha) atual = s.link;
      });
      links.forEach(function (a) { if (a === atual) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }
    function pedir() { if (!agendado) { agendado = true; window.requestAnimationFrame(atualizar); } }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    atualizar();
  })();

  /* Formulário: abre o e-mail do visitante já redigido */
  var f = document.getElementById('f');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { return (document.getElementById(id).value || '').trim().slice(0, 600); };
      var out = document.getElementById('f-msg-out');
      out.textContent = '';
      if (!g('nome') || !g('inst') || !g('cid') || g('msg').length < 10) {
        out.textContent = 'Preencha nome, órgão, cidade/UF e a necessidade (mínimo de 10 caracteres).';
        return;
      }
      var t = 'Olá, Leandro. Gostaria de solicitar um diagnóstico institucional.\n\n' +
        'Nome: ' + g('nome') + '\nÓrgão: ' + g('inst') +
        (g('cargo') ? '\nCargo: ' + g('cargo') : '') +
        '\nCidade/UF: ' + g('cid') + '\nNecessidade: ' + g('msg');
      var url = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Diagnóstico institucional: ' + g('inst')) + '&body=' + encodeURIComponent(t);
      var a = document.createElement('a');
      a.href = url;
      a.textContent = 'Toque aqui para abrir a mensagem no seu e-mail';
      out.appendChild(a);
      window.location.href = url;
    });
  }
})();
