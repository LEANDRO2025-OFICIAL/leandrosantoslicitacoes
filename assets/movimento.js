/* Movimento das páginas internas (efeitos leves). Sem GSAP, ou com movimento reduzido, tudo fica estático e visível.
   Os estados iniciais só existem depois que html.mov é posta aqui. */
(function () {
  'use strict';
  var d = document, h = d.documentElement, g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return;
  g.registerPlugin(ST);
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  var mm = g.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    h.classList.add('mov');
    var undo = function () { h.classList.remove('mov'); };
    if (d.body.classList.contains('inicio')) return undo;

    var pend = [];
    /* Dispara uma vez quando o topo do elemento passa de frac da janela; cobre a rolagem que pula o trecho. */
    function quando(el, frac, fn) {
      var feito = false;
      var o = { el: el, frac: frac, go: function () { if (feito) return; feito = true; fn(); } };
      pend.push(o);
      ST.create({ trigger: el, start: 'top ' + Math.round(frac * 100) + '%', onEnter: o.go, onLeave: o.go });
    }
    function varrer() {
      pend.forEach(function (o) { if (o.el.getBoundingClientRect().top < window.innerHeight * o.frac) o.go(); });
    }
    function lote(itens, de) {
      if (!itens.length) return;
      var fila = [], espera = null;
      g.set(itens, Object.assign({ opacity: 0 }, de));
      itens.forEach(function (el) {
        quando(el, .94, function () {
          fila.push(el);
          if (!espera) espera = g.delayedCall(.05, function () {
            espera = null;
            var l = fila.splice(0);
            g.to(l, { opacity: 1, x: 0, y: 0, duration: .6, ease: 'power3.out', stagger: Math.min(.07, .6 / l.length), clearProps: 'opacity,transform' });
          });
        });
      });
    }
    function noscroll() { varrer(); }
    window.addEventListener('scroll', noscroll, { passive: true });
    window.addEventListener('resize', noscroll);
    window.addEventListener('load', varrer);
    g.delayedCall(4, varrer);

    /* Topo da página: o título sobe por recorte, o resto acompanha */
    var topo = $('.pagina-topo');
    if (topo) {
      var h1 = $('h1', topo);
      var tl = g.timeline();
      if (h1) tl.fromTo(h1, { clipPath: 'inset(0 -6% 100% -6%)', y: 20 }, { clipPath: 'inset(-12% -6% -12% -6%)', y: 0, duration: .9, ease: 'power3.out', clearProps: 'clipPath,transform' }, 0);
      var l = $('.lead', topo);
      if (l) tl.fromTo(l, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', clearProps: 'opacity,transform' }, .2);
    }
    var erro = $('.erro');
    if (erro) g.fromTo($$('h1, .lead, .botao', erro), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .7, stagger: .12, ease: 'power2.out', clearProps: 'opacity,transform' });

    /* Subtítulos: o filete azul se desenha */
    $$('.leitura h2').forEach(function (t) {
      g.set(t, { '--tr': 0 });
      quando(t, .92, function () { g.to(t, { '--tr': 1, duration: .9, ease: 'power2.out' }); });
    });
    /* Listas: entram uma a uma, da esquerda */
    $$('.leitura ul:not(.verificacao), .leitura ol').forEach(function (u) { lote($$('li', u), { x: -14 }); });
    /* Checklist: linha a linha */
    lote($$('.verificacao li'), { x: -14 });
    /* Acervo e resumo: linhas da tabela */
    $$('.tabela').forEach(function (t) { lote($$('tbody tr', t), { y: 12 }); });
    /* Aviso e chamada final */
    $$('.aviso, .chamada').forEach(function (b) {
      g.set(b, { opacity: 0, y: 24 });
      quando(b, .92, function () { g.to(b, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', clearProps: 'opacity,transform' }); });
    });
    $$('.pagina-topo + * .titulo-grupo, .grupo-titulo').forEach(function (t) {
      g.set(t, { opacity: 0, x: -18 });
      quando(t, .92, function () { g.to(t, { opacity: 1, x: 0, duration: .7, ease: 'power3.out', clearProps: 'opacity,transform' }); });
    });
    return function () { window.removeEventListener('scroll', noscroll); window.removeEventListener('resize', noscroll); window.removeEventListener('load', varrer); undo(); };
  });
})();
