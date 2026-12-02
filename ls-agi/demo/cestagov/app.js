/* CestaGov demo: tudo roda no navegador. Nada é enviado a servidor algum. */
(function () {
  'use strict';

  /* ---------- cálculo (funções puras, testadas fora da pasta publicada) ---------- */
  function arred(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

  function estatisticas(valores) {
    var v = valores.slice().sort(function (a, b) { return a - b; });
    var n = v.length;
    if (!n) return null;
    var soma = v.reduce(function (s, x) { return s + x; }, 0);
    var media = soma / n;
    var mediana = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
    var desvio = 0;
    if (n > 1) {
      desvio = Math.sqrt(v.reduce(function (s, x) { return s + (x - media) * (x - media); }, 0) / (n - 1));
    }
    return { n: n, media: media, mediana: mediana, menor: v[0], maior: v[n - 1], desvio: desvio, cv: media > 0 ? desvio / media * 100 : 0 };
  }

  /* precos: [{id, valor, marcado}]. cfg: {metodo: 'mediana'|'desvio'|'nenhum', inf, sup, k}.
     O corte é aplicado uma única vez, sobre os preços marcados. */
  function analisar(precos, cfg) {
    var marcados = precos.filter(function (p) { return p.marcado !== false; });
    var bruta = estatisticas(marcados.map(function (p) { return p.valor; }));
    var lim = { inf: null, sup: null, base: null };
    if (bruta && cfg.metodo === 'mediana') {
      lim.base = bruta.mediana; lim.inf = bruta.mediana * cfg.inf / 100; lim.sup = bruta.mediana * cfg.sup / 100;
    } else if (bruta && cfg.metodo === 'desvio') {
      lim.base = bruta.media; lim.inf = bruta.media - cfg.k * bruta.desvio; lim.sup = bruta.media + cfg.k * bruta.desvio;
    }
    var linhas = precos.map(function (p) {
      var s = 'valido';
      if (p.marcado === false) s = 'fora';
      else if (lim.inf !== null && p.valor < lim.inf) s = 'inexequivel';
      else if (lim.sup !== null && p.valor > lim.sup) s = 'excessivo';
      return { id: p.id, valor: p.valor, situacao: s };
    });
    var validos = linhas.filter(function (l) { return l.situacao === 'valido'; }).map(function (l) { return l.valor; });
    var saneada = estatisticas(validos);
    return { linhas: linhas, bruta: bruta, saneada: saneada, limites: lim, validos: validos.length, poucos: validos.length < 3 };
  }

  function referencia(saneada, criterio) {
    if (!saneada) return null;
    var v = criterio === 'media' ? saneada.media : criterio === 'menor' ? saneada.menor : saneada.mediana;
    return arred(v);
  }

  /* Sugestão da demo: amostra homogênea (CV até 25%) usa a média; acima disso, a mediana. */
  function sugerir(saneada) { return saneada && saneada.cv <= 25 ? 'media' : 'mediana'; }

  window.CestaGovCalc = { arred: arred, estatisticas: estatisticas, analisar: analisar, referencia: referencia, sugerir: sugerir };

  /* ---------- estado ---------- */
  var D = window.CestaGovDados;
  var CHAVE = 'lsagi.demo.cestagov.v1';
  var ROTAS = ['pesquisa', 'coleta', 'analise', 'relatorio'];
  var CRITERIOS = { mediana: 'Mediana', media: 'Média saneada', menor: 'Menor preço' };
  var E = null;

  function novoEstado() {
    var itens = {};
    D.inicial.forEach(function (id) { itens[id] = item(id).qtd; });
    return { itens: itens, fora: {}, metodo: 'mediana', inf: 70, sup: 130, k: 1, criterio: {}, justificativa: {} };
  }
  function carregar() {
    try {
      var bruto = window.localStorage.getItem(CHAVE);
      var e = bruto ? JSON.parse(bruto) : null;
      if (e && typeof e === 'object' && e.itens && e.fora && e.criterio && e.justificativa) {
        var limpo = novoEstado();
        limpo.itens = {};
        D.catalogo.forEach(function (it) {
          var q = Number(e.itens[it.id]);
          if (q >= 1 && q <= 999999) limpo.itens[it.id] = Math.floor(q);
          if (CRITERIOS[e.criterio[it.id]]) limpo.criterio[it.id] = e.criterio[it.id];
          if (typeof e.justificativa[it.id] === 'string') limpo.justificativa[it.id] = e.justificativa[it.id].slice(0, 600);
          it.precos.forEach(function (p) { if (e.fora[p.id] === true) limpo.fora[p.id] = true; });
        });
        if (['mediana', 'desvio', 'nenhum'].indexOf(e.metodo) >= 0) limpo.metodo = e.metodo;
        limpo.inf = faixa(e.inf, 1, 99, 70); limpo.sup = faixa(e.sup, 101, 300, 130); limpo.k = faixa(e.k, 0.5, 3, 1);
        return limpo;
      }
    } catch (err) { /* sem armazenamento: segue em memória */ }
    return novoEstado();
  }
  function salvar() {
    try { window.localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (err) { /* segue em memória */ }
  }
  function faixa(v, min, max, padrao) {
    var n = Number(String(v).replace(',', '.'));
    return isFinite(n) && n >= min && n <= max ? n : padrao;
  }

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  function moeda(n) { return n == null ? 'sem dado' : fmtMoeda.format(n); }
  function pct(n) { return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; }
  function num(n) { return Number(n).toLocaleString('pt-BR'); }
  function dataDe(dias) { return new Date(Date.now() - dias * 864e5).toLocaleDateString('pt-BR'); }
  function item(id) { return D.catalogo.filter(function (i) { return i.id === id; })[0]; }
  function qtdTexto(it) {
    var q = E.itens[it.id];
    return num(q) + ' ' + (q === 1 ? it.unidade : it.unidade === 'galão' ? 'galões' : it.unidade + 's');
  }
  function escolhidos() { return D.catalogo.filter(function (i) { return E.itens[i.id]; }); }
  function alertaPrazo(p) {
    if (p.dias > 365) return 'Preço com mais de 1 ano. Avalie desmarcar ou atualizar a fonte.';
    if (p.fonte === 'cotacao' && p.dias > 180) return 'Cotação de fornecedor com mais de 6 meses. A IN 65/2021 pede cotação mais recente.';
    return '';
  }
  function cfg() { return { metodo: E.metodo, inf: E.inf, sup: E.sup, k: E.k }; }
  function analise(it) {
    return analisar(it.precos.map(function (p) { return { id: p.id, valor: p.valor, marcado: !E.fora[p.id] }; }), cfg());
  }
  function criterioDe(it, a) { return E.criterio[it.id] || sugerir(a.saneada); }
  function motivo(l, a) {
    var lim = a.limites;
    if (l.situacao === 'fora') return 'Fonte desmarcada pelo servidor na coleta. Não entra no cálculo.';
    if (l.situacao === 'valido') return 'Dentro dos limites. Entra no cálculo.';
    var baixo = l.situacao === 'inexequivel';
    var rotulo = baixo ? 'inexequível' : 'excessivo';
    if (E.metodo === 'mediana') {
      return moeda(l.valor) + ' está ' + (baixo ? 'abaixo de ' + num(E.inf) : 'acima de ' + num(E.sup)) + '% da mediana (' + moeda(lim.base) +
        '). Limite ' + (baixo ? 'inferior' : 'superior') + ': ' + moeda(baixo ? lim.inf : lim.sup) + '. Tratado como ' + rotulo + '.';
    }
    return moeda(l.valor) + ' está ' + (baixo ? 'abaixo' : 'acima') + ' da média (' + moeda(lim.base) + ') ' + (baixo ? 'menos ' : 'mais ') +
      num(E.k) + ' desvio(s) padrão. Limite: ' + moeda(baixo ? lim.inf : lim.sup) + '. Tratado como ' + rotulo + '.';
  }
  function metodoTexto() {
    if (E.metodo === 'mediana') return 'Descarte por faixa da mediana: sai o preço abaixo de ' + num(E.inf) + '% (inexequível) ou acima de ' + num(E.sup) + '% (excessivo) da mediana dos preços marcados.';
    if (E.metodo === 'desvio') return 'Descarte por desvio padrão: sai o preço fora do intervalo da média mais ou menos ' + num(E.k) + ' desvio(s) padrão dos preços marcados.';
    return 'Sem descarte automático: todos os preços marcados entram no cálculo.';
  }
  function justificativaPadrao(it, a) {
    if (!a.saneada) return 'Não há preço válido para este item.';
    var c = criterioDe(it, a);
    var base = a.validos + ' preço(s) válido(s), coeficiente de variação de ' + pct(a.saneada.cv) + '. ';
    if (c === 'media') return base + 'A amostra saneada é homogênea, por isso a média representa bem o mercado.';
    if (c === 'menor') return base + 'Adotado o menor preço válido, por ser o mais vantajoso entre os preços aceitos na pesquisa.';
    return base + 'Adotada a mediana, que sofre menos influência de valores extremos.';
  }
  function justificativa(it, a) {
    var t = E.justificativa[it.id];
    return t && t.trim() ? t : justificativaPadrao(it, a);
  }
  function seloSituacao(s) {
    var r = { valido: 'Válido', inexequivel: 'Inexequível', excessivo: 'Excessivo', fora: 'Desmarcado' }[s];
    return '<span class="selo selo-' + s + '">' + r + '</span>';
  }
  function total() {
    return arred(escolhidos().reduce(function (s, it) {
      var a = analise(it); var r = referencia(a.saneada, criterioDe(it, a));
      return s + (r == null ? 0 : arred(r * E.itens[it.id]));
    }, 0));
  }
  function avisar(txt) {
    var a = $('#aviso');
    a.innerHTML = txt ? '<p class="aviso">' + esc(txt) + '</p>' : '';
  }
  function navegacao(ant, prox, rotuloProx) {
    return '<div class="acoes navegacao">' +
      (ant ? '<a class="botao secundario" href="#/' + ant + '">Voltar</a>' : '<span></span>') +
      (prox ? '<a class="botao" href="#/' + prox + '">' + esc(rotuloProx) + '</a>' : '') + '</div>';
  }
  function semItens() {
    return '<div class="cartao vazio"><p>Nenhum item na pesquisa. Escolha ao menos um item do catálogo.</p>' +
      '<p><a class="botao" href="#/pesquisa">Escolher itens</a></p></div>';
  }

  /* ---------- telas ---------- */
  function telaPesquisa() {
    var grupos = {};
    D.catalogo.forEach(function (it) { (grupos[it.grupo] = grupos[it.grupo] || []).push(it); });
    var h = '<h1 tabindex="-1">Nova pesquisa de preços</h1>' +
      '<p class="lide">Escolha os itens que o órgão pretende contratar e informe a quantidade. O catálogo abaixo é um exemplo com 8 itens.</p>' +
      '<div class="cartao"><dl class="pares"><div><dt>Órgão</dt><dd>' + esc(D.orgao) + '</dd></div><div><dt>Setor</dt><dd>' + esc(D.setor) + '</dd></div>' +
      '<div><dt>Processo</dt><dd>' + esc(D.processo) + '</dd></div><div><dt>Base legal</dt><dd>Art. 23 da Lei 14.133/2021 e IN SEGES/ME 65/2021</dd></div></dl></div>';
    Object.keys(grupos).forEach(function (g) {
      h += '<section class="cartao"><h2>' + esc(g) + '</h2><ul class="catalogo">';
      grupos[g].forEach(function (it) {
        var on = !!E.itens[it.id];
        h += '<li class="' + (on ? 'escolhido' : '') + '">' +
          '<label class="marcar"><input type="checkbox" id="item-' + it.id + '" data-item="' + it.id + '"' + (on ? ' checked' : '') + '>' +
          '<span><strong>' + esc(it.nome) + '</strong><small>Unidade: ' + esc(it.unidade) + ' · ' + it.precos.length + ' preços de exemplo</small></span></label>' +
          '<label class="qtd">Quantidade<input type="number" inputmode="numeric" min="1" max="999999" step="1" id="qtd-' + it.id + '" data-qtd="' + it.id + '" value="' + (E.itens[it.id] || it.qtd) + '"' + (on ? '' : ' disabled') + '></label></li>';
      });
      h += '</ul></section>';
    });
    var n = escolhidos().length;
    h += '<p class="resumo-linha"><strong>' + n + '</strong> ' + (n === 1 ? 'item escolhido' : 'itens escolhidos') + '.</p>' + navegacao(null, 'coleta', 'Coletar preços');
    return h;
  }

  function telaColeta() {
    var its = escolhidos();
    var h = '<h1 tabindex="-1">Coleta de preços</h1>' +
      '<p class="lide">Para cada item, a demo mostra preços de exemplo por tipo de fonte. Desmarque o que não for comparável. No produto, a busca nas fontes públicas será automática; aqui os links ficam desativados.</p>';
    if (!its.length) return h + semItens();
    its.forEach(function (it) {
      var marcados = it.precos.filter(function (p) { return !E.fora[p.id]; }).length;
      h += '<section class="cartao"><div class="cab-item"><h2>' + esc(it.nome) + '</h2><p class="apoio">' + esc(qtdTexto(it)) + ' · ' + marcados + ' de ' + it.precos.length + ' fontes marcadas</p></div>' +
        '<table class="tabela"><caption class="so-leitor">Preços coletados para ' + esc(it.nome) + '</caption><thead><tr><th scope="col">Usar</th><th scope="col">Fonte</th><th scope="col">Origem</th><th scope="col">Data</th><th scope="col" class="n">Preço unitário</th></tr></thead><tbody>';
      it.precos.forEach(function (p) {
        var al = alertaPrazo(p);
        h += '<tr class="' + (E.fora[p.id] ? 'desmarcada' : '') + '">' +
          '<td data-rotulo="Usar"><input type="checkbox" class="caixa" id="p-' + p.id + '" data-preco="' + p.id + '"' + (E.fora[p.id] ? '' : ' checked') + ' aria-label="Usar o preço de ' + esc(moeda(p.valor)) + ', ' + esc(D.fontes[p.fonte].rotulo) + '"></td>' +
          '<td data-rotulo="Fonte"><span>' + esc(D.fontes[p.fonte].rotulo) + '<span class="apoio">' + esc(D.fontes[p.fonte].base) + '</span></span></td>' +
          '<td data-rotulo="Origem"><span>' + esc(p.origem) + '<span class="apoio">' + esc(p.doc) + ' · <span class="link-off" aria-disabled="true">ver na fonte (desativado na demo)</span></span></span></td>' +
          '<td data-rotulo="Data"><span>' + dataDe(p.dias) + (al ? '<span class="apoio alerta-prazo">' + esc(al) + '</span>' : '') + '</span></td>' +
          '<td data-rotulo="Preço unitário" class="n">' + moeda(p.valor) + '</td></tr>';
      });
      h += '</tbody></table></section>';
    });
    return h + navegacao('pesquisa', 'analise', 'Analisar preços');
  }

  function quadro(titulo, s) {
    if (!s) return '<div class="quadro"><h3>' + titulo + '</h3><p class="apoio">Sem preços.</p></div>';
    return '<div class="quadro"><h3>' + titulo + '</h3><dl class="numeros">' +
      '<div><dt>Preços</dt><dd>' + s.n + '</dd></div><div><dt>Menor</dt><dd>' + moeda(s.menor) + '</dd></div>' +
      '<div><dt>Média</dt><dd>' + moeda(s.media) + '</dd></div><div><dt>Mediana</dt><dd>' + moeda(s.mediana) + '</dd></div>' +
      '<div><dt>Desvio padrão</dt><dd>' + moeda(s.desvio) + '</dd></div><div><dt>Coef. de variação</dt><dd>' + pct(s.cv) + '</dd></div></dl></div>';
  }

  function telaAnalise() {
    var its = escolhidos();
    var h = '<h1 tabindex="-1">Análise estatística</h1>' +
      '<p class="lide">O cálculo é feito agora, no seu navegador, com os preços marcados na coleta. O sistema calcula e explica. A decisão sobre o valor de referência é do servidor.</p>';
    if (!its.length) return h + semItens();
    h += '<section class="cartao metodo"><h2>Critério de descarte</h2><div class="campos">' +
      '<label>Método<select id="metodo" data-cfg="metodo">' +
      '<option value="mediana"' + (E.metodo === 'mediana' ? ' selected' : '') + '>Faixa em torno da mediana</option>' +
      '<option value="desvio"' + (E.metodo === 'desvio' ? ' selected' : '') + '>Média mais ou menos desvio padrão</option>' +
      '<option value="nenhum"' + (E.metodo === 'nenhum' ? ' selected' : '') + '>Sem descarte automático</option></select></label>';
    if (E.metodo === 'mediana') {
      h += '<label>Inexequível abaixo de (% da mediana)<input type="number" id="inf" data-cfg="inf" min="1" max="99" step="1" value="' + E.inf + '"></label>' +
        '<label>Excessivo acima de (% da mediana)<input type="number" id="sup" data-cfg="sup" min="101" max="300" step="1" value="' + E.sup + '"></label>';
    } else if (E.metodo === 'desvio') {
      h += '<label>Quantidade de desvios padrão<input type="number" id="k" data-cfg="k" min="0.5" max="3" step="0.5" value="' + E.k + '"></label>';
    }
    h += '</div><p class="explica">' + esc(metodoTexto()) + ' O corte é aplicado uma vez. Os percentuais são parâmetros do órgão e podem ser ajustados.</p></section>';

    its.forEach(function (it) {
      var a = analise(it); var c = criterioDe(it, a); var sug = sugerir(a.saneada); var ref = referencia(a.saneada, c);
      h += '<section class="cartao" data-secao="' + it.id + '"><div class="cab-item"><h2>' + esc(it.nome) + '</h2><p class="apoio">' + esc(qtdTexto(it)) + '</p></div>';
      if (a.poucos) {
        h += '<p class="bloqueio" data-poucos="' + it.id + '">Atenção: ' + (a.validos === 0 ? 'nenhum preço válido' : a.validos === 1 ? 'só 1 preço válido' : 'só 2 preços válidos') +
          '. A IN 65/2021 pede ao menos três. Com menos, o gestor precisa justificar nos autos e a autoridade competente precisa aprovar. Amplie a coleta ou registre a justificativa.</p>';
      }
      if (a.saneada && a.saneada.cv > 25) {
        h += '<p class="nota-cv">Coeficiente de variação acima de 25% mesmo após o descarte. Os preços merecem análise crítica antes de fechar o valor.</p>';
      }
      h += '<table class="tabela"><caption class="so-leitor">Tratamento dos preços de ' + esc(it.nome) + '</caption><thead><tr><th scope="col">Fonte</th><th scope="col" class="n">Preço</th><th scope="col">Situação</th><th scope="col">Motivo</th></tr></thead><tbody>';
      a.linhas.forEach(function (l, i) {
        var p = it.precos[i];
        h += '<tr class="linha-' + l.situacao + '"><td data-rotulo="Fonte"><span>' + esc(D.fontes[p.fonte].rotulo) + '<span class="apoio">' + esc(p.origem) + '</span></span></td>' +
          '<td data-rotulo="Preço" class="n">' + moeda(l.valor) + '</td><td data-rotulo="Situação">' + seloSituacao(l.situacao) + '</td>' +
          '<td data-rotulo="Motivo" class="motivo"><span>' + esc(motivo(l, a)) + '</span></td></tr>';
      });
      h += '</tbody></table><div class="quadros">' + quadro('Preços marcados', a.bruta) + quadro('Após o descarte', a.saneada) + '</div>';
      if (a.saneada) {
        h += '<fieldset class="criterio"><legend>Valor de referência</legend><div class="opcoes">';
        Object.keys(CRITERIOS).forEach(function (k) {
          h += '<label class="opcao"><input type="radio" name="crit-' + it.id + '" id="crit-' + it.id + '-' + k + '" data-criterio="' + it.id + '" value="' + k + '"' + (c === k ? ' checked' : '') + '>' +
            '<span><strong>' + CRITERIOS[k] + '</strong><span class="valor">' + moeda(referencia(a.saneada, k)) + '</span>' + (k === sug ? '<small>sugerido</small>' : '') + '</span></label>';
        });
        h += '</div><p class="explica">Sugestão: com coeficiente de variação até 25%, a média; acima disso, a mediana. O menor preço fica à escolha do servidor.</p>' +
          '<label class="just">Justificativa (vai para o relatório)<textarea id="just-' + it.id + '" data-just="' + it.id + '" rows="3" maxlength="600" placeholder="' + esc(justificativaPadrao(it, a)) + '">' + esc(E.justificativa[it.id] || '') + '</textarea></label>' +
          '<p class="total-item" data-ref="' + it.id + '">Referência: <strong>' + moeda(ref) + '</strong> por ' + esc(it.unidade) + ' · Estimado: <strong>' + moeda(arred(ref * E.itens[it.id])) + '</strong></p></fieldset>';
      }
      h += '</section>';
    });
    h += '<p class="resumo-linha">Valor total estimado: <strong id="total-geral">' + moeda(total()) + '</strong></p>';
    return h + navegacao('coleta', 'relatorio', 'Gerar relatório');
  }

  function telaRelatorio() {
    var its = escolhidos();
    var h = '<div class="sem-print"><h1 tabindex="-1">Relatório</h1><p class="lide">Mapa de apuração para juntar ao processo. Use o botão para imprimir ou salvar em PDF.</p>';
    if (!its.length) return h + '</div>' + semItens();
    h += '<div class="acoes"><button type="button" class="botao" data-acao="imprimir">Imprimir ou salvar em PDF</button><a class="botao secundario" href="#/analise">Voltar à análise</a></div></div>';
    h += '<article class="mapa"><header class="mapa-cab"><p class="mapa-demo">Documento de demonstração. Dados fictícios. Sem valor legal.</p>' +
      '<p class="mapa-org">' + esc(D.orgao) + ' · ' + esc(D.setor) + '</p><h2>Mapa de apuração de preços</h2>' +
      '<p>' + esc(D.processo) + ' · Emitido em ' + new Date().toLocaleDateString('pt-BR') + '</p>' +
      '<p>Base legal: art. 23 da Lei 14.133/2021 e IN SEGES/ME 65/2021.</p></header>' +
      '<section><h3>1. Método</h3><p>' + esc(metodoTexto()) + '</p><p>Estatísticas calculadas sobre os preços válidos: média, mediana, menor preço, desvio padrão amostral e coeficiente de variação.</p></section>';
    var descartes = 0;
    its.forEach(function (it, idx) {
      var a = analise(it); var c = criterioDe(it, a); var ref = referencia(a.saneada, c); var s = a.saneada;
      h += '<section class="mapa-item"><h3>' + (idx + 2) + '. Item ' + (idx + 1) + ': ' + esc(it.nome) + '</h3><p>Quantidade: ' + esc(qtdTexto(it)) + '</p>' +
        '<table class="tabela"><thead><tr><th scope="col">Fonte</th><th scope="col">Origem e documento</th><th scope="col">Data</th><th scope="col" class="n">Preço</th><th scope="col">Situação e motivo</th></tr></thead><tbody>';
      a.linhas.forEach(function (l, i) {
        var p = it.precos[i];
        if (l.situacao !== 'valido') descartes += 1;
        h += '<tr><td data-rotulo="Fonte">' + esc(D.fontes[p.fonte].rotulo) + '</td><td data-rotulo="Origem"><span>' + esc(p.origem) + '<span class="apoio">' + esc(p.doc) + '</span></span></td>' +
          '<td data-rotulo="Data">' + dataDe(p.dias) + '</td><td data-rotulo="Preço" class="n">' + moeda(l.valor) + '</td>' +
          '<td data-rotulo="Situação" class="motivo"><span>' + seloSituacao(l.situacao) + (l.situacao === 'valido' ? '' : '<span class="apoio">' + esc(motivo(l, a)) + '</span>') + '</span></td></tr>';
      });
      h += '</tbody></table>';
      if (s) {
        h += '<dl class="numeros mapa-num"><div><dt>Preços válidos</dt><dd>' + s.n + '</dd></div><div><dt>Menor</dt><dd>' + moeda(s.menor) + '</dd></div><div><dt>Média</dt><dd>' + moeda(s.media) + '</dd></div>' +
          '<div><dt>Mediana</dt><dd>' + moeda(s.mediana) + '</dd></div><div><dt>Desvio padrão</dt><dd>' + moeda(s.desvio) + '</dd></div><div><dt>Coef. de variação</dt><dd>' + pct(s.cv) + '</dd></div></dl>' +
          '<p><strong>Valor de referência (' + CRITERIOS[c].toLowerCase() + '): ' + moeda(ref) + '</strong> por ' + esc(it.unidade) + '. Estimado do item: <strong>' + moeda(arred(ref * E.itens[it.id])) + '</strong>.</p>' +
          '<p>Justificativa: ' + esc(justificativa(it, a)) + '</p>';
      } else {
        h += '<p><strong>Sem preço válido. Item fora do total.</strong></p>';
      }
      if (a.poucos) h += '<p class="mapa-alerta">Menos de três preços válidos. Exige justificativa do gestor nos autos e aprovação da autoridade competente (IN 65/2021).</p>';
      h += '</section>';
    });
    h += '<section class="mapa-total"><h3>' + (its.length + 2) + '. Resumo</h3><table class="tabela"><thead><tr><th scope="col">Item</th><th scope="col" class="n">Qtd.</th><th scope="col" class="n">Referência</th><th scope="col" class="n">Estimado</th></tr></thead><tbody>';
    its.forEach(function (it) {
      var a = analise(it); var ref = referencia(a.saneada, criterioDe(it, a));
      h += '<tr><td data-rotulo="Item">' + esc(it.nome) + '</td><td data-rotulo="Qtd." class="n">' + num(E.itens[it.id]) + '</td><td data-rotulo="Referência" class="n">' + moeda(ref) + '</td><td data-rotulo="Estimado" class="n">' + (ref == null ? 'sem dado' : moeda(arred(ref * E.itens[it.id]))) + '</td></tr>';
    });
    h += '</tbody></table><p class="mapa-valor">Valor total estimado: <strong id="total-relatorio">' + moeda(total()) + '</strong></p>' +
      '<p>Preços fora do cálculo nesta pesquisa: ' + descartes + '.</p></section>' +
      '<div class="assinaturas"><p>Responsável pela pesquisa</p><p>Autoridade competente</p></div>' +
      '<footer class="mapa-rod">Documento de demonstração gerado pelo protótipo do CestaGov (LS AGI Brasil). Órgãos, fornecedores, CNPJs e preços são fictícios.</footer></article>';
    return h;
  }

  var TELAS = { pesquisa: telaPesquisa, coleta: telaColeta, analise: telaAnalise, relatorio: telaRelatorio };

  /* ---------- montagem ---------- */
  function rota() {
    var r = (window.location.hash || '').replace(/^#\/?/, '');
    return ROTAS.indexOf(r) >= 0 ? r : 'pesquisa';
  }
  function desenhar(manterFoco) {
    var r = rota();
    var ativo = manterFoco && document.activeElement ? document.activeElement.id : '';
    $('#conteudo').innerHTML = TELAS[r]();
    $$('.menu a').forEach(function (a) {
      if (a.getAttribute('data-rota') === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var n = escolhidos().length;
    $('#topo-resumo').textContent = n + (n === 1 ? ' item' : ' itens') + ' · ' + moeda(total());
    document.title = { pesquisa: 'Nova pesquisa', coleta: 'Coleta', analise: 'Análise', relatorio: 'Relatório' }[r] + ' · CestaGov · Demonstração';
    if (ativo) { var el = document.getElementById(ativo); if (el) el.focus(); }
    else if (!manterFoco) { var h1 = $('#conteudo h1'); if (h1 && desenhar.jaAbriu) h1.focus(); window.scrollTo(0, 0); }
    desenhar.jaAbriu = true;
  }
  function mudou() { salvar(); desenhar(true); }

  document.addEventListener('change', function (ev) {
    var t = ev.target; var id;
    if ((id = t.getAttribute('data-item'))) {
      if (t.checked) E.itens[id] = faixa($('#qtd-' + id).value, 1, 999999, item(id).qtd); else delete E.itens[id];
      mudou();
    } else if ((id = t.getAttribute('data-qtd'))) {
      E.itens[id] = Math.floor(faixa(t.value, 1, 999999, item(id).qtd)); mudou();
    } else if ((id = t.getAttribute('data-preco'))) {
      if (t.checked) delete E.fora[id]; else E.fora[id] = true;
      mudou();
    } else if ((id = t.getAttribute('data-cfg'))) {
      if (id === 'metodo') E.metodo = ['mediana', 'desvio', 'nenhum'].indexOf(t.value) >= 0 ? t.value : 'mediana';
      if (id === 'inf') E.inf = faixa(t.value, 1, 99, 70);
      if (id === 'sup') E.sup = faixa(t.value, 101, 300, 130);
      if (id === 'k') E.k = faixa(t.value, 0.5, 3, 1);
      mudou();
    } else if ((id = t.getAttribute('data-criterio'))) {
      E.criterio[id] = t.value; mudou();
    } else if ((id = t.getAttribute('data-just'))) {
      E.justificativa[id] = t.value.slice(0, 600); salvar();
    }
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-acao]') : null;
    if (!b) return;
    var acao = b.getAttribute('data-acao');
    if (acao === 'imprimir') window.print();
    if (acao === 'reiniciar') {
      E = novoEstado();
      try { window.localStorage.removeItem(CHAVE); } catch (err) { /* nada a limpar */ }
      avisar('Demo reiniciada. A pesquisa voltou ao exemplo inicial.');
      if (rota() === 'pesquisa') desenhar(false); else window.location.hash = '#/pesquisa';
    }
  });
  window.addEventListener('hashchange', function () { avisar(''); desenhar(false); });

  E = carregar();
  desenhar(false);
})();
