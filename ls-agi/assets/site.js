(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var topo = document.getElementById('topo');
  var botao = document.querySelector('.menu-botao');
  var menu = document.getElementById('menu');

  if (botao && menu) {
    botao.addEventListener('click', function () {
      var aberto = menu.classList.toggle('aberto');
      botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.classList.remove('aberto'); botao.setAttribute('aria-expanded', 'false'); }
    });
  }

  function aoRolar() { if (topo) topo.classList.toggle('rolou', window.scrollY > 8); }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();


  var sols = document.querySelectorAll('.sol');
  var contagem = document.querySelector('.mapa-contagem');
  var botoes = document.querySelectorAll('.filtro');
  function contar() {
    if (!contagem) return;
    var vis = 0, ar = 0, mapa = 0;
    sols.forEach(function (el) { if (!el.hidden) { vis++; var st = el.getAttribute('data-status'); if (st === 'mapa' || st === 'hibrida') mapa++; else ar++; } });
    contagem.textContent = vis + ' soluções: ' + ar + ' com código e ' + mapa + ' no mapa.';
  }
  botoes.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filtro');
      botoes.forEach(function (o) { var on = o === b; o.classList.toggle('ativo', on); o.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      sols.forEach(function (el) { el.hidden = !(f === 'todos' || el.getAttribute('data-publico') === f); });
      contar();
    });
  });
  contar();

  var itens = document.querySelectorAll('.revela');
  if (!('IntersectionObserver' in window)) { itens.forEach(function (el) { el.classList.add('visivel'); }); return; }
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('visivel'); obs.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  itens.forEach(function (el) { obs.observe(el); });
})();
