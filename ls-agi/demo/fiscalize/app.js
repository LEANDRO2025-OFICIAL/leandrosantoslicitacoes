/* Fiscalize demo: tudo roda no navegador. Nada é enviado a servidor algum. */
(function () {
  'use strict';

  var D = window.FiscalizeDados;
  var CHAVE = 'lsagi.demo.fiscalize.v1';
  var LIMITE_ARQUIVO = 25 * 1024 * 1024;
  var E = null;          // estado da demonstração
  var verif = null;      // resultado da última verificação da trilha
  var conferencia = null; // resultado da última conferência de arquivo
  var fila = Promise.resolve();

  var PERMISSOES = {
    lancar: 'fiscal', glosar: 'fiscal', enviar: 'fiscal', anexar: 'fiscal',
    aprovar: 'controlador', designar: 'administrador'
  };
  var SITUACAO = { rascunho: 'Rascunho', submetida: 'Aguardando aprovação', aprovada: 'Aprovada', rejeitada: 'Rejeitada' };
  var TIPOS = {
    'contrato.criado': 'Contrato cadastrado', 'fiscal.designado': 'Fiscal designado',
    'medicao.lancada': 'Medição lançada', 'glosa.aplicada': 'Glosa aplicada',
    'medicao.enviada': 'Medição enviada', 'medicao.aprovada': 'Medição aprovada',
    'medicao.rejeitada': 'Medição rejeitada', 'evidencia.anexada': 'Evidência anexada'
  };

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  function moeda(n) { return fmtMoeda.format(n); }
  function num(n) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }
  function arred(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function data(iso) { return new Date(iso).toLocaleDateString('pt-BR'); }
  function dataHora(iso) {
    return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function competencia(v) {
    var p = String(v).split('-');
    return p.length >= 2 ? p[1] + '/' + p[0] : v;
  }
  function curto(h) { return h ? h.slice(0, 10) + '…' + h.slice(-6) : 'início da cadeia'; }
  function lerNumero(txt) {
    var t = String(txt == null ? '' : txt).trim().replace(/\s/g, '').replace(/^R\$/i, '');
    if (t === '') return 0;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
    return arred(parseFloat(t));
  }
  function diasAte(iso) {
    var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    return Math.round((new Date(iso).getTime() - hoje.getTime()) / 86400000);
  }

  /* ---------- SHA-256 real (Web Crypto) ---------- */
  function hex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s;
  }
  function sha256(bytes) { return window.crypto.subtle.digest('SHA-256', bytes).then(hex); }
  function sha256Texto(t) { return sha256(new TextEncoder().encode(t)); }
  function jsonCanonico(v) {
    function ord(x) {
      if (Array.isArray(x)) return x.map(ord);
      if (x !== null && typeof x === 'object') {
        return Object.keys(x).sort().reduce(function (a, k) { a[k] = ord(x[k]); return a; }, {});
      }
      return x;
    }
    return JSON.stringify(ord(v));
  }
  /* Mesma regra do produto: hash = SHA-256(hash anterior + conteúdo canônico + sequência). */
  function hashEvento(anterior, payload, seq) { return sha256Texto((anterior || '') + payload + String(seq)); }

  /* ---------- domínio ---------- */
  function contrato(id) { return E.contratos.filter(function (c) { return c.id === id; })[0] || null; }
  function medicao(id) { return E.medicoes.filter(function (m) { return m.id === id; })[0] || null; }
  function medicoesDe(cid) { return E.medicoes.filter(function (m) { return m.contratoId === cid; }); }
  function item(c, iid) { return c.itens.filter(function (i) { return i.id === iid; })[0]; }
  function valorContrato(c) { return arred(c.itens.reduce(function (s, i) { return s + i.qtd * i.preco; }, 0)); }
  function medidoItem(cid, iid) {
    return arred(medicoesDe(cid).reduce(function (s, m) {
      return m.situacao === 'rejeitada' ? s : s + (m.itens[iid] || 0);
    }, 0));
  }
  function saldoItem(c, i) { return arred(i.qtd - medidoItem(c.id, i.id)); }
  function bruto(m) {
    var c = contrato(m.contratoId);
    return arred(Object.keys(m.itens).reduce(function (s, iid) { return s + m.itens[iid] * item(c, iid).preco; }, 0));
  }
  function glosa(m) { return arred(m.glosas.reduce(function (s, g) { return s + g.valor; }, 0)); }
  function liquido(m) { return arred(bruto(m) - glosa(m)); }
  function executado(c) {
    return arred(medicoesDe(c.id).reduce(function (s, m) { return m.situacao === 'aprovada' ? s + liquido(m) : s; }, 0));
  }
  function ator() { return D.papeis[E.papel]; }

  function pode(acao, c) {
    var exigido = PERMISSOES[acao];
    if (E.papel !== exigido) {
      return { ok: false, motivo: 'Segregação de funções: esta ação é do papel ' + D.papeis[exigido].rotulo + '. Você está como ' + ator().rotulo + '.' };
    }
    if (c && exigido === 'fiscal' && c.fiscal !== ator().nome) {
      return { ok: false, motivo: 'O fiscal designado deste contrato é ' + c.fiscal + '. Só o fiscal designado lança medição e evidência.' };
    }
    return { ok: true, motivo: '' };
  }
  function exigir(acao, c) {
    var p = pode(acao, c);
    if (!p.ok) throw new Error(p.motivo);
  }

  /* ---------- trilha encadeada ---------- */
  function anexarEvento(quando, papel, nome, tipo, entidadeId, dados) {
    var seq = E.trilha.length + 1;
    var anterior = seq > 1 ? E.trilha[seq - 2].hash : null;
    var payload = jsonCanonico({ ator: nome, dados: dados, entidade: entidadeId, papel: papel, quando: quando, tipo: tipo });
    return hashEvento(anterior, payload, seq).then(function (h) {
      E.trilha.push({ seq: seq, payload: payload, hashAnterior: anterior, hash: h });
      verif = null;
    });
  }
  function registrar(tipo, entidadeId, dados) {
    return anexarEvento(new Date().toISOString(), ator().rotulo, ator().nome, tipo, entidadeId, dados);
  }
  function verificarCadeia() {
    var anterior = null, i = 0;
    function passo() {
      if (i >= E.trilha.length) return { ok: true, total: E.trilha.length, quebra: null, motivo: null };
      var e = E.trilha[i];
      return hashEvento(anterior, e.payload, e.seq).then(function (esperado) {
        if (e.hash !== esperado) return { ok: false, total: E.trilha.length, quebra: e.seq, motivo: 'conteudo' };
        if (e.hashAnterior !== anterior) return { ok: false, total: E.trilha.length, quebra: e.seq, motivo: 'elo' };
        anterior = e.hash; i++;
        return passo();
      });
    }
    return Promise.resolve(passo());
  }
  function lerEvento(e) {
    try { return JSON.parse(e.payload); } catch (x) { return { tipo: '?', dados: {}, ator: '?', papel: '?', quando: null, entidade: '?' }; }
  }
  function resumoEvento(p) {
    var d = p.dados || {};
    switch (p.tipo) {
      case 'contrato.criado': return 'Contrato ' + p.entidade + ' cadastrado, valor ' + moeda(d.valor);
      case 'fiscal.designado': return 'Fiscal designado para ' + p.entidade + ': ' + d.fiscal;
      case 'medicao.lancada': return 'Medição nº ' + d.numero + ' de ' + p.entidade + ' lançada, bruto ' + moeda(d.bruto);
      case 'glosa.aplicada': return 'Glosa de ' + moeda(d.valor) + ' na medição nº ' + d.numero + ' de ' + p.entidade + ': ' + d.motivo;
      case 'medicao.enviada': return 'Medição nº ' + d.numero + ' de ' + p.entidade + ' enviada para aprovação';
      case 'medicao.aprovada': return 'Medição nº ' + d.numero + ' de ' + p.entidade + ' aprovada, líquido ' + moeda(d.liquido);
      case 'medicao.rejeitada': return 'Medição nº ' + d.numero + ' de ' + p.entidade + ' rejeitada: ' + d.motivo;
      case 'evidencia.anexada': return 'Evidência ' + d.nome + ' em ' + p.entidade + ', SHA-256 ' + curto(d.sha256);
      default: return p.tipo;
    }
  }

  /* ---------- ações (as regras valem aqui, não só nos botões) ---------- */
  function lancarMedicao(cid, comp, qtds) {
    var c = contrato(cid);
    if (!c) throw new Error('Escolha um contrato.');
    exigir('lancar', c);
    if (!/^\d{4}-\d{2}$/.test(comp)) throw new Error('Informe a competência (mês e ano).');
    var itens = {}, algum = false;
    c.itens.forEach(function (i) {
      var q = qtds[i.id] || 0;
      if (isNaN(q) || q < 0) throw new Error('Quantidade inválida no item "' + i.desc + '".');
      var saldo = saldoItem(c, i);
      if (q > saldo) {
        throw new Error('Bloqueado: ' + num(q) + ' ' + i.un + ' em "' + i.desc + '" passa do saldo do item (' + num(saldo) + ' ' + i.un + ').');
      }
      if (q > 0) { itens[i.id] = q; algum = true; }
    });
    if (!algum) throw new Error('Informe a quantidade de pelo menos um item.');
    var numero = medicoesDe(cid).length + 1;
    var m = { id: cid + '-M' + numero, contratoId: cid, numero: numero, competencia: comp, itens: itens, glosas: [],
      situacao: 'rascunho', lancadaPor: ator().nome, criadaEm: new Date().toISOString(), decididaPor: null, decisao: null };
    E.medicoes.push(m);
    return registrar('medicao.lancada', cid, { numero: numero, competencia: comp, itens: itens, bruto: bruto(m) }).then(function () { return m; });
  }
  function aplicarGlosa(mid, valor, motivo) {
    var m = medicao(mid);
    if (!m) throw new Error('Medição não encontrada.');
    exigir('glosar', contrato(m.contratoId));
    if (m.situacao !== 'rascunho') throw new Error('Só é possível glosar medição em rascunho.');
    motivo = String(motivo || '').trim();
    if (isNaN(valor) || valor <= 0) throw new Error('Informe um valor de glosa maior que zero.');
    if (motivo.length < 10) throw new Error('Glosa exige motivo. Descreva o que foi constatado (mínimo de 10 caracteres).');
    if (arred(glosa(m) + valor) > bruto(m)) throw new Error('A soma das glosas não pode passar do valor bruto da medição (' + moeda(bruto(m)) + ').');
    m.glosas.push({ valor: valor, motivo: motivo });
    return registrar('glosa.aplicada', m.contratoId, { numero: m.numero, valor: valor, motivo: motivo });
  }
  function enviarMedicao(mid) {
    var m = medicao(mid);
    if (!m) throw new Error('Medição não encontrada.');
    exigir('enviar', contrato(m.contratoId));
    if (m.situacao !== 'rascunho') throw new Error('Esta medição já foi enviada.');
    m.situacao = 'submetida';
    return registrar('medicao.enviada', m.contratoId, { numero: m.numero, liquido: liquido(m) });
  }
  function decidirMedicao(mid, aprova, motivo) {
    var m = medicao(mid);
    if (!m) throw new Error('Medição não encontrada.');
    exigir('aprovar');
    if (m.lancadaPor === ator().nome) throw new Error('Segregação de funções: quem lançou a medição não pode decidir sobre ela.');
    if (m.situacao !== 'submetida') throw new Error('Só medição enviada para aprovação pode ser decidida.');
    motivo = String(motivo || '').trim();
    if (!aprova && motivo.length < 10) throw new Error('Rejeição exige motivo (mínimo de 10 caracteres).');
    m.situacao = aprova ? 'aprovada' : 'rejeitada';
    m.decididaPor = ator().nome;
    m.decisao = aprova ? null : motivo;
    return aprova
      ? registrar('medicao.aprovada', m.contratoId, { numero: m.numero, liquido: liquido(m) })
      : registrar('medicao.rejeitada', m.contratoId, { numero: m.numero, motivo: motivo });
  }
  function anexarEvidencia(cid, arquivo) {
    var c = contrato(cid);
    if (!c) throw new Error('Escolha um contrato.');
    exigir('anexar', c);
    if (!arquivo) throw new Error('Escolha um arquivo.');
    if (arquivo.size > LIMITE_ARQUIVO) throw new Error('Arquivo acima de 25 MB. Nesta demonstração o limite é 25 MB.');
    return arquivo.arrayBuffer().then(sha256).then(function (h) {
      var ev = { id: 'EV-' + String(E.evidencias.length + 1).padStart(3, '0'), contratoId: cid, medicao: null, nome: arquivo.name,
        tipo: arquivo.type || 'desconhecido', tamanho: arquivo.size, sha256: h, por: ator().nome, quando: new Date().toISOString(), exemplo: false };
      E.evidencias.push(ev);
      return registrar('evidencia.anexada', cid, { id: ev.id, nome: ev.nome, tamanho: ev.tamanho, sha256: h }).then(function () { return ev; });
    });
  }
  function designarFiscal(cid, nome) {
    var c = contrato(cid);
    if (!c) throw new Error('Contrato não encontrado.');
    exigir('designar');
    if (D.servidores.indexOf(nome) < 0) throw new Error('Servidor inválido.');
    if (c.fiscal === nome) throw new Error(nome + ' já é o fiscal deste contrato.');
    c.fiscal = nome;
    return registrar('fiscal.designado', cid, { fiscal: nome });
  }
  function adulterar(recalcular) {
    if (E.adulterado) throw new Error('Já existe uma adulteração simulada. Restaure a trilha antes de simular outra.');
    var alvo = null;
    for (var i = E.trilha.length - 2; i >= 0; i--) {
      if (lerEvento(E.trilha[i]).tipo === 'medicao.aprovada') { alvo = E.trilha[i]; break; }
    }
    if (!alvo) throw new Error('Não há medição aprovada com evento posterior para adulterar.');
    var p = lerEvento(alvo);
    var antes = p.dados.liquido;
    p.dados.liquido = arred(antes + 40000);
    E.adulterado = { seq: alvo.seq, payload: alvo.payload, hash: alvo.hash, antes: antes, depois: p.dados.liquido, recalculado: !!recalcular };
    alvo.payload = jsonCanonico(p);
    verif = null;
    if (!recalcular) return Promise.resolve();
    return hashEvento(alvo.hashAnterior, alvo.payload, alvo.seq).then(function (h) { alvo.hash = h; });
  }
  function restaurar() {
    if (!E.adulterado) return;
    var e = E.trilha[E.adulterado.seq - 1];
    e.payload = E.adulterado.payload; e.hash = E.adulterado.hash;
    E.adulterado = null; verif = null;
  }

  /* ---------- estado: semente e persistência ---------- */
  function salvar() {
    try { window.localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (x) { /* sem armazenamento: segue em memória */ }
  }
  function carregar() {
    try {
      var bruta = window.localStorage.getItem(CHAVE);
      if (!bruta) return null;
      var o = JSON.parse(bruta);
      if (!o || o.versao !== 1 || !Array.isArray(o.contratos) || !Array.isArray(o.trilha) || !D.papeis[o.papel]) return null;
      return o;
    } catch (x) { return null; }
  }
  function semear() {
    var agora = Date.now();
    function em(dias, hora) {
      var d = new Date(agora + dias * 86400000);
      d.setHours(hora || 10, (Math.abs(dias) * 7) % 60, 0, 0);
      return d.toISOString();
    }
    E = { versao: 1, papel: 'fiscal', contratos: [], medicoes: [], evidencias: [], ocorrencias: [], trilha: [], adulterado: null };
    var eventos = [];
    D.contratos.forEach(function (c) {
      var novo = { id: c.id, objeto: c.objeto, contratada: c.contratada, cnpj: c.cnpj, secretaria: c.secretaria,
        inicio: em(c.inicio), fim: em(c.fim), fiscal: c.fiscal, gestor: D.papeis.controlador.nome,
        itens: c.itens.map(function (i) { return { id: i.id, desc: i.desc, un: i.un, qtd: i.qtd, preco: i.preco }; }) };
      E.contratos.push(novo);
      eventos.push([em(c.inicio, 9), 'administrador', 'contrato.criado', c.id, { valor: valorContrato(novo), contratada: c.contratada }]);
      eventos.push([em(c.inicio, 11), 'administrador', 'fiscal.designado', c.id, { fiscal: c.fiscal }]);
    });
    D.medicoes.forEach(function (s) {
      var d = new Date(agora + s.dia * 86400000);
      var m = { id: s.c + '-M' + s.n, contratoId: s.c, numero: s.n,
        competencia: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'),
        itens: s.itens, glosas: s.glosas.map(function (g) { return { valor: g.valor, motivo: g.motivo }; }),
        situacao: s.sit, lancadaPor: s.por, criadaEm: em(s.dia, 9),
        decididaPor: (s.sit === 'aprovada' || s.sit === 'rejeitada') ? D.papeis.controlador.nome : null, decisao: s.decisao || null };
      E.medicoes.push(m);
      var f = ['fiscal', s.por];
      eventos.push([em(s.dia, 9), f, 'medicao.lancada', s.c, { numero: s.n, competencia: m.competencia, itens: s.itens, bruto: bruto(m) }]);
      m.glosas.forEach(function (g) { eventos.push([em(s.dia, 10), f, 'glosa.aplicada', s.c, { numero: s.n, valor: g.valor, motivo: g.motivo }]); });
      if (s.sit !== 'rascunho') eventos.push([em(s.dia, 11), f, 'medicao.enviada', s.c, { numero: s.n, liquido: liquido(m) }]);
      if (s.sit === 'aprovada') eventos.push([em(s.dia + 2, 15), 'controlador', 'medicao.aprovada', s.c, { numero: s.n, liquido: liquido(m) }]);
      if (s.sit === 'rejeitada') eventos.push([em(s.dia + 2, 15), 'controlador', 'medicao.rejeitada', s.c, { numero: s.n, motivo: s.decisao }]);
    });
    D.ocorrencias.forEach(function (o, i) {
      E.ocorrencias.push({ id: 'OC-' + String(i + 1).padStart(3, '0'), contratoId: o.c, titulo: o.titulo, gravidade: o.gravidade, aberta: o.aberta, quando: em(o.dia) });
    });
    /* Evidências de exemplo: o hash é o SHA-256 real de um conteúdo de exemplo gerado aqui. */
    return D.evidencias.reduce(function (p, s, i) {
      return p.then(function () {
        var conteudo = 'Arquivo de exemplo da demonstração do Fiscalize: ' + s.nome + ' (' + s.c + ', medição ' + s.m + ').';
        var bytes = new TextEncoder().encode(conteudo);
        return sha256(bytes).then(function (h) {
          var ev = { id: 'EV-' + String(i + 1).padStart(3, '0'), contratoId: s.c, medicao: s.m, nome: s.nome, tipo: s.tipo,
            tamanho: bytes.length, sha256: h, por: s.por, quando: em(s.dia, 10), exemplo: true };
          E.evidencias.push(ev);
          eventos.push([ev.quando, ['fiscal', s.por], 'evidencia.anexada', s.c, { id: ev.id, nome: ev.nome, tamanho: ev.tamanho, sha256: h }]);
        });
      });
    }, Promise.resolve()).then(function () {
      eventos.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
      return eventos.reduce(function (p, ev) {
        return p.then(function () {
          var papel = Array.isArray(ev[1]) ? ev[1][0] : ev[1];
          var nome = Array.isArray(ev[1]) ? ev[1][1] : D.papeis[papel].nome;
          return anexarEvento(ev[0], D.papeis[papel].rotulo, nome, ev[2], ev[3], ev[4]);
        });
      }, Promise.resolve());
    }).then(salvar);
  }

  /* ---------- visão: peças ---------- */
  function selo(sit) { return '<span class="selo selo-' + esc(sit) + '">' + esc(SITUACAO[sit] || sit) + '</span>'; }
  function vigencia(c) {
    var d = diasAte(c.fim);
    if (d < 0) return '<span class="selo selo-rejeitada">Vencido</span>';
    if (d <= 30) return '<span class="selo selo-rejeitada">Vence em ' + d + ' dias</span>';
    if (d <= 60) return '<span class="selo selo-submetida">Vence em ' + d + ' dias</span>';
    return '<span class="selo selo-rascunho">' + d + ' dias</span>';
  }
  function bloqueio(p) { return p.ok ? '' : '<p class="bloqueio">' + esc(p.motivo) + '</p>'; }
  function opcoesContrato(sel) {
    return E.contratos.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.id + ' · ' + c.objeto) + '</option>';
    }).join('');
  }
  function linhaMedicao(m) {
    return '<tr><td data-rotulo="Contrato"><a href="#/contratos/' + esc(m.contratoId) + '">' + esc(m.contratoId) + '</a></td>' +
      '<td data-rotulo="Nº"><a href="#/medicoes/' + esc(m.id) + '">Medição ' + m.numero + '</a></td>' +
      '<td data-rotulo="Competência">' + esc(competencia(m.competencia)) + '</td>' +
      '<td data-rotulo="Bruto" class="n">' + moeda(bruto(m)) + '</td>' +
      '<td data-rotulo="Glosa" class="n glosa">' + moeda(glosa(m)) + '</td>' +
      '<td data-rotulo="Líquido" class="n"><strong>' + moeda(liquido(m)) + '</strong></td>' +
      '<td data-rotulo="Situação">' + selo(m.situacao) + '</td></tr>';
  }
  function tabelaMedicoes(lista) {
    if (!lista.length) return '<p class="vazio">Nenhuma medição ainda.</p>';
    return '<table class="tabela"><thead><tr><th>Contrato</th><th>Nº</th><th>Competência</th><th class="n">Bruto</th><th class="n">Glosa</th><th class="n">Líquido</th><th>Situação</th></tr></thead><tbody>' +
      lista.map(linhaMedicao).join('') + '</tbody></table>';
  }

  /* ---------- visão: telas ---------- */
  function vPainel() {
    var total = 0, exec = 0;
    E.contratos.forEach(function (c) { total += valorContrato(c); exec += executado(c); });
    var pend = E.medicoes.filter(function (m) { return m.situacao === 'submetida'; });
    var rasc = E.medicoes.filter(function (m) { return m.situacao === 'rascunho'; });
    var abertas = E.ocorrencias.filter(function (o) { return o.aberta; });
    var alertas = E.contratos.filter(function (c) { return diasAte(c.fim) <= 60; }).sort(function (a, b) { return diasAte(a.fim) - diasAte(b.fim); });
    var passos = {
      fiscal: [['#/medicoes/nova', 'Lance uma medição', 'Tente medir mais que o saldo de um item. O sistema bloqueia.'],
        ['#/evidencias', 'Anexe uma evidência', 'O arquivo é lido no navegador e recebe um SHA-256 real.'],
        ['#/medicoes', 'Envie para aprovação', 'Depois troque para Gestor / Controle. Como fiscal você não aprova.']],
      controlador: [['#/medicoes', 'Decida as medições pendentes', 'Aprovar e rejeitar são exclusivos deste papel.'],
        ['#/trilha', 'Verifique a trilha', 'Cada decisão vira um evento encadeado por hash.'],
        ['#/dossie', 'Gere o dossiê', 'Prévia pronta para imprimir e entregar ao Tribunal de Contas.']],
      administrador: [['#/contratos', 'Designe o fiscal', 'Abra um contrato e troque o fiscal designado.'],
        ['#/trilha', 'Simule uma adulteração', 'Altere um evento e veja a verificação apontar onde quebrou.'],
        ['#/dossie', 'Gere o dossiê', 'Resumo, medições, glosas, evidências e trilha em um documento.']]
    }[E.papel];
    return '<div class="titulo"><div><h1 tabindex="-1">Painel</h1><p class="sub">Visão dos contratos sob fiscalização do órgão.</p></div></div>' +
      '<section class="cartoes" aria-label="Indicadores">' +
      '<div class="cartao"><span class="rot">Contratos ativos</span><strong class="valor" data-teste="kpi-contratos">' + E.contratos.length + '</strong><span class="det">' + moeda(total) + ' contratados</span></div>' +
      '<div class="cartao"><span class="rot">Saldo a executar</span><strong class="valor">' + moeda(arred(total - exec)) + '</strong><span class="det">' + moeda(exec) + ' já aprovados</span></div>' +
      '<div class="cartao"><span class="rot">Medições pendentes</span><strong class="valor" data-teste="kpi-pendentes">' + pend.length + '</strong><span class="det">aguardando aprovação. ' + rasc.length + ' em rascunho</span></div>' +
      '<div class="cartao"><span class="rot">Ocorrências abertas</span><strong class="valor">' + abertas.length + '</strong><span class="det">de ' + E.ocorrencias.length + ' registradas</span></div>' +
      '</section>' +
      '<section class="bloco roteiro"><h2>Roteiro rápido como ' + esc(ator().rotulo) + '</h2><ol class="passos">' +
      passos.map(function (p) { return '<li><a href="' + p[0] + '">' + esc(p[1]) + '</a><span>' + esc(p[2]) + '</span></li>'; }).join('') + '</ol></section>' +
      '<div class="duas">' +
      '<section class="bloco"><h2>Alertas de vigência</h2>' + (alertas.length ? '<ul class="lista">' + alertas.map(function (c) {
        return '<li><div><a href="#/contratos/' + esc(c.id) + '">' + esc(c.id) + '</a><span>' + esc(c.objeto) + '</span></div><div>' + vigencia(c) + '<span>fim em ' + data(c.fim) + '</span></div></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhum contrato vence nos próximos 60 dias.</p>') + '</section>' +
      '<section class="bloco"><h2>Ocorrências abertas</h2>' + (abertas.length ? '<ul class="lista">' + abertas.map(function (o) {
        return '<li><div><a href="#/contratos/' + esc(o.contratoId) + '">' + esc(o.contratoId) + '</a><span>' + esc(o.titulo) + '</span></div><div><span class="selo selo-rascunho">Gravidade ' + esc(o.gravidade) + '</span><span>' + data(o.quando) + '</span></div></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhuma ocorrência aberta.</p>') + '</section>' +
      '</div>' +
      '<section class="bloco"><h2>Aguardando aprovação</h2>' + (pend.length ? tabelaMedicoes(pend) : '<p class="vazio">Nenhuma medição aguardando aprovação.</p>') + '</section>';
  }

  function vContratos() {
    return '<div class="titulo"><div><h1 tabindex="-1">Contratos</h1><p class="sub">Contratos do órgão, com fiscal designado e execução financeira.</p></div></div>' +
      '<section class="bloco"><table class="tabela"><thead><tr><th>Contrato</th><th>Contratada</th><th>Fiscal</th><th class="n">Valor</th><th>Execução</th><th>Vigência</th></tr></thead><tbody>' +
      E.contratos.map(function (c) {
        var v = valorContrato(c), x = executado(c), pc = Math.round(x / v * 100);
        return '<tr><td data-rotulo="Contrato"><a href="#/contratos/' + esc(c.id) + '"><strong>' + esc(c.id) + '</strong></a><span class="apoio">' + esc(c.objeto) + '</span></td>' +
          '<td data-rotulo="Contratada">' + esc(c.contratada) + '<span class="apoio">CNPJ ' + esc(c.cnpj) + ' (fictício)</span></td>' +
          '<td data-rotulo="Fiscal">' + esc(c.fiscal) + '</td>' +
          '<td data-rotulo="Valor" class="n">' + moeda(v) + '</td>' +
          '<td data-rotulo="Execução"><progress max="100" value="' + pc + '" aria-label="Execução financeira de ' + esc(c.id) + '">' + pc + '%</progress><span class="apoio">' + pc + '% aprovado</span></td>' +
          '<td data-rotulo="Vigência">' + vigencia(c) + '<span class="apoio">até ' + data(c.fim) + '</span></td></tr>';
      }).join('') + '</tbody></table></section>';
  }

  function vContrato(id) {
    var c = contrato(id);
    if (!c) return vNaoAchou();
    var v = valorContrato(c), x = executado(c);
    var pd = pode('designar'), pl = pode('lancar', c);
    var evs = E.evidencias.filter(function (e) { return e.contratoId === id; });
    var ocs = E.ocorrencias.filter(function (o) { return o.contratoId === id; });
    return '<p class="migalha"><a href="#/contratos">Contratos</a> / ' + esc(c.id) + '</p>' +
      '<div class="titulo"><div><h1 tabindex="-1">' + esc(c.id) + '</h1><p class="sub">' + esc(c.objeto) + '</p></div>' +
      '<div class="acoes"><a class="botao' + (pl.ok ? '' : ' secundario') + '" href="#/medicoes/nova?contrato=' + esc(c.id) + '">+ Nova medição</a><a class="botao secundario" href="#/dossie/' + esc(c.id) + '">Dossiê</a></div></div>' +
      '<section class="cartoes">' +
      '<div class="cartao"><span class="rot">Valor do contrato</span><strong class="valor">' + moeda(v) + '</strong><span class="det">' + esc(c.secretaria) + '</span></div>' +
      '<div class="cartao"><span class="rot">Executado (aprovado)</span><strong class="valor">' + moeda(x) + '</strong><span class="det">saldo ' + moeda(arred(v - x)) + '</span></div>' +
      '<div class="cartao"><span class="rot">Contratada</span><strong class="valor texto">' + esc(c.contratada) + '</strong><span class="det">CNPJ ' + esc(c.cnpj) + ' (fictício)</span></div>' +
      '<div class="cartao"><span class="rot">Vigência</span><strong class="valor texto">' + data(c.inicio) + ' a ' + data(c.fim) + '</strong><span class="det">' + vigencia(c) + '</span></div>' +
      '</section>' +
      '<section class="bloco"><h2>Fiscal e gestor</h2><dl class="pares"><div><dt>Fiscal designado</dt><dd data-teste="fiscal-designado">' + esc(c.fiscal) + '</dd></div><div><dt>Gestor do contrato</dt><dd>' + esc(c.gestor) + '</dd></div></dl>' +
      '<form class="linha-form" data-form="designar" data-contrato="' + esc(c.id) + '"><label for="novo-fiscal">Designar outro fiscal</label><select id="novo-fiscal" name="fiscal"' + (pd.ok ? '' : ' disabled') + '>' +
      D.servidores.map(function (s) { return '<option' + (s === c.fiscal ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') +
      '</select><button class="botao secundario" type="submit"' + (pd.ok ? '' : ' disabled') + '>Designar</button></form>' + bloqueio(pd) + '</section>' +
      '<section class="bloco"><h2>Itens e saldo por item</h2><p class="nota">O saldo desconta toda medição lançada que não foi rejeitada. Nenhuma medição passa do saldo do item.</p>' +
      '<table class="tabela"><thead><tr><th>Item</th><th class="n">Contratado</th><th class="n">Preço unitário</th><th class="n">Medido</th><th class="n">Saldo</th><th>Consumo</th></tr></thead><tbody>' +
      c.itens.map(function (i) {
        var md = medidoItem(c.id, i.id), pc = Math.round(md / i.qtd * 100);
        return '<tr><td data-rotulo="Item">' + esc(i.desc) + '</td><td data-rotulo="Contratado" class="n">' + num(i.qtd) + ' ' + esc(i.un) + '</td>' +
          '<td data-rotulo="Preço unitário" class="n">' + moeda(i.preco) + '</td><td data-rotulo="Medido" class="n">' + num(md) + '</td>' +
          '<td data-rotulo="Saldo" class="n"><strong>' + num(saldoItem(c, i)) + ' ' + esc(i.un) + '</strong></td>' +
          '<td data-rotulo="Consumo"><progress max="100" value="' + pc + '" aria-label="Consumo do item ' + esc(i.desc) + '">' + pc + '%</progress><span class="apoio">' + pc + '%</span></td></tr>';
      }).join('') + '</tbody></table></section>' +
      '<section class="bloco"><h2>Medições</h2>' + tabelaMedicoes(medicoesDe(id)) + '</section>' +
      '<div class="duas"><section class="bloco"><h2>Evidências</h2>' + (evs.length ? '<ul class="lista">' + evs.map(function (e) {
        return '<li><div><strong>' + esc(e.nome) + '</strong><span class="hash">' + esc(e.sha256) + '</span></div></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhuma evidência neste contrato.</p>') + '</section>' +
      '<section class="bloco"><h2>Ocorrências</h2>' + (ocs.length ? '<ul class="lista">' + ocs.map(function (o) {
        return '<li><div><strong>' + esc(o.titulo) + '</strong><span>' + data(o.quando) + ' · gravidade ' + esc(o.gravidade) + '</span></div><div><span class="selo selo-' + (o.aberta ? 'submetida' : 'rascunho') + '">' + (o.aberta ? 'Aberta' : 'Resolvida') + '</span></div></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhuma ocorrência neste contrato.</p>') + '</section></div>';
  }

  function vMedicoes() {
    var pl = pode('lancar');
    var lista = E.medicoes.slice().sort(function (a, b) { return a.criadaEm < b.criadaEm ? 1 : -1; });
    return '<div class="titulo"><div><h1 tabindex="-1">Medições</h1><p class="sub">Medições com valor bruto, glosas e valor líquido.</p></div>' +
      '<div class="acoes"><a class="botao' + (pl.ok ? '' : ' secundario') + '" href="#/medicoes/nova">+ Nova medição</a></div></div>' +
      '<section class="bloco">' + tabelaMedicoes(lista) + '</section>';
  }

  function vNovaMedicao(q) {
    var c = contrato(q.contrato) || E.contratos[0];
    var p = pode('lancar', c);
    var hoje = new Date();
    var mes = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0');
    var des = p.ok ? '' : ' disabled';
    return '<p class="migalha"><a href="#/medicoes">Medições</a> / Nova</p>' +
      '<div class="titulo"><div><h1 tabindex="-1">Nova medição</h1><p class="sub">Informe a quantidade executada de cada item. O sistema não aceita quantidade acima do saldo.</p></div></div>' +
      bloqueio(p) +
      '<form class="bloco" data-form="medicao" novalidate>' +
      '<div class="campos"><div class="campo"><label for="med-contrato">Contrato</label><select id="med-contrato" name="contrato">' + opcoesContrato(c.id) + '</select></div>' +
      '<div class="campo estreito"><label for="med-comp">Competência</label><input id="med-comp" name="competencia" type="month" value="' + mes + '"' + des + '></div></div>' +
      '<table class="tabela itens-medicao"><thead><tr><th>Item</th><th class="n">Preço unitário</th><th class="n">Saldo</th><th>Quantidade medida</th></tr></thead><tbody>' +
      c.itens.map(function (i) {
        var s = saldoItem(c, i);
        return '<tr><td data-rotulo="Item"><label for="q-' + i.id + '">' + esc(i.desc) + '</label></td>' +
          '<td data-rotulo="Preço unitário" class="n">' + moeda(i.preco) + '</td>' +
          '<td data-rotulo="Saldo" class="n">' + num(s) + ' ' + esc(i.un) + '</td>' +
          '<td data-rotulo="Quantidade medida"><input class="qtd" id="q-' + i.id + '" name="q-' + i.id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0" data-item="' + i.id + '" aria-describedby="e-' + i.id + '"' + des + '>' +
          '<p class="erro" id="e-' + i.id + '" hidden></p></td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="rodape-form"><p class="total">Valor bruto: <strong id="med-total">' + moeda(0) + '</strong></p>' +
      '<button class="botao" type="submit"' + des + '>Salvar medição em rascunho</button></div></form>';
  }

  function vMedicao(id) {
    var m = medicao(id);
    if (!m) return vNaoAchou();
    var c = contrato(m.contratoId);
    var pg = pode('glosar', c), pe = pode('enviar', c), pa = pode('aprovar');
    var evs = E.evidencias.filter(function (e) { return e.contratoId === c.id && e.medicao === m.numero; });
    var h = '<p class="migalha"><a href="#/medicoes">Medições</a> / ' + esc(m.id) + '</p>' +
      '<div class="titulo"><div><h1 tabindex="-1">Medição ' + m.numero + ' · ' + esc(c.id) + '</h1><p class="sub">' + esc(c.objeto) + ' · competência ' + esc(competencia(m.competencia)) + '</p></div><div class="acoes" data-teste="situacao">' + selo(m.situacao) + '</div></div>' +
      '<section class="cartoes tres">' +
      '<div class="cartao"><span class="rot">Bruto</span><strong class="valor">' + moeda(bruto(m)) + '</strong></div>' +
      '<div class="cartao"><span class="rot">Glosas</span><strong class="valor glosa">' + moeda(glosa(m)) + '</strong></div>' +
      '<div class="cartao"><span class="rot">Líquido a pagar</span><strong class="valor" data-teste="liquido">' + moeda(liquido(m)) + '</strong></div></section>' +
      '<section class="bloco"><h2>Itens medidos</h2><table class="tabela"><thead><tr><th>Item</th><th class="n">Quantidade</th><th class="n">Preço unitário</th><th class="n">Valor</th></tr></thead><tbody>' +
      Object.keys(m.itens).map(function (iid) {
        var i = item(c, iid);
        return '<tr><td data-rotulo="Item">' + esc(i.desc) + '</td><td data-rotulo="Quantidade" class="n">' + num(m.itens[iid]) + ' ' + esc(i.un) + '</td><td data-rotulo="Preço unitário" class="n">' + moeda(i.preco) + '</td><td data-rotulo="Valor" class="n">' + moeda(arred(m.itens[iid] * i.preco)) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<dl class="pares"><div><dt>Lançada por</dt><dd>' + esc(m.lancadaPor) + ' (Fiscal)</dd></div>' +
      (m.decididaPor ? '<div><dt>' + (m.situacao === 'aprovada' ? 'Aprovada por' : 'Rejeitada por') + '</dt><dd>' + esc(m.decididaPor) + ' (Gestor / Controle)</dd></div>' : '') +
      (m.decisao ? '<div><dt>Motivo da rejeição</dt><dd>' + esc(m.decisao) + '</dd></div>' : '') + '</dl></section>' +
      '<section class="bloco"><h2>Glosas</h2>' + (m.glosas.length ? '<ul class="lista">' + m.glosas.map(function (g) {
        return '<li><div><strong class="glosa">' + moeda(g.valor) + '</strong><span>' + esc(g.motivo) + '</span></div></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhuma glosa aplicada.</p>');
    if (m.situacao === 'rascunho') {
      var dg = pg.ok ? '' : ' disabled';
      h += '<form class="glosa-form" data-form="glosa" data-medicao="' + esc(m.id) + '" novalidate><h3>Aplicar glosa</h3><div class="campos">' +
        '<div class="campo estreito"><label for="glosa-valor">Valor (R$)</label><input id="glosa-valor" name="valor" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00"' + dg + '></div>' +
        '<div class="campo"><label for="glosa-motivo">Motivo da glosa</label><input id="glosa-motivo" name="motivo" type="text" maxlength="200" autocomplete="off" placeholder="O que foi constatado"' + dg + '></div></div>' +
        '<button class="botao secundario" type="submit"' + dg + '>Aplicar glosa</button></form>' + bloqueio(pg);
    }
    h += '</section>';
    h += '<section class="bloco"><h2>Evidências desta medição</h2>' + (evs.length ? '<ul class="lista">' + evs.map(function (e) {
      return '<li><div><strong>' + esc(e.nome) + '</strong><span class="hash">' + esc(e.sha256) + '</span></div></li>';
    }).join('') + '</ul>' : '<p class="vazio">Nenhuma evidência vinculada. <a href="#/evidencias">Anexar evidência ao contrato</a>.</p>') + '</section>';
    if (m.situacao === 'rascunho') {
      h += '<section class="bloco decisao"><h2>Enviar para aprovação</h2><p class="nota">Depois de enviada, a medição não pode mais ser alterada pelo fiscal. A decisão é do Gestor / Controle.</p>' +
        '<button class="botao" type="button" data-acao="enviar" data-medicao="' + esc(m.id) + '"' + (pe.ok ? '' : ' disabled') + '>Enviar para aprovação</button>' + bloqueio(pe) + '</section>';
    } else if (m.situacao === 'submetida') {
      var da = pa.ok ? '' : ' disabled';
      h += '<section class="bloco decisao"><h2>Decisão do Gestor / Controle</h2><p class="nota">Quem lança a medição não aprova. A decisão fica registrada na trilha de auditoria.</p>' +
        '<div class="campo"><label for="motivo-rejeicao">Motivo (obrigatório para rejeitar)</label><input id="motivo-rejeicao" type="text" maxlength="200" autocomplete="off"' + da + '></div>' +
        '<div class="acoes"><button class="botao" type="button" data-acao="aprovar" data-medicao="' + esc(m.id) + '"' + da + '>Aprovar medição</button>' +
        '<button class="botao perigo" type="button" data-acao="rejeitar" data-medicao="' + esc(m.id) + '"' + da + '>Rejeitar</button></div>' + bloqueio(pa) + '</section>';
    }
    return h;
  }

  function vEvidencias() {
    var p = pode('anexar');
    var d = p.ok ? '' : ' disabled';
    var lista = E.evidencias.slice().reverse();
    var conf = '';
    if (conferencia) {
      conf = conferencia.achou
        ? '<p class="resultado ok" data-teste="conferencia"><strong>Confere.</strong> O arquivo ' + esc(conferencia.nome) + ' é idêntico à evidência ' + esc(conferencia.achou.id) + ' (' + esc(conferencia.achou.nome) + ').</p>'
        : '<p class="resultado falha" data-teste="conferencia"><strong>Não confere.</strong> Nenhuma evidência registrada tem este conteúdo. Um único byte diferente muda o hash.</p>';
      conf += '<p class="hash">' + esc(conferencia.sha256) + '</p>';
    }
    return '<div class="titulo"><div><h1 tabindex="-1">Evidências</h1><p class="sub">Cada arquivo recebe uma impressão digital SHA-256. Se o arquivo mudar, o hash muda.</p></div></div>' +
      '<div class="duas"><section class="bloco"><h2>Anexar evidência</h2><p class="nota">O arquivo é lido só no seu navegador para calcular o hash. Nada é enviado nem guardado. Limite de 25 MB.</p>' +
      '<form data-form="evidencia" novalidate><div class="campo"><label for="ev-contrato">Contrato</label><select id="ev-contrato" name="contrato"' + d + '>' + opcoesContrato() + '</select></div>' +
      '<div class="campo"><label for="ev-arquivo">Arquivo</label><input id="ev-arquivo" name="arquivo" type="file"' + d + '></div>' +
      '<div class="acoes"><button class="botao" type="submit"' + d + '>Anexar e calcular SHA-256</button>' +
      '<button class="botao secundario" type="button" data-acao="evidencia-exemplo"' + d + '>Usar arquivo de exemplo</button></div></form>' + bloqueio(p) + '</section>' +
      '<section class="bloco"><h2>Conferir um arquivo</h2><p class="nota">Escolha um arquivo para saber se ele é idêntico a alguma evidência registrada. Qualquer papel pode conferir.</p>' +
      '<div class="campo"><label for="conf-arquivo">Arquivo para conferir</label><input id="conf-arquivo" type="file"></div>' + conf + '</section></div>' +
      '<section class="bloco"><h2>Evidências registradas</h2><ul class="lista evidencias">' + lista.map(function (e) {
        return '<li data-teste="evidencia"><div><strong>' + esc(e.id) + ' · ' + esc(e.nome) + '</strong>' +
          '<span><a href="#/contratos/' + esc(e.contratoId) + '">' + esc(e.contratoId) + '</a> · ' + num(e.tamanho) + ' bytes · ' + esc(e.por) + ' · ' + dataHora(e.quando) + (e.exemplo ? ' · arquivo de exemplo' : '') + '</span>' +
          '<span class="hash" data-teste="hash">' + esc(e.sha256) + '</span></div></li>';
      }).join('') + '</ul></section>';
  }

  function vTrilha() {
    var res = '';
    if (verif && verif.ok) {
      res = '<p class="resultado ok" data-teste="verificacao" data-ok="1"><strong>Cadeia íntegra.</strong> ' + verif.total + ' eventos recalculados com SHA-256. Todos os hashes conferem.</p>';
    } else if (verif) {
      res = '<p class="resultado falha" data-teste="verificacao" data-ok="0" data-quebra="' + verif.quebra + '"><strong>Cadeia quebrada no evento ' + verif.quebra + '.</strong> ' +
        (verif.motivo === 'conteudo' ? 'O conteúdo do evento não corresponde mais ao hash registrado.' : 'O hash do evento anterior foi trocado: o elo com o evento ' + (verif.quebra - 1) + ' não fecha.') +
        ' Do evento ' + verif.quebra + ' em diante a trilha não é mais confiável. <button type="button" class="botao-link" data-acao="ir-evento" data-seq="' + verif.quebra + '">Ver o evento ' + verif.quebra + '</button></p>';
    } else {
      res = '<p class="resultado neutro" data-teste="verificacao">Trilha ainda não verificada nesta sessão. Clique em verificar integridade.</p>';
    }
    var ad = E.adulterado ? '<p class="bloqueio">Adulteração simulada no evento ' + E.adulterado.seq + ': o valor líquido passou de ' + moeda(E.adulterado.antes) + ' para ' + moeda(E.adulterado.depois) +
      (E.adulterado.recalculado ? ', e o hash do próprio evento foi recalculado para tentar esconder.' : ', sem tocar no hash.') + ' Agora verifique a integridade.</p>' : '';
    return '<div class="titulo"><div><h1 tabindex="-1">Trilha de auditoria</h1><p class="sub">Cada evento guarda o hash do anterior. Alterar um registro quebra a cadeia.</p></div></div>' +
      '<section class="bloco"><div class="acoes">' +
      '<button class="botao" type="button" data-acao="verificar">Verificar integridade</button>' +
      '<button class="botao secundario" type="button" data-acao="adulterar"' + (E.adulterado ? ' disabled' : '') + '>Simular adulteração</button>' +
      '<button class="botao secundario" type="button" data-acao="adulterar-recalc"' + (E.adulterado ? ' disabled' : '') + '>Adulterar e recalcular o hash</button>' +
      (E.adulterado ? '<button class="botao secundario" type="button" data-acao="restaurar">Restaurar trilha</button>' : '') +
      '</div><p class="nota">A simulação existe só nesta demonstração. No produto, a tabela de eventos não aceita alteração nem exclusão.</p>' + ad + res + '</section>' +
      '<section class="bloco"><h2>Eventos (' + E.trilha.length + ')</h2><ol class="cadeia">' + E.trilha.map(function (e) {
        var p = lerEvento(e);
        var est = !verif ? '' : (verif.ok || e.seq < verif.quebra) ? ' integro' : e.seq === verif.quebra ? ' quebrado' : ' suspeito';
        var marca = !verif ? '' : (verif.ok || e.seq < verif.quebra) ? '<span class="marca-ok">Verificado</span>' : e.seq === verif.quebra ? '<span class="marca-falha">Quebra aqui</span>' : '<span class="marca-suspeito">Não confiável</span>';
        return '<li class="evento' + est + '" data-seq="' + e.seq + '"><div class="ev-topo"><span class="seq">#' + e.seq + '</span><span class="tipo">' + esc(TIPOS[p.tipo] || p.tipo) + '</span>' + marca + '</div>' +
          '<p class="ev-resumo">' + esc(resumoEvento(p)) + '</p>' +
          '<p class="ev-meta">' + (p.quando ? dataHora(p.quando) : '') + ' · ' + esc(p.ator) + ' (' + esc(p.papel) + ')</p>' +
          '<p class="ev-elo"><span>anterior <code>' + esc(curto(e.hashAnterior)) + '</code></span><span>hash <code>' + esc(curto(e.hash)) + '</code></span></p>' +
          '<details><summary>Ver hashes completos e conteúdo</summary><dl class="tecnico"><dt>Hash anterior</dt><dd class="hash">' + esc(e.hashAnterior || 'início da cadeia') + '</dd><dt>Hash do evento</dt><dd class="hash">' + esc(e.hash) + '</dd><dt>Conteúdo canônico</dt><dd class="hash">' + esc(e.payload) + '</dd></dl></details></li>';
      }).join('') + '</ol></section>';
  }

  function vDossie(id) {
    var c = contrato(id) || E.contratos[0];
    var v = valorContrato(c), x = executado(c);
    var meds = medicoesDe(c.id);
    var evs = E.evidencias.filter(function (e) { return e.contratoId === c.id; });
    var ocs = E.ocorrencias.filter(function (o) { return o.contratoId === c.id; });
    var trilha = E.trilha.filter(function (e) { return lerEvento(e).entidade === c.id; });
    var glosas = [];
    meds.forEach(function (m) { m.glosas.forEach(function (g) { glosas.push({ m: m, g: g }); }); });
    var totalGlosa = arred(glosas.reduce(function (s, o) { return o.m.situacao === 'rejeitada' ? s : s + o.g.valor; }, 0));
    var ultimo = E.trilha[E.trilha.length - 1];
    var integ = !verif ? '<p class="resultado neutro" data-teste="dossie-integridade">Integridade da trilha ainda não verificada.</p>'
      : verif.ok ? '<p class="resultado ok" data-teste="dossie-integridade"><strong>Trilha íntegra.</strong> ' + verif.total + ' eventos conferidos na geração deste dossiê.</p>'
        : '<p class="resultado falha" data-teste="dossie-integridade"><strong>Trilha com quebra no evento ' + verif.quebra + '.</strong> Este dossiê não deve ser usado como prova até a apuração.</p>';
    return '<div class="titulo nao-imprime"><div><h1 tabindex="-1">Dossiê para o Tribunal de Contas</h1><p class="sub">Prévia do documento. Use imprimir para gerar o PDF pelo navegador.</p></div>' +
      '<div class="acoes"><button class="botao" type="button" data-acao="imprimir">Imprimir ou salvar em PDF</button></div></div>' +
      '<div class="bloco nao-imprime"><div class="campo"><label for="dossie-contrato">Contrato do dossiê</label><select id="dossie-contrato">' + opcoesContrato(c.id) + '</select></div></div>' +
      '<article class="dossie" data-teste="dossie">' +
      '<header class="dossie-cab"><p class="dossie-org">Prefeitura de Vale Verde/XX · ' + esc(c.secretaria) + '</p><h2>Dossiê de fiscalização do contrato ' + esc(c.id) + '</h2>' +
      '<p>Gerado em ' + dataHora(new Date().toISOString()) + ' por ' + esc(ator().nome) + ' (' + esc(ator().rotulo) + '). Documento de demonstração com dados fictícios, sem valor legal.</p></header>' +
      '<section><h3>1. Resumo do contrato</h3><dl class="pares">' +
      '<div><dt>Objeto</dt><dd>' + esc(c.objeto) + '</dd></div><div><dt>Contratada</dt><dd>' + esc(c.contratada) + ', CNPJ ' + esc(c.cnpj) + ' (fictício)</dd></div>' +
      '<div><dt>Vigência</dt><dd>' + data(c.inicio) + ' a ' + data(c.fim) + '</dd></div><div><dt>Fiscal designado</dt><dd>' + esc(c.fiscal) + '</dd></div>' +
      '<div><dt>Gestor</dt><dd>' + esc(c.gestor) + '</dd></div><div><dt>Valor contratado</dt><dd>' + moeda(v) + '</dd></div>' +
      '<div><dt>Executado (aprovado, líquido)</dt><dd>' + moeda(x) + '</dd></div><div><dt>Saldo financeiro</dt><dd>' + moeda(arred(v - x)) + '</dd></div>' +
      '<div><dt>Total glosado</dt><dd>' + moeda(totalGlosa) + '</dd></div></dl></section>' +
      '<section><h3>2. Itens e saldo</h3><table class="tabela"><thead><tr><th>Item</th><th class="n">Contratado</th><th class="n">Medido</th><th class="n">Saldo</th></tr></thead><tbody>' +
      c.itens.map(function (i) {
        return '<tr><td data-rotulo="Item">' + esc(i.desc) + '</td><td data-rotulo="Contratado" class="n">' + num(i.qtd) + ' ' + esc(i.un) + '</td><td data-rotulo="Medido" class="n">' + num(medidoItem(c.id, i.id)) + '</td><td data-rotulo="Saldo" class="n">' + num(saldoItem(c, i)) + '</td></tr>';
      }).join('') + '</tbody></table></section>' +
      '<section><h3>3. Medições</h3>' + (meds.length ? '<table class="tabela"><thead><tr><th>Nº</th><th>Competência</th><th class="n">Bruto</th><th class="n">Glosa</th><th class="n">Líquido</th><th>Situação</th><th>Lançou / decidiu</th></tr></thead><tbody>' +
        meds.map(function (m) {
          return '<tr><td data-rotulo="Nº">' + m.numero + '</td><td data-rotulo="Competência">' + esc(competencia(m.competencia)) + '</td><td data-rotulo="Bruto" class="n">' + moeda(bruto(m)) + '</td><td data-rotulo="Glosa" class="n">' + moeda(glosa(m)) + '</td><td data-rotulo="Líquido" class="n">' + moeda(liquido(m)) + '</td><td data-rotulo="Situação">' + esc(SITUACAO[m.situacao]) + '</td><td data-rotulo="Lançou / decidiu">' + esc(m.lancadaPor) + ' / ' + esc(m.decididaPor || 'pendente') + '</td></tr>';
        }).join('') + '</tbody></table>' : '<p class="vazio">Sem medições.</p>') + '</section>' +
      '<section><h3>4. Glosas</h3>' + (glosas.length ? '<table class="tabela"><thead><tr><th>Medição</th><th class="n">Valor</th><th>Motivo</th></tr></thead><tbody>' +
        glosas.map(function (o) { return '<tr><td data-rotulo="Medição">Nº ' + o.m.numero + '</td><td data-rotulo="Valor" class="n">' + moeda(o.g.valor) + '</td><td data-rotulo="Motivo">' + esc(o.g.motivo) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="vazio">Sem glosas.</p>') + '</section>' +
      '<section><h3>5. Evidências</h3>' + (evs.length ? '<table class="tabela"><thead><tr><th>Arquivo</th><th>Registro</th><th>SHA-256</th></tr></thead><tbody>' +
        evs.map(function (e) { return '<tr><td data-rotulo="Arquivo">' + esc(e.id + ' · ' + e.nome) + '</td><td data-rotulo="Registro">' + dataHora(e.quando) + ', ' + esc(e.por) + '</td><td data-rotulo="SHA-256" class="hash">' + esc(e.sha256) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="vazio">Sem evidências.</p>') + '</section>' +
      '<section><h3>6. Ocorrências</h3>' + (ocs.length ? '<ul class="simples">' + ocs.map(function (o) { return '<li>' + data(o.quando) + ': ' + esc(o.titulo) + ' (gravidade ' + esc(o.gravidade) + ', ' + (o.aberta ? 'aberta' : 'resolvida') + ')</li>'; }).join('') + '</ul>' : '<p class="vazio">Sem ocorrências.</p>') + '</section>' +
      '<section><h3>7. Trilha de auditoria</h3>' + integ +
      '<table class="tabela"><thead><tr><th>#</th><th>Data</th><th>Evento</th><th>Autor</th><th>Hash</th></tr></thead><tbody>' +
      trilha.map(function (e) {
        var p = lerEvento(e);
        return '<tr><td data-rotulo="#">' + e.seq + '</td><td data-rotulo="Data">' + (p.quando ? dataHora(p.quando) : '') + '</td><td data-rotulo="Evento">' + esc(resumoEvento(p)) + '</td><td data-rotulo="Autor">' + esc(p.ator) + '</td><td data-rotulo="Hash" class="hash">' + esc(curto(e.hash)) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="nota">Último hash da cadeia do órgão (evento ' + ultimo.seq + '):</p><p class="hash">' + esc(ultimo.hash) + '</p></section>' +
      '<footer class="dossie-rod"><p>Lei 14.133/2021, art. 117: a execução do contrato deve ser acompanhada e fiscalizada por fiscal designado. Fiscalize, LS AGI Brasil.</p></footer></article>';
  }

  function vNaoAchou() {
    return '<div class="titulo"><div><h1 tabindex="-1">Página não encontrada</h1><p class="sub">Este endereço não existe na demonstração.</p></div></div><p><a class="botao" href="#/painel">Ir para o painel</a></p>';
  }

  /* ---------- roteamento e desenho ---------- */
  function rota() {
    var h = (window.location.hash || '#/painel').replace(/^#\/?/, '');
    var partes = h.split('?');
    var q = {};
    (partes[1] || '').split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0]) { try { q[p[0]] = decodeURIComponent(p[1] || ''); } catch (x) { /* ignora */ } }
    });
    var seg = partes[0].split('/').filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (x) { return s; } });
    return { tela: seg[0] || 'painel', arg: seg[1] || null, q: q };
  }
  function desenhar(foco) {
    var r = rota(), html;
    if (r.tela === 'painel') html = vPainel();
    else if (r.tela === 'contratos') html = r.arg ? vContrato(r.arg) : vContratos();
    else if (r.tela === 'medicoes') html = r.arg === 'nova' ? vNovaMedicao(r.q) : r.arg ? vMedicao(r.arg) : vMedicoes();
    else if (r.tela === 'evidencias') html = vEvidencias();
    else if (r.tela === 'trilha') html = vTrilha();
    else if (r.tela === 'dossie') html = vDossie(r.arg);
    else html = vNaoAchou();
    $('#conteudo').innerHTML = html;
    $$('.menu a').forEach(function (a) {
      if (a.getAttribute('data-rota') === r.tela) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $$('input[name="papel"]').forEach(function (i) { i.checked = i.value === E.papel; });
    $('#faixa-papel').innerHTML = '<p><strong>' + esc(ator().nome) + ', ' + esc(ator().rotulo) + '.</strong> ' + esc(ator().pode) + '</p>';
    document.title = 'Fiscalize · Demonstração';
    if (foco) {
      window.scrollTo(0, 0);
      var h1 = $('#conteudo h1');
      if (h1) h1.focus({ preventScroll: true });
    }
  }
  function avisar(tipo, texto) {
    var a = $('#aviso');
    a.innerHTML = texto ? '<p class="aviso ' + tipo + '" data-teste="aviso" data-tipo="' + tipo + '">' + esc(texto) + '<button type="button" class="fechar" data-acao="fechar-aviso" aria-label="Fechar aviso">×</button></p>' : '';
  }
  /* Executa uma ação em fila: valida, grava na trilha, salva e redesenha. */
  function executar(fn, sucesso, depois) {
    fila = fila.then(function () {
      return Promise.resolve().then(fn).then(function (r) {
        salvar();
        if (depois) depois(r);
        desenhar(false);
        avisar('ok', typeof sucesso === 'function' ? sucesso(r) : sucesso);
      }).catch(function (erro) {
        avisar('erro', erro && erro.message ? erro.message : 'Não foi possível concluir.');
      });
    });
    return fila;
  }

  /* ---------- formulário de nova medição: validação ao digitar ---------- */
  function conferirMedicao(form) {
    var c = contrato($('#med-contrato').value);
    var total = 0, invalido = null, qtds = {};
    c.itens.forEach(function (i) {
      var campo = $('#q-' + i.id, form), erro = $('#e-' + i.id, form);
      var q = lerNumero(campo.value), saldo = saldoItem(c, i), msg = '';
      if (isNaN(q)) msg = 'Use apenas números, por exemplo 120 ou 12,5.';
      else if (q > saldo) msg = 'Acima do saldo. Máximo permitido: ' + num(saldo) + ' ' + i.un + '.';
      else total += q * i.preco;
      qtds[i.id] = q;
      erro.textContent = msg; erro.hidden = !msg;
      if (msg) { campo.setAttribute('aria-invalid', 'true'); invalido = invalido || campo; } else campo.removeAttribute('aria-invalid');
    });
    $('#med-total').textContent = moeda(arred(total));
    return { qtds: qtds, invalido: invalido };
  }

  /* ---------- eventos ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target, tipo = f.getAttribute('data-form');
    if (!tipo) return;
    ev.preventDefault();
    if (tipo === 'medicao') {
      var r = conferirMedicao(f);
      var cid = $('#med-contrato').value, comp = $('#med-comp').value;
      executar(function () { return lancarMedicao(cid, comp, r.qtds); }, function (m) {
        return 'Medição ' + m.numero + ' salva em rascunho. Aplique glosa se houver e envie para aprovação.';
      }, function (m) { window.history.replaceState(null, '', '#/medicoes/' + m.id); }).then(function () {
        if (r.invalido && document.body.contains(r.invalido)) r.invalido.focus();
      });
    } else if (tipo === 'glosa') {
      var mid = f.getAttribute('data-medicao'), valor = lerNumero(f.elements.valor.value), motivo = f.elements.motivo.value;
      executar(function () { return aplicarGlosa(mid, valor, motivo); }, 'Glosa aplicada e registrada na trilha.');
    } else if (tipo === 'evidencia') {
      var arq = f.elements.arquivo.files[0], c = f.elements.contrato.value;
      executar(function () { return anexarEvidencia(c, arq); }, function (e) { return 'Evidência ' + e.id + ' registrada. SHA-256 calculado no seu navegador.'; });
    } else if (tipo === 'designar') {
      var ct = f.getAttribute('data-contrato'), nome = f.elements.fiscal.value;
      executar(function () { return designarFiscal(ct, nome); }, 'Fiscal designado: ' + nome + '. A designação foi registrada na trilha.');
    }
  });

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-acao]');
    if (!b) return;
    var acao = b.getAttribute('data-acao'), mid = b.getAttribute('data-medicao');
    if (acao === 'fechar-aviso') avisar('', '');
    else if (acao === 'ir-evento') {
      var alvo = $('.evento[data-seq="' + Number(b.getAttribute('data-seq')) + '"]');
      if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.scrollIntoView({ block: 'center' }); alvo.focus({ preventScroll: true }); }
    }
    else if (acao === 'enviar') executar(function () { return enviarMedicao(mid); }, 'Medição enviada. Troque para Gestor / Controle para decidir.');
    else if (acao === 'aprovar') executar(function () { return decidirMedicao(mid, true); }, 'Medição aprovada. O saldo financeiro do contrato foi atualizado.');
    else if (acao === 'rejeitar') {
      var motivo = ($('#motivo-rejeicao') || {}).value;
      executar(function () { return decidirMedicao(mid, false, motivo); }, 'Medição rejeitada. As quantidades voltaram ao saldo dos itens.');
    } else if (acao === 'evidencia-exemplo') {
      var cid = $('#ev-contrato').value;
      var texto = 'Relatório fotográfico de exemplo gerado na demonstração em ' + new Date().toISOString() + '.';
      var arq = new File([texto], 'relatorio-de-exemplo.txt', { type: 'text/plain' });
      executar(function () { return anexarEvidencia(cid, arq); }, function (e) { return 'Evidência ' + e.id + ' registrada com arquivo de exemplo.'; });
    } else if (acao === 'verificar') {
      executar(function () { return verificarCadeia().then(function (r) { verif = r; return r; }); }, function (r) {
        return r.ok ? 'Cadeia íntegra: ' + r.total + ' eventos conferidos.' : 'Cadeia quebrada no evento ' + r.quebra + '.';
      });
    } else if (acao === 'adulterar' || acao === 'adulterar-recalc') {
      executar(function () { return adulterar(acao === 'adulterar-recalc'); }, 'Adulteração simulada. Clique em verificar integridade.');
    } else if (acao === 'restaurar') {
      executar(function () { restaurar(); }, 'Trilha restaurada ao estado original.');
    } else if (acao === 'imprimir') window.print();
    else if (acao === 'reiniciar') {
      try { window.localStorage.removeItem(CHAVE); } catch (x) { /* segue */ }
      verif = null; conferencia = null;
      fila = fila.then(semear).then(function () {
        if (window.location.hash !== '#/painel') window.location.hash = '#/painel'; else desenhar(true);
        avisar('ok', 'Demonstração reiniciada com os dados originais.');
      });
    }
  });

  document.addEventListener('input', function (ev) {
    if (ev.target.classList.contains('qtd')) conferirMedicao(ev.target.form);
  });

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.name === 'papel') {
      E.papel = t.value; salvar(); desenhar(false);
      avisar('ok', 'Agora você está como ' + ator().rotulo + ' (' + ator().nome + ').');
    } else if (t.id === 'med-contrato') {
      window.location.hash = '#/medicoes/nova?contrato=' + encodeURIComponent(t.value);
    } else if (t.id === 'dossie-contrato') {
      window.location.hash = '#/dossie/' + encodeURIComponent(t.value);
    } else if (t.id === 'conf-arquivo' && t.files[0]) {
      var arq = t.files[0];
      if (arq.size > LIMITE_ARQUIVO) { avisar('erro', 'Arquivo acima de 25 MB.'); return; }
      arq.arrayBuffer().then(sha256).then(function (h) {
        conferencia = { nome: arq.name, sha256: h, achou: E.evidencias.filter(function (e) { return e.sha256 === h; })[0] || null };
        desenhar(false);
      }).catch(function () { avisar('erro', 'Não foi possível ler o arquivo.'); });
    }
  });

  window.addEventListener('hashchange', function () {
    avisar('', '');
    var r = rota();
    if (r.tela === 'dossie' && !verif) {
      verificarCadeia().then(function (res) { verif = res; desenhar(true); });
    } else desenhar(true);
  });

  /* Acesso para testes automatizados e curiosos: as regras valem também fora da interface. */
  window.FiscalizeDemo = {
    estado: function () { return JSON.parse(JSON.stringify(E)); },
    aprovar: function (id) { return Promise.resolve().then(function () { return decidirMedicao(id, true); }); },
    lancar: function (cid, comp, qtds) { return Promise.resolve().then(function () { return lancarMedicao(cid, comp, qtds); }); },
    verificar: verificarCadeia
  };

  /* ---------- início ---------- */
  function iniciar() {
    if (!window.crypto || !window.crypto.subtle) {
      $('#conteudo').innerHTML = '<p class="vazio">Este navegador não oferece o cálculo de SHA-256 nesta página. Abra a demonstração por HTTPS em um navegador atual.</p>';
      return;
    }
    E = carregar();
    var pronto = E ? Promise.resolve() : semear();
    pronto.then(function () {
      if (rota().tela === 'dossie') return verificarCadeia().then(function (r) { verif = r; });
    }).then(function () {
      document.body.setAttribute('data-pronto', '1');
      desenhar(false);
    }).catch(function () {
      $('#conteudo').innerHTML = '<p class="vazio">Não foi possível preparar a demonstração. Recarregue a página.</p>';
    });
  }
  iniciar();
})();
