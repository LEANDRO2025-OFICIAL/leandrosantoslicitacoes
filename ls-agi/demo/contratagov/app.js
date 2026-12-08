/* ContrataGov demo. Sem rede, sem armazenamento: tudo vive na memória da aba. */
(function (raiz) {
  "use strict";

  /* ---------- Motor de risco (funções puras, testadas em teste-risco.js) ---------- */

  var FASES = ["nao_iniciado", "etp", "tr", "licitacao", "contratado"];
  var ROTULO_FASE = { nao_iniciado: "Não iniciado", etp: "ETP", tr: "TR", licitacao: "Licitação", contratado: "Contratado" };
  /* Dias corridos ainda necessários até assinar o contrato, a partir de cada fase. */
  var DIAS_ATE_CONTRATO = { nao_iniciado: 125, etp: 110, tr: 85, licitacao: 45, contratado: 0 };
  /* Dias necessários depois de concluir a fase atual (usado no calendário). */
  var DIAS_APOS_FASE = { nao_iniciado: 125, etp: 95, tr: 75, licitacao: 15, contratado: 0 };
  /* Quanto do caminho ainda depende de terceiros e de outras áreas. */
  var DEPENDENCIA_FASE = { nao_iniciado: 5, etp: 4, tr: 3, licitacao: 2, contratado: 1 };
  var LIMITE = { alto: 3.0, medio: 1.5 };
  var DIA = 86400000;

  function paraData(iso) {
    var p = String(iso).split("-");
    return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function paraISO(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function diasEntre(deISO, ateISO) { return Math.round((paraData(ateISO) - paraData(deISO)) / DIA); }
  function somaDias(iso, dias) { return paraISO(paraData(iso) + dias * DIA); }
  /* O ciclo da demo acompanha a data informada: dois períodos já vencidos, um em curso e um futuro. */
  var DESLOCAMENTO = [-139, -48, 44, 136];
  function montarCiclo(hojeISO) {
    var prazos = DESLOCAMENTO.map(function (d) { return somaDias(hojeISO, d); });
    return { hoje: hojeISO, prazos: prazos, fim: prazos[3], inicio: somaDias(prazos[3], -364) };
  }
  function prazoDoPeriodo(ciclo, periodo) {
    if (periodo < 1 || periodo > 4) { throw new Error("Período deve estar entre 1 e 4"); }
    return ciclo.prazos[periodo - 1];
  }

  function folgaParaEscala(dias) {
    if (dias < 0) { throw new Error("Folga não pode ser negativa"); }
    if (dias >= 90) { return 5; }
    if (dias >= 60) { return 4; }
    if (dias >= 30) { return 3; }
    if (dias >= 15) { return 2; }
    return 1;
  }
  function valorParaCriticidade(valor) {
    if (valor < 0) { throw new Error("Valor não pode ser negativo"); }
    if (valor >= 1000000) { return 5; }
    if (valor >= 500000) { return 4; }
    if (valor >= 100000) { return 3; }
    if (valor >= 50000) { return 2; }
    return 1;
  }

  /* Pontuação = (criticidade x dependência x histórico) / (folga x 5). Cada fator vai de 1 a 5. */
  function calcularRisco(f) {
    ["criticidade", "dependencia", "historico", "folga"].forEach(function (k) {
      var v = f[k];
      if (typeof v !== "number" || !isFinite(v)) { throw new Error("Fator " + k + " deve ser um número"); }
      if (v < 1 || v > 5) { throw new Error("Fator " + k + " deve estar entre 1 e 5"); }
    });
    var bruto = (f.criticidade * f.dependencia * f.historico) / (f.folga * 5);
    var classe = bruto >= LIMITE.alto ? "alto" : (bruto >= LIMITE.medio ? "medio" : "baixo");
    return { score: Math.round(bruto * 100) / 100, classe: classe, fatores: f };
  }

  function avaliarItem(item, hojeISO, ciclo) {
    if (FASES.indexOf(item.situacao) < 0) { throw new Error("Situação desconhecida: " + item.situacao); }
    var prazo = prazoDoPeriodo(ciclo, item.trimestre);
    var contratado = item.situacao === "contratado";
    var diasAtePrazo = diasEntre(hojeISO, prazo);
    var diasNecessarios = DIAS_ATE_CONTRATO[item.situacao];
    var saldo = diasAtePrazo - diasNecessarios;
    var folgaDias = contratado ? null : Math.max(0, saldo);
    var fatores = {
      criticidade: valorParaCriticidade(item.valor),
      dependencia: DEPENDENCIA_FASE[item.situacao],
      historico: item.historico,
      folga: contratado ? 5 : folgaParaEscala(folgaDias)
    };
    var r = calcularRisco(fatores);
    r.prazo = prazo;
    r.diasAtePrazo = diasAtePrazo;
    r.diasNecessarios = diasNecessarios;
    r.saldoDias = contratado ? null : saldo;
    r.folgaDias = folgaDias;
    r.estouraExercicio = !contratado && diasEntre(hojeISO, ciclo.fim) < diasNecessarios;
    r.recomendacao = recomendar(item, r);
    return r;
  }

  function recomendar(item, r) {
    if (item.situacao === "contratado") { return "Contrato assinado. Acompanhar a execução e registrar as entregas."; }
    if (r.estouraExercicio) { return "O tempo que falta não cabe mais no ciclo do plano. Avaliar com a autoridade competente a reprogramação para o próximo PCA ou outra solução legal, com justificativa registrada."; }
    if (r.saldoDias < 0) { return "A data prevista já não comporta as fases que faltam. Repactuar a data com a secretaria e dar prioridade na fila de compras ainda esta semana."; }
    if (r.classe === "alto") {
      if (item.historico >= 4) { return "Histórico ruim em compras parecidas. Revisar a especificação e a pesquisa de preços antes de publicar e nomear um responsável pelo cronograma."; }
      return "Dar prioridade a este item. Definir responsável e data para concluir a fase de " + ROTULO_FASE[item.situacao] + " e acompanhar toda semana.";
    }
    if (r.classe === "medio") { return "Acompanhar a cada quinze dias. Concluir a fase atual até " + formatarData(dataLimiteFase(item, r.prazo)) + " para manter a folga."; }
    return "Seguir o cronograma. Nenhuma ação extra é necessária agora.";
  }

  /* Data limite: iniciar a fase interna (não iniciado) ou concluir a fase atual. */
  function dataLimiteFase(item, prazoISO) { return somaDias(prazoISO, -DIAS_APOS_FASE[item.situacao]); }

  function situacaoDoAlerta(diasParaLimite) {
    if (diasParaLimite < 0) { return "vencido"; }
    if (diasParaLimite <= 30) { return "proximo"; }
    return "no_prazo";
  }

  function aderencia(itens) {
    var t = [1, 2, 3, 4].map(function (n) { return { trimestre: n, planejado: 0, contratado: 0 }; });
    itens.forEach(function (i) {
      t[i.trimestre - 1].planejado += i.valor;
      if (i.situacao === "contratado") { t[i.trimestre - 1].contratado += i.valor; }
    });
    return t;
  }

  /* Resumo encadeado ilustrativo (FNV-1a de 32 bits). Não é criptografia. */
  function resumo(texto) {
    var h = 0x811c9dc5;
    for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function resumoEvento(ev, anterior) {
    return resumo([anterior, ev.seq, ev.dataUTC, ev.autor, ev.acao, ev.entidade, ev.anterior, ev.novo].join("|"));
  }
  function cadeiaIntegra(eventos) {
    var ant = "00000000";
    for (var i = 0; i < eventos.length; i++) {
      if (eventos[i].seq !== i + 1 || eventos[i].hash !== resumoEvento(eventos[i], ant)) { return false; }
      ant = eventos[i].hash;
    }
    return true;
  }

  function formatarData(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }

  var MOTOR = {
    FASES: FASES, calcularRisco: calcularRisco, folgaParaEscala: folgaParaEscala,
    valorParaCriticidade: valorParaCriticidade, avaliarItem: avaliarItem, montarCiclo: montarCiclo, prazoDoPeriodo: prazoDoPeriodo,
    diasEntre: diasEntre, dataLimiteFase: dataLimiteFase, situacaoDoAlerta: situacaoDoAlerta,
    aderencia: aderencia, resumoEvento: resumoEvento, cadeiaIntegra: cadeiaIntegra
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = MOTOR; }
  if (typeof document === "undefined") { return; }
  raiz.CG_MOTOR = MOTOR;

  /* ---------- Interface ---------- */

  var D = raiz.CG_DADOS;
  var AGORA = new Date();
  var HOJE = paraISO(Date.UTC(AGORA.getFullYear(), AGORA.getMonth(), AGORA.getDate()));
  var ANO = AGORA.getFullYear();
  var CICLO = montarCiclo(HOJE);
  var MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function rotuloPeriodo(n) { var p = CICLO.prazos[n - 1].split("-"); return MES_CURTO[Number(p[1]) - 1] + "/" + p[0].slice(2); }
  D.editais.forEach(function (e) { e.prazo = somaDias(HOJE, e.prazoDias); });
  var ROTULO_CLASSE = { alto: "Alto", medio: "Médio", baixo: "Baixo" };
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var USUARIO = "Visitante da demonstração";

  var estado = {
    itens: D.itens.map(function (i) { return Object.assign({}, i); }),
    eventos: [],
    filtro: { secretaria: "", situacao: "" },
    proposta: null,
    protocolos: 0,
    relogio: AGORA.getTime() - 7 * 60000
  };

  function registrar(autor, acao, entidade, anterior, novo, quando) {
    var ant = estado.eventos.length ? estado.eventos[estado.eventos.length - 1].hash : "00000000";
    if (!quando) { estado.relogio = Math.max(Date.now(), estado.relogio + 60000); quando = estado.relogio; }
    var ev = { seq: estado.eventos.length + 1, dataUTC: new Date(quando).toISOString().slice(0, 16).replace("T", " "), autor: autor, acao: acao, entidade: entidade, anterior: anterior, novo: novo };
    ev.hash = resumoEvento(ev, ant);
    estado.eventos.push(Object.freeze(ev));
  }
  D.eventosIniciais.forEach(function (e, n) {
    registrar(e.autor, e.acao, e.entidade, e.anterior, e.novo, paraData(HOJE) - (210 - n * 60) * DIA + (14 * 60 + 10 + n * 9) * 60000);
  });

  var moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  function dinheiro(v) { return moeda.format(v); }
  function curto(v) {
    if (v >= 1000000) { return (v / 1000000).toFixed(1).replace(".", ",") + " mi"; }
    if (v >= 1000) { return Math.round(v / 1000) + " mil"; }
    return String(v);
  }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    montar(el, attrs, arguments, false);
    return el;
  }
  function s(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    montar(el, attrs, arguments, true);
    return el;
  }
  function montar(el, attrs, args, svg) {
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) { return; }
      if (k === "text") { el.textContent = v; }
      else if (k === "clique") { el.addEventListener("click", v); }
      else if (k === "muda") { el.addEventListener("change", v); }
      else if (k === "class" && !svg) { el.className = v; }
      else { el.setAttribute(k, v === true ? "" : v); }
    });
    for (var i = 2; i < args.length; i++) { juntar(el, args[i]); }
  }
  function juntar(el, filho) {
    if (filho === null || filho === undefined || filho === false) { return; }
    if (Array.isArray(filho)) { filho.forEach(function (f) { juntar(el, f); }); return; }
    el.appendChild(typeof filho === "string" ? document.createTextNode(filho) : filho);
  }
  function avisar(texto) { document.getElementById("vivo").textContent = texto; }

  function avaliar(item) { return avaliarItem(item, HOJE, CICLO); }
  function selo(classe) { return h("span", { class: "selo selo-" + classe, text: "Risco " + ROTULO_CLASSE[classe].toLowerCase() }); }
  function seloFase(sit) { return h("span", { class: "fase fase-" + sit, text: ROTULO_FASE[sit] }); }
  function cabecalho(titulo, texto) {
    return h("header", { class: "cab" }, h("h1", { text: titulo, tabindex: "-1" }), h("p", { text: texto }));
  }
  function kpi(rotulo, valor, nota, tom) {
    return h("div", { class: "kpi" + (tom ? " kpi-" + tom : "") }, h("p", { class: "kpi-r", text: rotulo }), h("p", { class: "kpi-v", text: valor }), nota ? h("p", { class: "kpi-n", text: nota }) : null);
  }
  function td(rotulo, conteudo, classe) {
    return h("td", { "data-rotulo": rotulo, class: classe || "" }, conteudo);
  }
  function tabela(legenda, colunas, linhas) {
    return h("table", { class: "tabela" },
      h("caption", { class: "so-leitor", text: legenda }),
      h("thead", {}, h("tr", {}, colunas.map(function (c) { return h("th", { scope: "col", text: c }); }))),
      h("tbody", {}, linhas));
  }

  function avancarFase(item) {
    var pos = FASES.indexOf(item.situacao);
    if (pos >= FASES.length - 1) { return; }
    var antes = avaliar(item).classe;
    var faseAntes = item.situacao;
    item.situacao = FASES[pos + 1];
    var depois = avaliar(item).classe;
    registrar(USUARIO, "Mudou a situação", item.id, ROTULO_FASE[faseAntes], ROTULO_FASE[item.situacao]);
    if (antes !== depois) { registrar("Sistema (cálculo automático)", "Reavaliou o risco", item.id, ROTULO_CLASSE[antes].toLowerCase(), ROTULO_CLASSE[depois].toLowerCase()); }
    avisar(item.id + " passou para " + ROTULO_FASE[item.situacao] + ". Risco " + ROTULO_CLASSE[depois].toLowerCase() + ".");
    desenhar(false);
  }

  /* ----- Tela 1: PCA ----- */
  function telaPCA() {
    var itens = estado.itens;
    var total = itens.reduce(function (a, i) { return a + i.valor; }, 0);
    var contratado = itens.filter(function (i) { return i.situacao === "contratado"; }).reduce(function (a, i) { return a + i.valor; }, 0);
    var altos = itens.filter(function (i) { return avaliar(i).classe === "alto"; }).length;
    var secretarias = itens.map(function (i) { return i.secretaria; }).filter(function (v, n, a) { return a.indexOf(v) === n; }).sort();
    var f = estado.filtro;
    var vistos = itens.filter(function (i) { return (!f.secretaria || i.secretaria === f.secretaria) && (!f.situacao || i.situacao === f.situacao); });

    function seletor(id, rotulo, chave, opcoes) {
      return h("div", { class: "campo" }, h("label", { for: id, text: rotulo }),
        h("select", { id: id, muda: function (e) { f[chave] = e.target.value; desenhar(false); document.getElementById(id).focus(); } },
          h("option", { value: "", text: "Todas" }),
          opcoes.map(function (o) { return h("option", { value: o[0], text: o[1], selected: f[chave] === o[0] }); })));
    }

    var linhas = vistos.map(function (i) {
      var r = avaliar(i);
      var fim = i.situacao === "contratado";
      return h("tr", {},
        td("Item", [h("span", { class: "cod", text: i.id }), h("a", { class: "obj", href: "#/risco/" + i.id, text: i.objeto })], "cheia"),
        td("Secretaria", i.secretaria),
        td("Valor estimado", dinheiro(i.valor), "num"),
        td("Previsto", "até " + formatarData(r.prazo), "num"),
        td("Situação", seloFase(i.situacao)),
        td("Risco", selo(r.classe)),
        td("Simular", fim ? h("span", { class: "fraco", text: "Concluído" }) : h("button", { type: "button", class: "btn btn-mini", "aria-label": "Avançar fase de " + i.id + " para " + ROTULO_FASE[FASES[FASES.indexOf(i.situacao) + 1]], clique: function () { avancarFase(i); }, text: "Avançar fase" })));
    });

    return [
      cabecalho("Plano de Contratações Anual", "Tudo o que as secretarias planejaram comprar no ciclo de " + formatarData(CICLO.inicio) + " a " + formatarData(CICLO.fim) + ", com a fase de cada item e o risco de não sair do papel."),
      h("section", { class: "kpis", "aria-label": "Resumo do plano" },
        kpi("Itens no plano", String(itens.length), secretarias.length + " secretarias"),
        kpi("Valor planejado", dinheiro(total)),
        kpi("Já contratado", Math.round(contratado / total * 100) + "%", dinheiro(contratado)),
        kpi("Itens em risco alto", String(altos), "Veja o motivo na tela Risco", altos ? "perigo" : "")),
      h("section", { class: "bloco" },
        h("div", { class: "filtros" },
          seletor("f-sec", "Secretaria", "secretaria", secretarias.map(function (x) { return [x, x]; })),
          seletor("f-sit", "Situação", "situacao", FASES.map(function (x) { return [x, ROTULO_FASE[x]]; })),
          h("p", { class: "conta", text: vistos.length + " de " + itens.length + " itens" })),
        vistos.length ? tabela("Itens do plano de contratações", ["Item", "Secretaria", "Valor estimado", "Previsto", "Situação", "Risco", "Simular"], linhas)
          : h("p", { class: "vazio", text: "Nenhum item com esses filtros. Escolha Todas para ver o plano inteiro." }),
        h("p", { class: "nota", text: "Avançar fase simula o andamento do processo. O risco é recalculado na hora e a mudança entra na trilha de auditoria." }))
    ];
  }

  /* ----- Tela 2: risco e aderência ----- */
  function grafico(serie) {
    var L = 400, A = 240, esq = 46, dir = 8, topo = 18, base = 204;
    var maximo = Math.max.apply(null, serie.map(function (q) { return q.planejado; }));
    var passo = maximo > 2000000 ? 1000000 : 500000;
    var teto = Math.max(passo, Math.ceil(maximo / passo) * passo);
    function y(v) { return base - (v / teto) * (base - topo); }
    var svg = s("svg", { viewBox: "0 0 " + L + " " + A, role: "img", "aria-labelledby": "gr-t gr-d", class: "grafico" },
      s("title", { id: "gr-t", text: "Planejado e contratado por período do plano" }),
      s("desc", { id: "gr-d", text: serie.map(function (q) { return "Período até " + formatarData(CICLO.prazos[q.trimestre - 1]) + ": planejado " + dinheiro(q.planejado) + ", contratado " + dinheiro(q.contratado); }).join(". ") + "." }));
    for (var v = 0; v <= teto; v += passo) {
      svg.appendChild(s("line", { x1: esq, x2: L - dir, y1: y(v), y2: y(v), class: v === 0 ? "eixo" : "grade" }));
      svg.appendChild(s("text", { x: esq - 6, y: y(v) + 3.5, class: "gr-eixo", "text-anchor": "end", text: v === 0 ? "0" : curto(v) }));
    }
    var faixa = (L - esq - dir) / 4, larg = 32, vao = 4;
    serie.forEach(function (q, n) {
      var x0 = esq + n * faixa + (faixa - (larg * 2 + vao)) / 2;
      [["planejado", q.planejado, x0], ["contratado", q.contratado, x0 + larg + vao]].forEach(function (b) {
        var alt = base - y(b[1]);
        if (alt > 0) { svg.appendChild(s("rect", { x: b[2], y: y(b[1]), width: larg, height: alt, rx: 2, class: "barra-" + b[0] })); }
        svg.appendChild(s("text", { x: b[2] + larg / 2, y: y(b[1]) - 4, class: "gr-valor", "text-anchor": "middle", text: b[1] ? curto(b[1]) : "0" }));
      });
      svg.appendChild(s("text", { x: esq + n * faixa + faixa / 2, y: base + 16, class: "gr-cat", "text-anchor": "middle", text: "até " + rotuloPeriodo(q.trimestre) }));
    });
    svg.appendChild(s("text", { x: esq, y: A - 4, class: "gr-eixo", text: "Valores em reais" }));
    return svg;
  }

  function fatoresDoItem(i, r) {
    var fim = i.situacao === "contratado";
    var leituraFolga = fim ? "Contrato assinado. O prazo deixou de ser um risco."
      : (r.saldoDias < 0
        ? "Faltam " + r.diasNecessarios + " dias de processo e " + (r.diasAtePrazo < 0 ? "a data prevista passou há " + (-r.diasAtePrazo) + " dias." : "só restam " + r.diasAtePrazo + " dias até a data prevista.")
        : "Restam " + r.diasAtePrazo + " dias até a data prevista e o processo ainda pede " + r.diasNecessarios + ". Folga de " + r.folgaDias + " dias.");
    return [
      ["Prazo restante (folga)", leituraFolga + " Data prevista: " + formatarData(r.prazo) + ".", r.fatores.folga, "quanto maior, melhor"],
      ["Fase atual (dependência)", ROTULO_FASE[i.situacao] + ". " + (fim ? "Nada mais depende de outras áreas." : "Ainda faltam etapas que dependem de outras áreas e de fornecedores."), r.fatores.dependencia, "quanto maior, pior"],
      ["Valor (criticidade)", dinheiro(i.valor) + ". Itens de maior valor pesam mais se não forem executados.", r.fatores.criticidade, "quanto maior, pior"],
      ["Histórico", i.historicoNota, r.fatores.historico, "quanto maior, pior"]
    ];
  }

  function telaRisco(aberto) {
    var avaliados = estado.itens.map(function (i) { return { i: i, r: avaliar(i) }; })
      .sort(function (a, b) { return b.r.score - a.r.score; });
    var serie = aderencia(estado.itens);
    var devido = serie.filter(function (q) { return diasEntre(HOJE, CICLO.prazos[q.trimestre - 1]) < 91; });
    var ultimo = devido[devido.length - 1].trimestre;
    var plan = devido.reduce(function (a, q) { return a + q.planejado; }, 0);
    var exec = devido.reduce(function (a, q) { return a + q.contratado; }, 0);
    var conta = { alto: 0, medio: 0, baixo: 0 };
    avaliados.forEach(function (x) { conta[x.r.classe]++; });

    var lista = avaliados.map(function (x) {
      var i = x.i, r = x.r;
      return h("details", { class: "item-risco borda-" + r.classe, id: "risco-" + i.id, open: aberto === i.id },
        h("summary", {},
          h("span", { class: "ir-titulo" }, h("span", { class: "cod", text: i.id }), h("span", { class: "ir-obj", text: i.objeto })),
          h("span", { class: "ir-meta" }, seloFase(i.situacao), selo(r.classe), h("span", { class: "pontos", text: "Pontuação " + String(r.score.toFixed(2)).replace(".", ",") }))),
        h("div", { class: "ir-corpo" },
          tabela("Fatores do risco de " + i.id, ["Fator", "O que o sistema leu", "Nota de 1 a 5"],
            fatoresDoItem(i, r).map(function (f) {
              return h("tr", {}, td("Fator", h("strong", { text: f[0] })), td("Leitura", f[1]),
                td("Nota", [h("span", { class: "nota-n", text: f[2] + " de 5" }), h("span", { class: "fraco", text: " (" + f[3] + ")" })]));
            })),
          h("p", { class: "conta-risco", text: "Cálculo: (" + r.fatores.criticidade + " × " + r.fatores.dependencia + " × " + r.fatores.historico + ") ÷ (" + r.fatores.folga + " × 5) = " + String(r.score.toFixed(2)).replace(".", ",") + ". Alto a partir de 3,00. Médio a partir de 1,50." }),
          h("div", { class: "recomenda" }, h("h3", { text: "Recomendação" }), h("p", { text: r.recomendacao })),
          i.situacao !== "contratado" ? h("button", { type: "button", class: "btn btn-mini", clique: function () { avancarFase(i); location.hash = "#/risco/" + i.id; }, text: "Simular avanço de fase" }) : null));
    });

    return [
      cabecalho("Risco de inexecução", "O sistema explica por que cada item pode não ser contratado no ano e sugere o que fazer. A decisão continua com o gestor."),
      h("section", { class: "bloco painel" },
        h("div", { class: "painel-texto" },
          h("h2", { text: "Aderência: planejado e contratado" }),
          h("p", { text: "Do que estava previsto até " + formatarData(CICLO.prazos[ultimo - 1]) + ", " + Math.round(exec / plan * 100) + "% do valor já tem contrato assinado." }),
          h("div", { class: "kpis kpis-2" },
            kpi("Previsto até agora", dinheiro(plan)),
            kpi("Contratado", dinheiro(exec)),
            kpi("Em atraso", dinheiro(plan - exec), "", plan - exec > 0 ? "perigo" : "")),
          h("ul", { class: "legenda", "aria-label": "Legenda do gráfico" },
            h("li", {}, h("span", { class: "amostra amostra-planejado" }), "Planejado"),
            h("li", {}, h("span", { class: "amostra amostra-contratado" }), "Contratado"))),
        h("figure", { class: "painel-fig" }, grafico(serie),
          h("details", { class: "dados-graf" }, h("summary", { text: "Ver os números em tabela" }),
            tabela("Planejado e contratado por período", ["Período", "Planejado", "Contratado"], serie.map(function (q) {
              return h("tr", {}, td("Período", "até " + formatarData(CICLO.prazos[q.trimestre - 1])), td("Planejado", dinheiro(q.planejado), "num"), td("Contratado", dinheiro(q.contratado), "num"));
            }))))),
      h("section", { class: "bloco" },
        h("h2", { text: "Itens por risco" }),
        h("p", { class: "resumo-risco" }, selo("alto"), " " + conta.alto + " itens  ", selo("medio"), " " + conta.medio + " itens  ", selo("baixo"), " " + conta.baixo + " itens"),
        h("p", { class: "nota", text: "Abra um item para ver os quatro fatores, a conta e a recomendação." }),
        lista)
    ];
  }

  /* ----- Tela 3: alertas e calendário ----- */
  function telaAlertas() {
    var pend = estado.itens.filter(function (i) { return i.situacao !== "contratado"; }).map(function (i) {
      var r = avaliar(i);
      var limite = dataLimiteFase(i, r.prazo);
      var dias = diasEntre(HOJE, limite);
      return { i: i, r: r, limite: limite, dias: dias, sit: situacaoDoAlerta(dias) };
    }).sort(function (a, b) { return paraData(a.limite) - paraData(b.limite); });
    var ROT = { vencido: "Data vencida", proximo: "Vence em até 30 dias", no_prazo: "No prazo" };
    var n = { vencido: 0, proximo: 0, no_prazo: 0 };
    pend.forEach(function (p) { n[p.sit]++; });

    function acao(p) { return p.i.situacao === "nao_iniciado" ? "Iniciar a fase interna (ETP)" : "Concluir a fase de " + ROTULO_FASE[p.i.situacao]; }
    function quando(p) {
      if (p.dias < 0) { return "Venceu há " + (-p.dias) + " dias"; }
      if (p.dias === 0) { return "Vence hoje"; }
      return "Faltam " + p.dias + " dias";
    }

    var grupos = {};
    pend.forEach(function (p) { var k = p.limite.slice(0, 7); (grupos[k] = grupos[k] || []).push(p); });

    var urgentes = pend.filter(function (p) { return p.sit !== "no_prazo"; });

    return [
      cabecalho("Alertas e calendário", "A data limite de cada item é calculada de trás para frente: data prevista menos o tempo das fases que ainda faltam."),
      h("section", { class: "kpis", "aria-label": "Resumo dos alertas" },
        kpi("Datas vencidas", String(n.vencido), "Precisam de decisão agora", n.vencido ? "perigo" : ""),
        kpi("Vencem em até 30 dias", String(n.proximo), "", n.proximo ? "alerta" : ""),
        kpi("No prazo", String(n.no_prazo)),
        kpi("Fim do ciclo do plano", formatarData(CICLO.fim), "Faltam " + diasEntre(HOJE, CICLO.fim) + " dias")),
      h("section", { class: "bloco" },
        h("h2", { text: "Alertas abertos" }),
        urgentes.length ? h("ul", { class: "alertas" }, urgentes.map(function (p) {
          return h("li", { class: "alerta alerta-" + p.sit },
            h("p", { class: "al-topo" }, h("span", { class: "chip chip-" + p.sit, text: ROT[p.sit] }), h("span", { class: "cod", text: p.i.id }), h("span", { class: "fraco", text: p.i.secretaria })),
            h("p", { class: "al-titulo" }, h("a", { href: "#/risco/" + p.i.id, text: p.i.objeto })),
            h("p", { class: "al-texto", text: acao(p) + " até " + formatarData(p.limite) + ". " + quando(p) + "." + (p.r.estouraExercicio ? " Sem ação, a contratação não cabe mais neste ciclo." : "") }));
        })) : h("p", { class: "vazio", text: "Nenhum alerta aberto. Todas as datas limite estão a mais de 30 dias." })),
      h("section", { class: "bloco" },
        h("h2", { text: "Calendário de datas limite" }),
        Object.keys(grupos).sort().map(function (k) {
          var p = k.split("-");
          return h("div", { class: "mes" },
            h("h3", { text: MESES[Number(p[1]) - 1] + " de " + p[0] }),
            h("ul", { class: "mes-lista" }, grupos[k].map(function (x) {
              return h("li", { class: "dia dia-" + x.sit },
                h("span", { class: "dia-n", text: x.limite.slice(8) }),
                h("span", { class: "dia-txt" }, h("strong", { text: x.i.id + " · " + acao(x) }), h("span", { text: x.i.objeto + " (" + x.i.secretaria + ")" })),
                h("span", { class: "chip chip-" + x.sit, text: ROT[x.sit] }));
            })));
        }),
        h("p", { class: "nota", text: "Tempos usados na simulação: ETP 30 dias, TR 20 dias, licitação 60 dias, contratação 15 dias. No produto, cada órgão ajusta esses prazos." }))
    ];
  }

  /* ----- Tela 4: convênios e captação ----- */
  function novaProposta(edital) {
    estado.proposta = {
      edital: edital, revisado: false, protocolo: null,
      etapas: D.etapasModelo.map(function (e) { return { nome: e.nome, meses: e.meses, valor: Math.round(edital.valor * e.percentual / 100), pronta: false }; })
    };
    registrar(USUARIO, "Criou a proposta", edital.id, "", "Rascunho");
    avisar("Proposta em rascunho para " + edital.programa + ".");
    desenhar(false);
    var alvo = document.getElementById("proposta");
    if (alvo) { alvo.scrollIntoView(); alvo.querySelector("h2").focus(); }
  }

  function blocoProposta() {
    var p = estado.proposta;
    if (!p) { return h("section", { class: "bloco", id: "proposta" }, h("h2", { text: "Proposta", tabindex: "-1" }), h("p", { class: "vazio", text: "Escolha um edital acima e clique em Montar proposta. O plano de trabalho já vem em etapas." })); }
    var e = p.edital;
    var contra = Math.round(e.valor * e.contrapartida / 100);
    var prontas = p.etapas.filter(function (x) { return x.pronta; }).length;
    var todas = prontas === p.etapas.length;
    var feito = Boolean(p.protocolo);
    var mes = 0;

    var linhas = p.etapas.map(function (et, n) {
      var ini = mes + 1; mes += et.meses;
      var id = "et-" + n;
      return h("tr", {},
        td("Etapa", h("strong", { text: (n + 1) + ". " + et.nome })),
        td("Período", "Mês " + ini + " ao mês " + mes),
        td("Valor", dinheiro(et.valor), "num"),
        td("Conferida", h("label", { class: "marca-linha", for: id },
          h("input", { type: "checkbox", id: id, checked: et.pronta, disabled: feito, muda: function (ev) {
            et.pronta = ev.target.checked;
            registrar(USUARIO, et.pronta ? "Conferiu a etapa" : "Desmarcou a etapa", e.id + " etapa " + (n + 1), et.pronta ? "pendente" : "conferida", et.pronta ? "conferida" : "pendente");
            if (!et.pronta) { p.revisado = false; }
            desenhar(false); document.getElementById(id).focus();
          } }), h("span", { text: "Conferida" }))));
    });

    return h("section", { class: "bloco", id: "proposta" },
      h("h2", { text: "Proposta: " + e.programa, tabindex: "-1" }),
      h("p", { class: "sub", text: e.ministerio + " · " + e.objeto + " · " + (feito ? "Protocolada (simulação)" : "Rascunho") }),
      h("div", { class: "kpis kpis-2" },
        kpi("Repasse solicitado", dinheiro(e.valor)),
        kpi("Contrapartida (" + e.contrapartida + "%)", dinheiro(contra)),
        kpi("Duração", mesesTotal(p) + " meses", prontas + " de " + p.etapas.length + " etapas conferidas")),
      h("h3", { text: "Plano de trabalho" }),
      tabela("Etapas do plano de trabalho", ["Etapa", "Período", "Valor", "Conferida"], linhas),
      h("div", { class: "revisao" + (feito ? " revisao-ok" : "") },
        h("h3", { text: "Revisão humana obrigatória" }),
        h("p", { text: "O sistema monta o rascunho. Quem protocola é uma pessoa responsável, depois de conferir cada etapa." }),
        feito ? h("p", { class: "ok", role: "status", text: "Protocolo simulado " + p.protocolo + " registrado na trilha de auditoria. Nada foi enviado a nenhum órgão." })
          : [
            h("label", { class: "marca-linha", for: "rev" },
              h("input", { type: "checkbox", id: "rev", checked: p.revisado, disabled: !todas, "aria-describedby": "rev-ajuda", muda: function (ev) {
                p.revisado = ev.target.checked;
                registrar(USUARIO, p.revisado ? "Declarou a revisão humana" : "Retirou a declaração de revisão", e.id, p.revisado ? "não revisada" : "revisada", p.revisado ? "revisada" : "não revisada");
                desenhar(false); document.getElementById("rev").focus();
              } }),
              h("span", { text: "Li e revisei o plano de trabalho, os valores e os prazos. Assumo a responsabilidade pelo envio." })),
            h("p", { class: "nota", id: "rev-ajuda", text: todas ? (p.revisado ? "Revisão declarada. Falta confirmar o protocolo." : "Marque a declaração para liberar o protocolo.") : "Confira as " + p.etapas.length + " etapas para liberar a declaração de revisão." }),
            h("button", { type: "button", class: "btn", id: "btn-protocolar", disabled: !(todas && p.revisado), clique: abrirDialogo, text: "Protocolar proposta" })
          ]));
  }
  function mesesTotal(p) { return p.etapas.reduce(function (a, x) { return a + x.meses; }, 0); }

  function abrirDialogo() {
    var p = estado.proposta;
    if (!p || !p.revisado || p.protocolo) { return; }
    document.getElementById("dlg-texto").textContent = "Você vai protocolar a proposta de " + dinheiro(p.edital.valor) + " no " + p.edital.programa + ". Depois disso ela não pode ser alterada. Nesta demonstração nada é enviado.";
    document.getElementById("dlg").showModal();
  }
  function confirmarProtocolo() {
    var p = estado.proposta;
    document.getElementById("dlg").close();
    if (!p || !p.revisado || p.protocolo || p.etapas.some(function (x) { return !x.pronta; })) { return; }
    estado.protocolos++;
    p.protocolo = "DEMO-" + ANO + "-" + ("000" + estado.protocolos).slice(-4);
    registrar(USUARIO, "Protocolou a proposta (após revisão humana)", p.edital.id, "Rascunho", "Protocolada " + p.protocolo);
    avisar("Proposta protocolada na simulação. Número " + p.protocolo + ".");
    desenhar(false);
    var alvo = document.querySelector("#proposta h2");
    if (alvo) { alvo.focus(); }
  }

  function telaConvenios() {
    var cartoes = D.editais.slice().sort(function (a, b) { return paraData(a.prazo) - paraData(b.prazo); }).map(function (e) {
      var dias = diasEntre(HOJE, e.prazo);
      var tom = dias <= 15 ? "vencido" : (dias <= 45 ? "proximo" : "no_prazo");
      var atual = estado.proposta && estado.proposta.edital.id === e.id;
      return h("li", { class: "edital" },
        h("p", { class: "ed-min", text: e.ministerio }),
        h("h3", { text: e.programa }),
        h("p", { class: "ed-obj", text: e.objeto }),
        h("dl", { class: "ed-dados" },
          h("div", {}, h("dt", { text: "Valor por proposta" }), h("dd", { text: "até " + dinheiro(e.valor) })),
          h("div", {}, h("dt", { text: "Prazo" }), h("dd", {}, formatarData(e.prazo) + " ", h("span", { class: "chip chip-" + tom, text: dias + " dias" }))),
          h("div", {}, h("dt", { text: "Contrapartida" }), h("dd", { text: e.contrapartida + "%" }))),
        atual ? h("p", { class: "ok", text: estado.proposta.protocolo ? "Proposta protocolada (simulação)" : "Proposta em rascunho abaixo" })
          : h("button", { type: "button", class: "btn btn-sec", "aria-label": "Montar proposta para " + e.programa, clique: function () { novaProposta(e); }, text: "Montar proposta" }));
    });
    return [
      cabecalho("Convênios e captação", "Radar de oportunidades de repasse e montagem da proposta com plano de trabalho. Todos os editais desta tela são inventados."),
      h("section", { class: "bloco" }, h("h2", { text: "Radar de editais" }), h("ul", { class: "editais" }, cartoes)),
      blocoProposta()
    ];
  }

  /* ----- Tela 5: auditoria ----- */
  function telaAuditoria(verificado) {
    var linhas = estado.eventos.slice().reverse().map(function (ev) {
      return h("tr", {},
        td("Nº", String(ev.seq), "num"),
        td("Data (UTC)", ev.dataUTC),
        td("Autor", ev.autor),
        td("Ação", [h("strong", { text: ev.acao }), h("span", { class: "fraco", text: " · " + ev.entidade })]),
        td("Antes e depois", (ev.anterior || "vazio") + " → " + ev.novo),
        td("Resumo", h("code", { text: ev.hash })));
    });
    return [
      cabecalho("Trilha de auditoria", "Cada mudança vira um registro novo, com autor, data e valor anterior. Não existe botão de editar nem de apagar."),
      h("section", { class: "bloco" },
        h("div", { class: "filtros" },
          h("p", { class: "conta", text: estado.eventos.length + " registros, do mais novo ao mais antigo" }),
          h("button", { type: "button", class: "btn btn-sec", id: "btn-verificar", clique: function () { desenhar(false, true); document.getElementById("btn-verificar").focus(); }, text: "Verificar encadeamento" })),
        verificado ? h("p", { class: cadeiaIntegra(estado.eventos) ? "ok" : "erro", role: "status", text: cadeiaIntegra(estado.eventos) ? "Encadeamento íntegro: os " + estado.eventos.length + " registros conferem com o resumo do registro anterior." : "Encadeamento quebrado: algum registro foi alterado." }) : null,
        tabela("Registros da trilha de auditoria", ["Nº", "Data (UTC)", "Autor", "Ação", "Antes e depois", "Resumo"], linhas),
        h("p", { class: "nota", text: "Cada registro guarda um resumo calculado com o registro anterior. Nesta demonstração o resumo é ilustrativo e os registros somem ao recarregar a página. As ações que você fizer nas outras telas aparecem aqui." })),
      h("section", { class: "bloco revisao" },
        h("h2", { text: "Revisão humana obrigatória" }),
        h("p", { text: "Atos de alto impacto, como protocolar uma proposta, só acontecem depois que uma pessoa declara a revisão e confirma. O sistema registra quem fez, quando e o que mudou." }),
        h("p", {}, h("a", { href: "#/convenios", text: "Testar o protocolo na tela Convênios" })))
    ];
  }

  /* ----- Roteador ----- */
  var TELAS = { pca: ["PCA", telaPCA], risco: ["Risco", telaRisco], alertas: ["Alertas", telaAlertas], convenios: ["Convênios", telaConvenios], auditoria: ["Auditoria", telaAuditoria] };

  function rotaAtual() {
    var p = location.hash.replace(/^#\/?/, "").split("/");
    return { nome: TELAS[p[0]] ? p[0] : "pca", arg: p[1] || "" };
  }

  function desenhar(focar, extra) {
    var rota = rotaAtual();
    var alvo = document.getElementById("conteudo");
    var tela = TELAS[rota.nome];
    var nos = rota.nome === "risco" ? telaRisco(rota.arg) : (rota.nome === "auditoria" ? telaAuditoria(Boolean(extra)) : tela[1]());
    alvo.textContent = "";
    juntar(alvo, nos);
    document.title = tela[0] + " · ContrataGov · Demonstração";
    Array.prototype.forEach.call(document.querySelectorAll(".abas a"), function (a) {
      if (a.getAttribute("data-rota") === rota.nome) { a.setAttribute("aria-current", "page"); } else { a.removeAttribute("aria-current"); }
    });
    if (focar) {
      var item = rota.nome === "risco" && rota.arg ? document.getElementById("risco-" + rota.arg) : null;
      if (item) { item.scrollIntoView(); item.querySelector("summary").focus(); }
      else { window.scrollTo(0, 0); alvo.querySelector("h1").focus(); }
    }
  }

  document.getElementById("ref-data").textContent = formatarData(HOJE);
  document.getElementById("dlg-cancelar").addEventListener("click", function () { document.getElementById("dlg").close(); });
  document.getElementById("dlg-confirmar").addEventListener("click", confirmarProtocolo);
  window.addEventListener("hashchange", function () { desenhar(true); });
  desenhar(false);
  if (rotaAtual().arg) { desenhar(true); }
})(typeof window !== "undefined" ? window : this);
