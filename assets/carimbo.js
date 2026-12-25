/* Carimbo das entregas: bate uma vez, quando a folha entra na tela. */
(function () {
  'use strict';
  var caixa = document.querySelector('.etapas'); if (!caixa) return;
  var folhas = Array.prototype.slice.call(caixa.querySelectorAll('em'));
  caixa.classList.add('carimba');
  var olho = new IntersectionObserver(function (es) {
    var n = 0;
    es.forEach(function (e) { if (!e.isIntersecting) return; olho.unobserve(e.target); setTimeout(function () { e.target.classList.add('batido'); }, 350 + 260 * n++); });
  }, { threshold: .9 });
  folhas.forEach(function (f) { olho.observe(f); });
})();
