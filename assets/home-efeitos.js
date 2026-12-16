/* Efeitos da página inicial: um gesto diferente por seção, ligado ao conteúdo.
   Só roda com GSAP + ScrollTrigger e sem prefers-reduced-motion. Sem isso a página fica como no HTML. */
(function () {
  'use strict';
  var d = document, h = d.documentElement, g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST || !d.body.classList.contains('inicio')) return;
  g.registerPlugin(ST);
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  var mm = g.matchMedia();
  mm.add({ ok: '(prefers-reduced-motion: no-preference)', largo: '(min-width: 760px)', fino: '(hover: hover) and (pointer: fine) and (min-width: 900px)' }, function (ctx) {
    var c = ctx.conditions;
    if (!c.ok) return;
    var largo = c.largo, fino = c.fino;
    var pend = [], desfazer = [];
    function limpar(f) { desfazer.push(f); }

    function quando(el, frac, fn) {
      var feito = false;
      var o = { el: el, frac: frac, go: function () { if (feito) return; feito = true; fn(); } };
      pend.push(o);
      ST.create({ trigger: el, start: 'top ' + Math.round(frac * 100) + '%', onEnter: o.go, onLeave: o.go });
    }
    function varrer() {
      pend.forEach(function (o) { if (o.el.getBoundingClientRect().top < window.innerHeight * o.frac) o.go(); });
    }
    window.addEventListener('scroll', varrer, { passive: true });
    window.addEventListener('resize', varrer);
    window.addEventListener('load', varrer);
    limpar(function () { window.removeEventListener('scroll', varrer); window.removeEventListener('resize', varrer); window.removeEventListener('load', varrer); });
    /* Rede de segurança: depois de 4 s, tudo o que já foi alcançado pela janela aparece. */
    g.delayedCall(4, varrer);

    /* Cada seção roda isolada: se algo falhar, ela volta ao estado do HTML. */
    function secao(fn) {
      var cx = g.context(function () {});
      try { cx.add(fn); } catch (e) { cx.revert(); }
    }

    /* ---------- Abertura: o traço se desenha (sublinhado do título e folha em volta do retrato) ---------- */
    secao(function () {
      var tl = g.timeline({ defaults: { ease: 'power2.out' } });
      var folha = $('.retrato .folha path');
      var tx = $$('.abertura-texto > *');
      g.set(tx, { opacity: 0, y: 18 });
      tl.to(tx, { opacity: 1, y: 0, duration: .8, stagger: .12, clearProps: 'opacity,transform' }, 0);
      if (folha) { g.set(folha, { strokeDasharray: 1, strokeDashoffset: 1 }); tl.to(folha, { strokeDashoffset: 0, duration: 1.6, ease: 'power1.inOut' }, .15); }
      var img = $('.retrato-moldura img');
      if (img) { g.set(img, { opacity: 0 }); tl.to(img, { opacity: 1, duration: 1, clearProps: 'opacity' }, .5); }
      var tsvg = $('.destaque .traco');
      if (tsvg) { g.set(tsvg, { clipPath: 'inset(-20% 100% -20% 0)' }); tl.to(tsvg, { clipPath: 'inset(-20% -2% -20% 0)', duration: .9, ease: 'power1.inOut', clearProps: 'clipPath' }, 1); }
      var leg = $('.retrato-legenda');
      if (leg) { g.set(leg, { opacity: 0, y: 16 }); tl.to(leg, { opacity: 1, y: 0, duration: .8, clearProps: 'opacity,transform' }, 1.1); }
    });

    /* ---------- Números: a linha se desenha célula a célula e os números contam ---------- */
    secao(function () {
      var grade = $('.numeros-grade');
      if (!grade) return;
      var tl = g.timeline({ paused: true });
      $$('.numero', grade).forEach(function (it, i) {
        var cont = $('.cont', it), t = i * .25;
        g.set(it, { '--ln': 0 });
        tl.fromTo(it, { '--ln': 0 }, { '--ln': 1, duration: .9, ease: 'power2.out' }, t);
        if (cont) {
          var fim = parseInt(cont.getAttribute('data-fim'), 10), txt = cont.textContent, o = { v: 0 };
          cont.textContent = '0';
          limpar(function () { cont.textContent = txt; });
          tl.to(o, { v: fim, duration: 1.2, ease: 'power2.out', onUpdate: function () { cont.textContent = String(Math.round(o.v)); }, onComplete: function () { cont.textContent = txt; } }, t);
        }
      });
      quando(grade, .92, function () { tl.play(); });
    });

    /* ---------- Dores: cartões entram em leque, vindos do centro ---------- */
    secao(function () {
      var grade = $('.dores-grade');
      if (!grade) return;
      var cards = $$('.dor', grade), gr = grade.getBoundingClientRect(), cx = gr.left + gr.width / 2, n = cards.length;
      cards.forEach(function (cd, i) {
        var r = cd.getBoundingClientRect();
        var dx = largo ? (cx - (r.left + r.width / 2)) * .85 : 0;
        g.set(cd, { opacity: 0, x: dx, y: 56, rotate: (i - (n - 1) / 2) * 3.2, transformOrigin: '50% 100%' });
      });
      quando(grade, .88, function () {
        g.to(cards, { opacity: 1, x: 0, y: 0, rotate: 0, duration: 1.1, stagger: .09, ease: 'power3.out', clearProps: 'opacity,transform' });
      });
    });

    /* ---------- Serviços: cartões se revelam por recorte, da esquerda; brilho acompanha o ponteiro ---------- */
    secao(function () {
      var grade = $('.servicos-grade');
      if (!grade) return;
      var M = 24, cards = $$('.servico', grade);
      g.set(cards, { clipPath: 'inset(-' + M + 'px 100% -' + M + 'px -' + M + 'px)' });
      quando(grade, .88, function () {
        g.to(cards, { clipPath: 'inset(-' + M + 'px -' + M + 'px -' + M + 'px -' + M + 'px)', duration: .9, stagger: .11, ease: 'power3.inOut', clearProps: 'clipPath' });
      });
      if (fino) {
        cards.forEach(function (cd) {
          function mv(e) { var r = cd.getBoundingClientRect(); cd.style.setProperty('--mx', (e.clientX - r.left) + 'px'); cd.style.setProperty('--my', (e.clientY - r.top) + 'px'); cd.classList.add('brilho'); }
          function sai() { cd.classList.remove('brilho'); }
          cd.addEventListener('pointermove', mv); cd.addEventListener('pointerleave', sai);
          limpar(function () { cd.removeEventListener('pointermove', mv); cd.removeEventListener('pointerleave', sai); });
        });
      }
    });

    /* ---------- Método: a linha do tempo se preenche com a rolagem ---------- */
    secao(function () {
      var et = $('.etapas');
      if (!et) return;
      var itens = $$('.etapa', et);
      et.style.setProperty('--p', '0');
      limpar(function () { et.style.removeProperty('--p'); itens.forEach(function (i) { i.classList.remove('atingida'); }); });
      function pos() {
        var horiz = et.offsetWidth > 0 && itens[1] && itens[1].offsetLeft > itens[0].offsetLeft + 20;
        return itens.map(function (i) { return horiz ? (i.offsetLeft + 7) / et.offsetWidth : (i.offsetTop + 12) / et.offsetHeight; });
      }
      var ps = pos();
      ST.create({
        trigger: et, start: 'top 72%', end: 'bottom 62%', scrub: .4,
        onRefresh: function () { ps = pos(); },
        onUpdate: function (s) {
          et.style.setProperty('--p', s.progress.toFixed(4));
          itens.forEach(function (it, i) { it.classList.toggle('atingida', s.progress > .005 && s.progress >= ps[i] - .001); });
        }
      });
    });

    /* ---------- Trajetória: a tabela revela linha a linha e o fio da carreira se desenha ---------- */
    secao(function () {
      var lt = $('#trajetoria .linha-tempo');
      if (lt) {
        g.set(lt, { '--lt': 0 });
        g.to(lt, { '--lt': 1, ease: 'none', scrollTrigger: { trigger: lt, start: 'top 80%', end: 'bottom 60%', scrub: .4 } });
      }
      var tb = $('#trajetoria .tabela');
      if (!tb) return;
      var linhas = $$('tbody tr, tfoot tr', tb);
      g.set(linhas, { opacity: 0, clipPath: 'inset(0 100% 0 0)' });
      quando(tb, .85, function () {
        g.to(linhas, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: .7, stagger: .32, ease: 'power2.out', clearProps: 'opacity,clipPath' });
      });
    });

    /* ---------- Integridade: o destaque acompanha a leitura ---------- */
    secao(function () {
      $$('.selo-caixa li').forEach(function (li) {
        ST.create({ trigger: li, start: 'top 62%', end: 'bottom 42%', toggleClass: { targets: li, className: 'lendo' } });
      });
    });

    /* ---------- Dúvidas: o filete de cada pergunta se desenha, em sequência ---------- */
    secao(function () {
      var tr = $$('.traco-faq');
      if (!tr.length) return;
      g.set(tr, { scaleX: 0, transformOrigin: 'left center' });
      quando($('.perguntas'), .85, function () { g.to(tr, { scaleX: 1, duration: .8, stagger: .14, ease: 'power2.inOut' }); });
    });

    /* ---------- Contato: o fundo muda de tom por uma camada que se abre do canto ---------- */
    secao(function () {
      var cx = $('.contato-caixa'), tom = $('.contato-caixa .tom');
      if (!cx || !tom) return;
      g.set(tom, { clipPath: 'circle(0% at 0% 100%)' });
      g.to(tom, { clipPath: 'circle(150% at 0% 100%)', ease: 'none', scrollTrigger: { trigger: cx, start: 'top 85%', end: 'top 25%', scrub: .5 } });
    });

    return function () { desfazer.forEach(function (f) { f(); }); };
  });
})();
