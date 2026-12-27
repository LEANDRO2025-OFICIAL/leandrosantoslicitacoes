/* Checklist do processo: filtra os itens, guarda as respostas neste navegador e gera o PDF. */
(function () {
  'use strict';
  var form = document.getElementById('conferencia'); if (!form) return;
  var CHAVE = 'ls-conferencia';
  var fases = Array.prototype.slice.call(form.querySelectorAll('.fase'));
  var texto = form.querySelector('.barra-texto'), medida = form.querySelector('.barra-medida');
  var aviso = document.getElementById('aviso-pdf'), limpar = document.getElementById('limpar');

  function valor(nome) { var c = form.elements[nome]; return (c.value || '').trim(); }
  function visiveis(raiz) { return Array.prototype.slice.call(raiz.querySelectorAll('.item:not([hidden])')); }
  function situacao(item) { var m = item.querySelector('input[type=radio]:checked'); return m ? m.value : ''; }

  function filtrar() {
    var rota = valor('rota'), obra = form.elements.obra.checked;
    form.elements.srp.closest('label').hidden = rota !== 'l';
    fases.forEach(function (f) {
      Array.prototype.forEach.call(f.querySelectorAll('.item'), function (it) {
        var so = it.dataset.so;
        var cabe = !so || (so === 'geral' ? !obra : form.elements[so].checked);
        it.hidden = it.dataset.rotas.indexOf(rota) < 0 || !cabe;
      });
      f.hidden = !visiveis(f).length;
    });
  }
  function contar() {
    var total = 0, feitos = 0, faltas = 0;
    fases.forEach(function (f) {
      if (f.hidden) return;
      var its = visiveis(f), resp = its.filter(situacao).length;
      var falta = its.filter(function (i) { return situacao(i) === 'falta'; }).length;
      total += its.length; feitos += resp; faltas += falta;
      f.classList.toggle('fase-conferida', resp === its.length && !falta);
      f.querySelector('.fase-conta').textContent = resp === its.length && !falta ? 'Conferido' : resp + ' de ' + its.length + (falta ? ', ' + falta + ' em falta' : '');
    });
    texto.textContent = feitos + ' de ' + total + ' itens respondidos' + (faltas ? ', ' + faltas + ' em falta' : '');
    medida.max = total; medida.value = feitos;
  }
  function guardar() {
    var d = {};
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.name) return;
      if (c.type === 'checkbox') { if (c.checked) d[c.name] = '1'; }
      else if (c.type === 'radio') { if (c.checked) d[c.name] = c.value; }
      else if (c.value) d[c.name] = c.value;
    });
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) { /* navegação privada: segue sem guardar */ }
  }
  function recuperar() {
    var d;
    try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { d = null; }
    if (!d) return;
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.name || !(c.name in d)) return;
      if (c.type === 'radio') c.checked = c.value === d[c.name];
      else if (c.type === 'checkbox') c.checked = true;
      else c.value = d[c.name];
    });
  }

  function montarPdf() {
    var E = 85, D = 538, TOPO = 85, FIM = 785, L = D - E;
    var AZUL = '.067 .310 .682', CINZA = '.35 .40 .46', CLARO = '.80 .84 .87';
    var X = { base: 285, sim: 392, falta: 416, na: 440, obs: 464 };
    var pdf = window.criarPdf('Conferência do processo'), y = TOPO;
    function bloco(t, x, larg, fonte, corpo, cor) {
      var ls = pdf.quebrar(t, fonte, corpo, larg);
      ls.forEach(function (l, i) { pdf.texto(l, x, y + corpo + i * corpo * 1.3, fonte, corpo, cor); });
      return ls.length * corpo * 1.3;
    }
    function altura(t, larg, fonte, corpo) { return pdf.quebrar(t, fonte, corpo, larg).length * corpo * 1.3; }
    function caber(a) { if (y + a > FIM) { pdf.novaPagina(); y = TOPO; return true; } return false; }

    var rota = form.querySelector('input[name=rota]:checked').parentNode.textContent.trim();
    var inclui = ['obra', 'srp', 'mo'].filter(function (n) { return form.elements[n].checked && !form.elements[n].closest('label').hidden; })
      .map(function (n) { return form.elements[n].parentNode.textContent.trim().toLowerCase(); });
    y += bloco('Conferência do processo de contratação', E, L, 'F2', 16, AZUL) + 8;
    [['Órgão', valor('orgao')], ['Processo', valor('processo')], ['Objeto', valor('objeto')], ['Tipo', rota + (inclui.length ? '; ' + inclui.join('; ') : '')]].forEach(function (p) {
      pdf.texto(p[0], E, y + 10, 'F2', 10);
      if (p[1]) y += bloco(p[1], E + 62, L - 62, 'F1', 10) + 3;
      else { pdf.linha(E + 62, y + 12, D, y + 12, .5, CINZA); y += 18; }
    });
    y += 8;

    var itens = [];
    fases.forEach(function (f) { if (!f.hidden) visiveis(f).forEach(function (i) { itens.push(i); }); });
    function dados(i) { return { texto: i.querySelector('legend').textContent, base: i.querySelector('.item-base').textContent, sit: situacao(i), obs: i.querySelector('.item-obs input').value.trim() }; }
    var todos = itens.map(dados), pend = todos.filter(function (d) { return d.sit === 'falta'; });
    var abertos = todos.filter(function (d) { return !d.sit; }).length;
    if (abertos < todos.length) {
      var na = todos.filter(function (d) { return d.sit === 'na'; }).length;
      y += bloco('Resultado: ' + (todos.length - abertos - pend.length - na) + ' conferidos, ' + pend.length + ' em falta, ' + na + ' não se aplicam e ' + abertos + ' sem resposta.', E, L, 'F2', 10) + 6;
      if (pend.length) {
        y += bloco('Pendências a resolver', E, L, 'F2', 12, AZUL) + 4;
        pend.forEach(function (d, i) {
          var t = (i + 1) + '. ' + d.texto + ' (' + d.base + ').' + (d.obs ? ' ' + d.obs : '');
          caber(altura(t, L, 'F1', 10) + 3);
          y += bloco(t, E, L, 'F1', 10) + 3;
        });
        y += 8;
      }
    }

    function cabecalho() {
      pdf.faixa(E, y, L, 16, '.886 .925 .969');
      [['Item', E + 4], ['Fundamento', X.base], ['Sim', X.sim - 3], ['Falta', X.falta - 5], ['N/A', X.na - 2], ['Folha ou obs.', X.obs + 2]].forEach(function (c) { pdf.texto(c[0], c[1], y + 11, 'F2', 8); });
      y += 19;
    }
    var ASSINATURA = 74;
    var ativas = fases.filter(function (f) { return !f.hidden; });
    ativas.forEach(function (f, nf) {
      var linhas = visiveis(f).map(function (i) {
        var d = dados(i);
        d.a = Math.max(altura(d.texto, X.base - E - 12, 'F1', 9), altura(d.base, X.sim - X.base - 10, 'F1', 8), altura(d.obs, D - X.obs - 2, 'F1', 8)) + 7;
        return d;
      });
      caber(42 + linhas[0].a);
      y += bloco((nf + 1) + '. ' + f.querySelector('h2').textContent, E, L, 'F2', 12, AZUL) + 3;
      cabecalho();
      linhas.forEach(function (d, i) {
        var ultima = nf === ativas.length - 1 && i === linhas.length - 1;
        if (caber(d.a + (ultima ? ASSINATURA : 0))) cabecalho();
        bloco(d.texto, E + 4, X.base - E - 12, 'F1', 9);
        bloco(d.base, X.base, X.sim - X.base - 10, 'F1', 8, CINZA);
        if (d.obs) bloco(d.obs, X.obs + 2, D - X.obs - 2, 'F1', 8);
        ['sim', 'falta', 'na'].forEach(function (s) {
          pdf.caixa(X[s], y + 2, 9);
          if (d.sit === s) { pdf.linha(X[s] + 1.8, y + 3.8, X[s] + 7.2, y + 9.2, 1.4); pdf.linha(X[s] + 7.2, y + 3.8, X[s] + 1.8, y + 9.2, 1.4); }
        });
        y += d.a;
        pdf.linha(E, y - 3, D, y - 3, .4, CLARO);
      });
      y += 10;
    });
    y += 26;
    pdf.linha(E, y, E + 270, y, .6); pdf.linha(E + 300, y, D, y, .6);
    pdf.texto('Conferido por (nome e cargo)', E, y + 11, 'F1', 8, CINZA);
    pdf.texto('Data', E + 300, y + 11, 'F1', 8, CINZA);

    var total = pdf.paginas();
    for (var i = 0; i < total; i++) {
      pdf.irPara(i, function () {
        pdf.texto('Apoio à conferência interna. Não substitui parecer jurídico. Artigos sem outra indicação: Lei nº 14.133/2021.', E, 812, 'F1', 7.5, CINZA);
        var n = (i + 1) + ' de ' + total;
        pdf.texto(n, D - pdf.largura(n, 'F1', 7.5), 812, 'F1', 7.5, CINZA);
      });
    }
    return pdf.blob();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('change', function () { filtrar(); contar(); guardar(); });
  form.addEventListener('input', function (e) { if (e.target.type === 'text') guardar(); });
  document.getElementById('baixar').addEventListener('click', function () {
    var a = document.createElement('a'), url = URL.createObjectURL(montarPdf());
    a.href = url;
    a.download = ('CONFERÊNCIA DO PROCESSO ' + valor('processo').replace(/[\\/:*?"<>|]+/g, ' ')).trim().toUpperCase() + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    aviso.textContent = 'PDF gerado. Se ele não aparecer nos downloads, abra esta página no Chrome ou no Safari: o navegador de dentro do Instagram e do WhatsApp pode bloquear.';
  });
  /* Apagar pede um segundo toque, porque não há como desfazer. */
  limpar.addEventListener('click', function () {
    if (!limpar.dataset.confirma) {
      limpar.dataset.confirma = '1'; limpar.textContent = 'Toque de novo para apagar';
      setTimeout(function () { delete limpar.dataset.confirma; limpar.textContent = 'Limpar tudo'; }, 5000);
      return;
    }
    delete limpar.dataset.confirma; limpar.textContent = 'Limpar tudo';
    form.reset();
    try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ }
    filtrar(); contar();
    aviso.textContent = 'Respostas apagadas deste navegador.';
  });

  recuperar(); filtrar(); contar();
})();
