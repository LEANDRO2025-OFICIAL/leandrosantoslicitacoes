/* O órgão que compra bem: a papelada da mesa vira livro aberto, pilha carimbada e, no fim, o próprio prédio público.
   A mesa é a mesma peça do começo ao fim: termina como base da escadaria. */
(function () {
  'use strict';
  var sem = 29; function s(a, b) { sem = sem * 16807 % 2147483647; return a + (b - a) * sem / 2147483647; }
  var DEITADO = -Math.PI / 2, N = 48, MESA = -1.6, objetos = [], i;
  var SOME = { p: [0, 15, -6], r: [0, 0, 0], e: .001 };

  /* 1. Mesa: folhas espalhadas, uma pilha torta e papéis no ar. */
  function solta(i) {
    if (i < 22) return { p: [-2.9 + Math.sin(i * .3) * .34 + s(-.12, .12), MESA + .08 + i * .125, -1.5 + s(-.12, .12)], r: [DEITADO, s(-.4, .4), Math.sin(i * .3) * .05], g: 2.2 };
    if (i < 38) return { p: [s(-3.6, 4.3), MESA + .05 + (i - 22) * .035, s(-1.2, 2.5)], r: [DEITADO + .02, s(-1.3, 1.3), s(-.03, .03)] };
    var k = i - 38, x = -3.4 + k * .95, y = 1.5 + (k * 7 % 5) * .85, z = [-1.5, 1.2, -3][k % 3], a = s(-.9, .1), b = s(-.6, .6), c = s(-.5, .5);
    return function (t) { return { p: [x + Math.sin(t * .4 + k) * .3, y + Math.cos(t * .5 + k * 2) * .28, z], r: [a + Math.sin(t * .45 + k) * .15, b + Math.cos(t * .35 + k) * .2, c] }; };
  }
  /* 2. Livro aberto: metade das folhas para o lado de quem compra, metade para o lado de quem vende. */
  function livro(i) {
    var k = i >> 1, lado = i % 2 ? 1 : -1, e = 1.42, solto = k > 21, base = solto ? .92 + (k - 22) * .34 : -.34 + k * .026;
    return function (t) {
      var a = base + (solto ? Math.sin(t * .6 + k + lado) * .09 : 0);
      return { p: [lado * Math.cos(a) * 1.1 * e, .85, Math.sin(a) * 1.1 * e], r: [0, -lado * a, 0], e: e };
    };
  }
  /* 4. Seis colunas de oito camadas: cada folha engrossa e vira pedra. */
  function coluna(i) {
    var c = i % 6, l = Math.floor(i / 6), m = c < 3 ? -1 : 1, n = c < 3 ? 2 - c : c - 3, e = l === 0 || l === 7 ? .47 : .4;
    return { p: [m * (1.95 + n * 1.2), -2.15 + l * .5, .9], r: [DEITADO, 0, 0], e: e, g: .475 / (.05 * e) };
  }
  for (i = 0; i < N; i++) objetos.push({
    tipo: 'capa', tam: [2.2, 3.08, .05], folha: i % 2 ? 6 + (i >> 1) % 6 : (i >> 1) % 6, atraso: Math.floor(i / 6) / 8,
    poses: [solta(i), livro(i), { p: [Math.sin(i * 9) * .02, MESA + .05 + i * .043, .2], r: [DEITADO, .22 + Math.sin(i * 5) * .012, 0], e: 1.3, g: .62 }, coluna(i)]
  });

  /* 3. O carimbo bate na folha de rosto: sai a página limpa, entra a mesma página com o selo. */
  var TOPO = MESA + .1 + N * .043, BATE = 1.8, giro = .22, E = 1.3, sx = .53 * E, sz = 1.19 * E;
  var alvo = [sx * Math.cos(giro) + sz * Math.sin(giro), .2 - sx * Math.sin(giro) + sz * Math.cos(giro)];
  function rosto(carimbada) {
    var some = { p: [0, .85, -.6], r: [0, 0, 0], e: .001 };
    return {
      tipo: 'capa', tam: [2.2, 3.08, .05], folha: carimbada ? 13 : 12, atraso: .95, salto: carimbada ? 1.1 : 0,
      poses: [some, some, function (t, estado) { return { p: [0, TOPO, .2], r: [DEITADO, giro, 0], e: (estado > BATE) === carimbada ? E : .001 }; },
        carimbada ? { p: [0, -.62, 1.5], r: [0, 0, 0], e: 1.12, g: 3 } : { p: [0, -.62, 1.2], r: [0, 0, 0], e: .001 }]
    };
  }
  objetos.push(rosto(false), rosto(true));
  function altura(estado) {
    var d = estado < BATE ? (BATE - estado) / .22 : (estado - BATE) / .2; d = Math.max(0, Math.min(1, d));
    return d * d * (3 - 2 * d) * (estado < BATE ? 3 : 1.35);
  }
  // Base, haste e punho andam juntos.
  [[.2, [1.5, .72, .4], .1, '#1f4fa8'], [.85, [.4, .4, 1], .2, '#c3ccd6'], [1.6, [.86, .86, .62], .43, '#b9843a']].forEach(function (c) {
    function em(x, y, z, r) { return { p: [x, y + c[0], z], r: [DEITADO, r, 0] }; }
    objetos.push({
      tipo: 'bloco', tam: c[1], raio: c[2], cor: c[3], atraso: 0, salto: 0,
      poses: [em(4.4, MESA + .02, -2.4, .3), em(4.5, MESA + .02, 1.8, .2), function (t, estado) { return em(alvo[0], TOPO + .04 + altura(estado), alvo[1], giro); }, em(3, 14, 2, 0)]
    });
  });

  /* Marcadores: bilhetes perdidos na mesa que viram as abas numeradas da pilha. */
  ['#c98a2b', '#2f66c9', '#17806f', '#c98a2b', '#2f66c9', '#17806f', '#c98a2b'].forEach(function (cor, k) {
    objetos.push({
      tipo: 'bloco', tam: [.62, .62, .05], raio: .06, cor: cor, atraso: k / 7,
      poses: [{ p: [s(-3.8, 4.4), MESA + .72, s(-.6, 2.9)], r: [DEITADO, s(-.8, .8), s(-.15, .15)] }, { p: [(k - 3) * 1.1, MESA + .08, 3], r: [DEITADO, 0, 0], e: .8 },
        { p: [1.5 - (k - 3) * -.12, MESA + .3 + k * .26, 1.3 - k * .42], r: [DEITADO, giro, 0], e: 1.1 }, { p: [(k - 3) * 1.1, -3.05, 3.2], r: [DEITADO, 0, 0], e: .001 }]
    });
  });

  /* Mesa e o que falta para o prédio ficar de pé. */
  objetos.push({ tipo: 'bloco', tam: [11.4, 7.4, .4], raio: .3, cor: '#2b4c80', atraso: 0, salto: 0, poses: [0, 0, 0, 1].map(function (f) { return { p: [0, f ? -3.3 : MESA - .2, 0], r: [DEITADO, 0, 0] }; }) });
  function obra(tam, p, r, cor, atraso, sobe, raio) {
    var fora = { p: [p[0], sobe ? -26 : 14, p[2]], r: r, e: 1 };
    objetos.push({ tipo: 'bloco', tam: tam, raio: raio || .05, cor: cor, atraso: atraso, salto: 0, poses: [fora, fora, fora, { p: p, r: r }] });
  }
  var PEDRA = '#dfe5ee';
  obra([10.4, 6, .35], [0, -2.93, 0], [DEITADO, 0, 0], '#b9c6da', 0, true, .1);
  obra([9.8, 5.2, .35], [0, -2.58, 0], [DEITADO, 0, 0], '#cfd8e6', .15, true, .1);
  obra([8.6, 3.9, .3], [0, -.4, -1.4], [0, 0, 0], '#1b3157', .3, true);
  obra([9.6, .5, 3.6], [0, 1.88, .1], [0, 0, 0], PEDRA, .8);
  [[8.4, 2.33], [6, 2.73], [3.6, 3.13], [1.3, 3.5]].forEach(function (d, k) { obra([d[0], .4, 2.8], [0, d[1], .1], [0, 0, 0], '#2f5596', .84 + k * .03); });
  obra([5.5, .32, 3.7], [2.54, 3.02, .1], [0, 0, -.33], PEDRA, 1);
  obra([5.5, .32, 3.7], [-2.54, 3.02, .1], [0, 0, .33], PEDRA, 1);
  obra([.95, .95, .22], [0, 2.84, 1.62], [0, 0, 0], '#c98a2b', 1, false, .47);

  function f(titulo, tipo, cor, selo, mais) { var d = { titulo: titulo, tipo: tipo, cor: cor, selo: selo }; for (var k in mais) d[k] = mais[k]; return d; }
  var ORGAO = '#1e4fa3', EMPRESA = '#0b6d60';
  window.LSTema = {
    fundo: '#08162b', brilho: '#1d4a8c', nevoa: [19, 40], poses: 4, deriva: [0, 0, 0, 0], raio: 12, recuo: 1.55, objetos: objetos,
    entradas: '.lado, .resumo-linha, .dor, .servico, .etapa, .linha-tempo li, .cartao, .selo-caixa li, details, .contato-caixa',
    camera: [
      { o: [-3.2, 5.6, 11.5], a: [.2, -.2, 0], lado: .62 }, { o: [1.2, 2.6, 10.5], a: [0, .6, 0], lado: .6 },
      { o: [3.4, 5.4, 8.2], a: [.3, .1, .6], lado: .6 }, { o: [-4.6, -.9, 13], a: [0, .1, 0], lado: .6 }
    ],
    folhas: [
      f('Demanda', '', ORGAO, 'FL. 01', { sub: 'Secretaria de exemplo' }), f('Estudo técnico\npreliminar', 'lista', ORGAO, 'FL. 07', { sub: 'Minuta' }), f('Pesquisa\nde preços', 'tabela', ORGAO, 'FL. 15'),
      f('Termo de\nreferência', '', ORGAO, 'FL. 22', { marca: '#ffe0a3' }), f('Mapa de riscos', 'grafico', ORGAO, 'FL. 31', { acento: '#c98a2b' }), f('Plano anual', 'calendario', ORGAO, 'FL. 36'),
      f('Edital', '', EMPRESA, 'FL. 40', { sub: 'Lido por quem vende' }), f('Proposta', 'tabela', EMPRESA, 'FL. 44'), f('Habilitação', 'lista', EMPRESA, 'FL. 48', { falta: 3 }),
      f('Impugnação', '', EMPRESA, 'FL. 52', { marca: '#ffe0a3' }), f('Lances', 'grafico', EMPRESA, 'FL. 57', { acento: '#c98a2b' }), f('Contrato', '', EMPRESA, 'FL. 60', { sub: 'Minuta' }),
      f('Processo\nde exemplo', 'lista', ORGAO, '', { sub: 'Fls. 1 a 60' }), f('Processo\nde exemplo', 'lista', ORGAO, 'CONFERIDO', { sub: 'Fls. 1 a 60', corSelo: '#1f4fa8' })
    ]
  };
})();
