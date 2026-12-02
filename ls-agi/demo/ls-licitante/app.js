/* LS Licitante: demonstração estática. Sem rede, sem dependências. */
(function () {
  "use strict";
  var D = window.LS_DADOS;
  var DIA = 86400000;
  var ETAPAS = [["descoberta", "Descoberta"], ["analise", "Em análise"], ["proposta", "Proposta enviada"], ["resultado", "Resultado"]];
  var CH = { perfil: "lsl-demo-perfil", funil: "lsl-demo-funil", docs: "lsl-demo-docs" };

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function h(tag, attrs) {
    var el = document.createElement(tag), i, k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "class") el.className = attrs[k];
      else if (k === "text") el.textContent = attrs[k];
      else if (k === "on") for (i in attrs.on) el.addEventListener(i, attrs.on[i]);
      else el.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function limpar(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function ler(chave, padrao) {
    try { var v = window.localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { window.localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* demo segue sem persistir */ }
  }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(); }
  var fmtMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  var fmtData = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  var fmtDataLonga = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  var fmtCurta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  function valorCurto(v) {
    if (v >= 1e6) return "R$ " + (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi";
    if (v >= 1e3) return "R$ " + Math.round(v / 1e3).toLocaleString("pt-BR") + " mil";
    return fmtMoeda.format(v);
  }

  /* ---------- datas relativas a hoje ---------- */
  var agora = new Date();
  var hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  function maisDias(n) { return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n); }
  function diasAte(data) {
    var d = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    return Math.round((d - hoje) / DIA);
  }
  function porte(valor) { return valor > 2000000 ? "grande" : valor > 200000 ? "medio" : "pequeno"; }
  var NOME_PORTE = { pequeno: "Pequeno porte", medio: "Médio porte", grande: "Grande porte" };

  var LICS = D.licitacoes.map(function (l) {
    var enc = maisDias(l.dias);
    // Prazo que cairia no fim de semana passa para a segunda-feira seguinte.
    if (enc.getDay() === 6) enc = maisDias(l.dias + 2); else if (enc.getDay() === 0) enc = maisDias(l.dias + 1);
    return Object.assign({}, l, {
      encerra: enc, faltam: diasAte(enc), publicada: maisDias(-l.publicadoHa),
      porte: porte(l.valor), edital: l.mod + " nº " + l.numero + "/" + enc.getFullYear(),
      texto: norm(l.objeto + " " + l.orgao + " " + l.municipio), objetoNorm: norm(l.objeto)
    });
  });
  var POR_ID = {};
  LICS.forEach(function (l) { POR_ID[l.id] = l; });

  function classePrazo(n) { return n >= 10 ? "ok" : n >= 8 ? "atencao" : "curto"; }
  function textoPrazo(n) { return n <= 0 ? "encerra hoje" : n === 1 ? "falta 1 dia" : "faltam " + n + " dias"; }

  /* ---------- estado ---------- */
  var perfil = Object.assign(copia(D.perfilPadrao), ler(CH.perfil, {}));
  if (!Array.isArray(perfil.ufs)) perfil.ufs = D.perfilPadrao.ufs.slice();
  var funil = ler(CH.funil, null);
  if (!funil || typeof funil !== "object") funil = copia(D.funilInicial);
  Object.keys(funil).forEach(function (id) { if (!POR_ID[id]) delete funil[id]; });
  var docs = ler(CH.docs, {});
  var filtro = { busca: "", prazo: 8, uf: "", mod: "", valor: "", porte: "", ordem: "nota" };

  /* ---------- busca com exclusão ---------- */
  function lerTermos(q) {
    var termos = [], excluidos = [], m, re = /(-?)"([^"]+)"|(-?)(\S+)/g;
    while ((m = re.exec(q))) {
      var neg = (m[1] || m[3]) === "-", t = norm(m[2] || m[4] || "").replace(/^-+/, "");
      if (t) (neg ? excluidos : termos).push(t);
    }
    return { termos: termos, excluidos: excluidos };
  }
  /* Cada termo guarda a forma normalizada (n) para casar e a original (o) para exibir. */
  function listaTermos(s) {
    return String(s || "").split(/[,;\n]/).map(function (t) { return { n: norm(t), o: t.replace(/\s+/g, " ").trim() }; })
      .filter(function (t) { return t.n; });
  }
  function rotulo(t) { return t.o; }

  /* ---------- nota de aderência (mesma regra do núcleo aberto) ---------- */
  function aderencia(l) {
    var termos = listaTermos(perfil.termos), excl = listaTermos(perfil.excluir);
    if (!termos.length) return null;
    var exCas = excl.filter(function (t) { return l.objetoNorm.indexOf(t.n) >= 0; });
    if (exCas.length) return { nota: 0, faixa: "baixa", motivos: ["contém termo que você exclui: " + exCas.map(rotulo).join(", ")] };
    var cas = termos.filter(function (t) { return l.objetoNorm.indexOf(t.n) >= 0; });
    var ufOk = perfil.ufs.length ? perfil.ufs.indexOf(l.uf) >= 0 : null;
    var pontos = 0, motivos = [];
    if (cas.length) {
      pontos += Math.min(80, 50 + 15 * (cas.length - 1));
      motivos.push("combina: " + cas.map(function (t) { return "“" + t.o + "”"; }).join(", "));
    } else motivos.push("nenhuma palavra-chave do ramo no objeto");
    if (ufOk !== false) { pontos += 10; if (ufOk) motivos.push("UF atendida: " + l.uf); }
    else motivos.push("fora das UFs de atuação: " + l.uf);
    pontos += 10;
    var nota = cas.length ? Math.min(100, pontos) : Math.min(20, pontos);
    return { nota: nota, faixa: nota >= 70 ? "alta" : nota >= 40 ? "media" : "baixa", motivos: motivos };
  }
  var NOME_FAIXA = { alta: "Alta", media: "Média", baixa: "Baixa" };

  /* ---------- filtro do radar ---------- */
  function passaPrazo(l) { return l.faltam >= filtro.prazo; }
  function passaOutros(l) {
    var q = lerTermos(filtro.busca), i;
    for (i = 0; i < q.termos.length; i++) if (l.texto.indexOf(q.termos[i]) < 0) return false;
    for (i = 0; i < q.excluidos.length; i++) if (l.texto.indexOf(q.excluidos[i]) >= 0) return false;
    if (filtro.uf && l.uf !== filtro.uf) return false;
    if (filtro.mod && l.mod !== filtro.mod) return false;
    if (filtro.porte && l.porte !== filtro.porte) return false;
    if (filtro.valor) {
      var p = filtro.valor.split("-"), min = Number(p[0]) || 0, max = p[1] ? Number(p[1]) : Infinity;
      if (l.valor < min || l.valor > max) return false;
    }
    return true;
  }
  function notaDe(l) { var a = aderencia(l); return a ? a.nota : -1; }
  function ordenar(a, b) {
    if (filtro.ordem === "prazo") return a.faltam - b.faltam || notaDe(b) - notaDe(a);
    if (filtro.ordem === "valor") return b.valor - a.valor;
    return notaDe(b) - notaDe(a) || a.faltam - b.faltam;
  }

  /* ---------- peças de interface ---------- */
  function seloPrazo(l, grande) {
    var c = classePrazo(l.faltam);
    return h("div", { class: "prazo prazo-" + c + (grande ? " prazo-g" : ""), "data-dias": String(l.faltam) },
      h("span", { class: "prazo-n", "aria-hidden": "true", text: String(Math.max(l.faltam, 0)) }),
      h("span", { class: "prazo-t", text: textoPrazo(l.faltam) }));
  }
  function seloNota(a) {
    if (!a) return h("span", { class: "nota nota-nula", text: "Sem perfil" });
    return h("span", { class: "nota nota-" + a.faixa, title: "Nota de aderência ao perfil" },
      h("strong", { text: String(a.nota) }), h("span", { text: "aderência " + NOME_FAIXA[a.faixa].toLowerCase() }));
  }
  function botaoFunil(l, aoMudar) {
    var salvo = !!funil[l.id];
    return h("button", {
      type: "button", class: "bt " + (salvo ? "bt-salvo" : "bt-cheio"), "aria-pressed": salvo ? "true" : "false",
      "data-salvar": l.id,
      on: { click: function (ev) {
        ev.stopPropagation();
        if (funil[l.id]) delete funil[l.id]; else funil[l.id] = "descoberta";
        gravar(CH.funil, funil); tudo(); if (aoMudar) aoMudar();
      } }
    }, salvo ? "Salva no funil ✓" : "Salvar no funil");
  }

  function cartao(l) {
    var a = aderencia(l);
    return h("li", { class: "item", "data-id": l.id, "data-dias": String(l.faltam), "data-porte": l.porte },
      seloPrazo(l),
      h("div", { class: "item-meio" },
        h("h2", { class: "item-titulo" },
          h("button", { type: "button", class: "abre", "aria-haspopup": "dialog", on: { click: function () { abrir(l.id); } } }, l.objeto)),
        h("p", { class: "item-meta" }, l.orgao + " · " + l.municipio + "/" + l.uf),
        h("p", { class: "etiquetas" },
          h("span", { class: "etq", text: l.modalidade }),
          h("span", { class: "etq etq-" + l.porte, text: NOME_PORTE[l.porte] }),
          h("span", { class: "etq etq-data", text: "encerra " + fmtData.format(l.encerra) + ", " + l.hora })),
        a ? h("p", { class: "motivos", text: a.motivos.join(" · ") }) : null),
      h("div", { class: "item-lado" },
        h("p", { class: "valor", title: fmtMoeda.format(l.valor), text: valorCurto(l.valor) }),
        seloNota(a),
        botaoFunil(l)));
  }

  function desenharRadar() {
    var comOutros = LICS.filter(passaOutros);
    var visiveis = comOutros.filter(passaPrazo).sort(ordenar);
    var ocultas = comOutros.length - visiveis.length;
    var lista = $("lista"); limpar(lista);
    visiveis.forEach(function (l) { lista.appendChild(cartao(l)); });
    $("vazio").hidden = visiveis.length > 0;
    var r = $("resumo"); limpar(r);
    r.appendChild(h("strong", { id: "n-visiveis", text: String(visiveis.length) }));
    r.appendChild(document.createTextNode(" de " + LICS.length + " licitações"));
    if (filtro.prazo > 0) {
      r.appendChild(document.createTextNode(" · todas com " + filtro.prazo + " dias ou mais de prazo"));
      if (ocultas > 0) {
        r.appendChild(document.createTextNode(" · "));
        r.appendChild(h("button", { type: "button", class: "elo", on: { click: function () { definirPrazo(0); } } },
          ocultas + (ocultas === 1 ? " oculta por encerrar" : " ocultas por encerrarem") + " antes disso"));
      }
    } else r.appendChild(document.createTextNode(" · sem prazo mínimo, incluindo as que encerram em poucos dias"));
    var ativos = ["uf", "mod", "valor", "porte"].filter(function (k) { return filtro[k]; }).length;
    $("conta-filtros").hidden = !ativos; $("conta-filtros").textContent = String(ativos);
  }
  function definirPrazo(n) {
    filtro.prazo = n;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="prazo"]'), function (i) { i.checked = Number(i.value) === n; });
    tudo();
  }

  /* ---------- detalhe ---------- */
  var aberto = null;
  function abrir(id) {
    aberto = id; desenharDetalhe();
    var dlg = $("detalhe");
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    dlg.scrollTop = 0;
  }
  function desenharDetalhe() {
    var l = POR_ID[aberto]; if (!l) return;
    var a = aderencia(l), corpo = $("d-corpo"); limpar(corpo);
    $("d-rotulo").textContent = l.edital + " · " + l.modalidade;
    var marcados = docs[l.id] || [];
    var grupos = {}, ordem = [];
    D.checklist.forEach(function (c, i) {
      if (!grupos[c[0]]) { grupos[c[0]] = []; ordem.push(c[0]); }
      grupos[c[0]].push([i, c[1]]);
    });
    var progresso = h("span", { class: "progresso" });
    function atualizaProg() { progresso.textContent = (docs[l.id] || []).length + " de " + D.checklist.length + " prontos"; }
    atualizaProg();
    var lista = h("div", { class: "docs" });
    ordem.forEach(function (g) {
      var ul = h("ul", null);
      grupos[g].forEach(function (it) {
        var cb = h("input", { type: "checkbox", checked: marcados.indexOf(it[0]) >= 0, on: { change: function () {
          var arr = docs[l.id] || [], p = arr.indexOf(it[0]);
          if (cb.checked && p < 0) arr.push(it[0]); if (!cb.checked && p >= 0) arr.splice(p, 1);
          docs[l.id] = arr; gravar(CH.docs, docs); atualizaProg();
        } } });
        ul.appendChild(h("li", null, h("label", null, cb, h("span", { text: it[1] }))));
      });
      lista.appendChild(h("h4", { text: g })); lista.appendChild(ul);
    });
    var etapa = funil[l.id];
    corpo.appendChild(h("h2", { id: "d-titulo", text: l.objeto }));
    corpo.appendChild(h("p", { class: "item-meta", text: l.orgao + " · " + l.municipio + "/" + l.uf }));
    corpo.appendChild(h("div", { class: "d-destaque" }, seloPrazo(l, true),
      h("div", null,
        h("p", { class: "valor", text: fmtMoeda.format(l.valor) }),
        h("p", { class: "dica", text: "Valor estimado · " + NOME_PORTE[l.porte].toLowerCase() }))));
    corpo.appendChild(h("div", { class: "d-acoes" }, botaoFunil(l, desenharDetalhe),
      etapa ? h("span", { class: "dica", text: "Etapa atual: " + nomeEtapa(etapa) }) : null));
    corpo.appendChild(h("h3", { text: "Prazos" }));
    corpo.appendChild(h("dl", { class: "prazos" },
      h("dt", { text: "Publicação no PNCP" }), h("dd", { text: fmtDataLonga.format(l.publicada) }),
      h("dt", { text: "Pedidos de esclarecimento e impugnação" }),
      h("dd", { text: l.faltam >= 3 ? "até " + fmtDataLonga.format(maisDias(l.faltam - 3)) : "prazo encerrado" }),
      h("dt", { text: "Encerramento das propostas" }), h("dd", null, h("strong", { text: fmtDataLonga.format(l.encerra) + ", " + l.hora })),
      h("dt", { text: "Abertura da sessão" }), h("dd", { text: fmtDataLonga.format(l.encerra) + ", logo após o encerramento" })));
    corpo.appendChild(h("h3", { text: "Aderência ao seu perfil" }));
    corpo.appendChild(h("div", { class: "d-nota" }, seloNota(a),
      a ? h("ul", { class: "motivos-l" }, a.motivos.map ? fragmento(a.motivos) : null) : h("p", { class: "dica", text: "Cadastre palavras-chave na aba Perfil." })));
    corpo.appendChild(h("h3", null, "Documentos de habilitação típicos ", progresso));
    corpo.appendChild(h("p", { class: "dica", text: "Lista de referência. O edital de cada órgão define a exigência final." }));
    corpo.appendChild(lista);
  }
  function fragmento(itens) {
    var f = document.createDocumentFragment();
    itens.forEach(function (t) { f.appendChild(h("li", { text: t })); });
    return f;
  }
  function nomeEtapa(k) { for (var i = 0; i < ETAPAS.length; i++) if (ETAPAS[i][0] === k) return ETAPAS[i][1]; return k; }

  /* ---------- funil ---------- */
  function desenharFunil() {
    var raiz = $("funil"); limpar(raiz);
    $("conta-funil").textContent = String(Object.keys(funil).length);
    ETAPAS.forEach(function (et, idx) {
      var itens = Object.keys(funil).filter(function (id) { return funil[id] === et[0]; })
        .map(function (id) { return POR_ID[id]; }).sort(function (a, b) { return a.faltam - b.faltam; });
      var total = itens.reduce(function (s, l) { return s + l.valor; }, 0);
      var col = h("section", { class: "coluna", "data-etapa": et[0], "aria-label": et[1] },
        h("header", null, h("h2", { text: et[1] }), h("span", { class: "conta", text: String(itens.length) })),
        h("p", { class: "dica", text: itens.length ? valorCurto(total) + " em valor estimado" : "Nada aqui ainda" }));
      itens.forEach(function (l) {
        function mover(d) { return function () {
          funil[l.id] = ETAPAS[idx + d][0]; gravar(CH.funil, funil); tudo();
          var b = document.querySelector('.coluna [data-id="' + l.id + '"] .abre'); if (b) b.focus();
        }; }
        col.appendChild(h("article", { class: "ficha", "data-id": l.id },
          h("h3", null, h("button", { type: "button", class: "abre", "aria-haspopup": "dialog", on: { click: function () { abrir(l.id); } } }, l.objeto)),
          h("p", { class: "item-meta", text: l.municipio + "/" + l.uf + " · " + valorCurto(l.valor) }),
          h("p", { class: "etq prazo-etq prazo-" + classePrazo(l.faltam), text: textoPrazo(l.faltam) }),
          h("div", { class: "ficha-acoes" },
            idx > 0 ? h("button", { type: "button", class: "bt bt-mini", "aria-label": "Voltar para " + ETAPAS[idx - 1][1], on: { click: mover(-1) } }, "← Voltar") : null,
            idx < ETAPAS.length - 1 ? h("button", { type: "button", class: "bt bt-mini bt-cheio", "aria-label": "Avançar para " + ETAPAS[idx + 1][1], on: { click: mover(1) } }, "Avançar →") : null,
            h("button", { type: "button", class: "bt bt-mini bt-remover", "aria-label": "Remover do funil", on: { click: function () {
              delete funil[l.id]; gravar(CH.funil, funil); tudo();
            } } }, "Remover"))));
      });
      raiz.appendChild(col);
    });
  }

  /* ---------- calendário por semana ---------- */
  function segunda(d) { var s = new Date(d.getFullYear(), d.getMonth(), d.getDate()); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s; }
  function desenharCalendario() {
    var raiz = $("calendario"); limpar(raiz);
    var soSalvas = $("cal-salvas").checked;
    var itens = LICS.filter(function (l) { return passaPrazo(l) && (!soSalvas || funil[l.id]); })
      .sort(function (a, b) { return a.encerra - b.encerra || a.hora.localeCompare(b.hora); });
    if (!itens.length) {
      raiz.appendChild(h("div", { class: "vazio" }, h("p", null, h("strong", { text: "Nenhum prazo para mostrar." })),
        h("p", { text: soSalvas ? "Salve licitações no funil pelo radar." : "Diminua o prazo mínimo no radar." })));
      return;
    }
    var estaSemana = segunda(hoje).getTime(), grupos = [], atual = null;
    itens.forEach(function (l) {
      var s = segunda(l.encerra);
      if (!atual || atual.ini.getTime() !== s.getTime()) { atual = { ini: s, itens: [] }; grupos.push(atual); }
      atual.itens.push(l);
    });
    grupos.forEach(function (g) {
      var fim = new Date(g.ini.getFullYear(), g.ini.getMonth(), g.ini.getDate() + 6);
      var n = Math.round((g.ini.getTime() - estaSemana) / (7 * DIA));
      var apelido = n === 0 ? "Esta semana" : n === 1 ? "Próxima semana" : "Em " + n + " semanas";
      var ul = h("ul", { class: "semana-lista" });
      g.itens.forEach(function (l) {
        ul.appendChild(h("li", { "data-dias": String(l.faltam) },
          h("span", { class: "cal-dia" }, fmtData.format(l.encerra).replace(".", ""), h("small", { text: l.hora })),
          h("span", { class: "cal-meio" },
            h("button", { type: "button", class: "abre", "aria-haspopup": "dialog", on: { click: function () { abrir(l.id); } } }, l.objeto),
            h("small", { text: l.orgao + " · " + l.uf + (funil[l.id] ? " · no funil: " + nomeEtapa(funil[l.id]) : "") })),
          h("span", { class: "etq prazo-etq prazo-" + classePrazo(l.faltam), text: textoPrazo(l.faltam) })));
      });
      raiz.appendChild(h("section", { class: "semana" },
        h("h2", null, apelido, h("small", { text: fmtCurta.format(g.ini) + " a " + fmtCurta.format(fim) + " · " + g.itens.length + (g.itens.length === 1 ? " prazo" : " prazos") })),
        ul));
    });
  }

  /* ---------- perfil ---------- */
  function montarPerfil() {
    $("p-nome").value = perfil.nome; $("p-termos").value = perfil.termos; $("p-excluir").value = perfil.excluir;
    $("p-cnpj").textContent = D.perfilPadrao.cnpj;
    var caixa = $("p-ufs"); limpar(caixa);
    D.ufs.forEach(function (uf) {
      var cb = h("input", { type: "checkbox", value: uf, checked: perfil.ufs.indexOf(uf) >= 0, on: { change: function () {
        perfil.ufs = Array.prototype.filter.call(caixa.querySelectorAll("input"), function (i) { return i.checked; }).map(function (i) { return i.value; });
        salvarPerfil();
      } } });
      caixa.appendChild(h("label", null, cb, h("span", { text: uf })));
    });
  }
  function salvarPerfil() { gravar(CH.perfil, perfil); tudo(); }
  function desenharPrevia() {
    var n = { alta: 0, media: 0, baixa: 0 }, tem = false;
    LICS.forEach(function (l) { var a = aderencia(l); if (a) { tem = true; n[a.faixa]++; } });
    $("p-previa").textContent = tem
      ? "Com este perfil, das " + LICS.length + " licitações da demo: " + n.alta + " com aderência alta, " + n.media + " média e " + n.baixa + " baixa."
      : "Informe ao menos uma palavra-chave para o radar calcular a nota.";
  }

  /* ---------- abas ---------- */
  var ABAS = ["radar", "funil", "calendario", "perfil"];
  function aba() {
    var a = (location.hash || "#radar").slice(1); if (ABAS.indexOf(a) < 0) a = "radar";
    ABAS.forEach(function (k) { $("tela-" + k).hidden = k !== a; });
    Array.prototype.forEach.call(document.querySelectorAll(".abas a"), function (el) {
      if (el.getAttribute("data-aba") === a) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  function tudo() { desenharRadar(); desenharFunil(); desenharCalendario(); desenharPrevia(); }

  /* ---------- ligações ---------- */
  function opcoes(sel, pares) { pares.forEach(function (p) { sel.appendChild(h("option", { value: p[0], text: p[1] })); }); }
  var ufsPresentes = {}; LICS.forEach(function (l) { ufsPresentes[l.uf] = 1; });
  opcoes($("f-uf"), Object.keys(ufsPresentes).sort().map(function (u) { return [u, u]; }));
  opcoes($("f-mod"), Object.keys(D.modalidades).map(function (k) { return [k, D.modalidades[k]]; }));

  $("f-busca").addEventListener("input", function (e) { filtro.busca = e.target.value; desenharRadar(); });
  [["f-uf", "uf"], ["f-mod", "mod"], ["f-valor", "valor"], ["f-porte", "porte"], ["f-ordem", "ordem"]].forEach(function (p) {
    $(p[0]).addEventListener("change", function (e) { filtro[p[1]] = e.target.value; desenharRadar(); });
  });
  $("f-prazo").addEventListener("change", function (e) { if (e.target.name === "prazo") definirPrazo(Number(e.target.value)); });
  $("f-limpar").addEventListener("click", function () {
    filtro.busca = filtro.uf = filtro.mod = filtro.valor = filtro.porte = ""; filtro.ordem = "nota";
    ["f-busca", "f-uf", "f-mod", "f-valor", "f-porte"].forEach(function (id) { $(id).value = ""; });
    $("f-ordem").value = "nota"; desenharRadar();
  });
  $("funil-restaurar").addEventListener("click", function () { funil = copia(D.funilInicial); gravar(CH.funil, funil); tudo(); });
  $("cal-salvas").addEventListener("change", desenharCalendario);
  [["p-nome", "nome"], ["p-termos", "termos"], ["p-excluir", "excluir"]].forEach(function (p) {
    $(p[0]).addEventListener("input", function (e) { perfil[p[1]] = e.target.value; salvarPerfil(); });
  });
  $("p-padrao").addEventListener("click", function () { perfil = copia(D.perfilPadrao); montarPerfil(); salvarPerfil(); });
  var dlg = $("detalhe");
  $("d-fechar").addEventListener("click", function () { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg && dlg.close) dlg.close(); });
  window.addEventListener("hashchange", aba);
  if (window.matchMedia("(min-width: 900px)").matches) $("mais-filtros").open = true;

  montarPerfil(); aba(); tudo();
})();
