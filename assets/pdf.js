/* Gera PDF A4 no próprio navegador, sem biblioteca externa. Medidas em pontos, a partir do alto da folha. */
(function () {
  'use strict';
  /* Larguras das letras 32 a 255 (WinAnsi) das fontes padrão do PDF, para quebrar linha. */
  var LARGURAS = {
    F1: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500'.split(' ').map(Number),
    F2: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'.split(' ').map(Number)
  };
  var ESPECIAIS = { '\u20ac': 128, '\u2026': 133, '\u2018': 145, '\u2019': 146, '\u201c': 147, '\u201d': 148, '\u2022': 149, '\u2013': 150, '\u2014': 151 };

  function bytes(texto) {
    return Array.from(String(texto).normalize('NFC').replace(/\s+/g, ' ')).map(function (c) {
      var n = c.charCodeAt(0);
      if (ESPECIAIS[c]) return ESPECIAIS[c];
      return c.length === 1 && ((n >= 32 && n < 127) || (n >= 160 && n < 256)) ? n : 63;
    });
  }
  function largura(texto, fonte, corpo) {
    return bytes(texto).reduce(function (s, n) { return s + LARGURAS[fonte][n - 32]; }, 0) * corpo / 1000;
  }
  function quebrar(texto, fonte, corpo, max) {
    var linhas = [], atual = '';
    String(texto).replace(/(arts?\.|§§?) (?=\d)/g, '$1\u00a0').split(/[ \t\n]+/).forEach(function (palavra) {
      if (atual && largura(atual + ' ' + palavra, fonte, corpo) <= max) { atual += ' ' + palavra; return; }
      if (atual) linhas.push(atual);
      atual = '';
      Array.from(palavra).forEach(function (c) {
        if (atual && largura(atual + c, fonte, corpo) > max) { linhas.push(atual); atual = ''; }
        atual += c;
      });
    });
    if (atual || !linhas.length) linhas.push(atual);
    return linhas;
  }
  function cadeia(texto) {
    return '(' + bytes(texto).map(function (n) {
      return n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : String.fromCharCode(n);
    }).join('') + ')';
  }
  function hex16(texto) {
    var s = 'FEFF';
    for (var i = 0; i < texto.length; i++) s += ('000' + texto.charCodeAt(i).toString(16)).slice(-4);
    return '<' + s + '>';
  }

  function criar(titulo) {
    var ALTURA = 842, paginas = [[]];
    function n(v) { return v.toFixed(2); }
    function emitir(s) { paginas[paginas.length - 1].push(s); }
    return {
      quebrar: quebrar,
      largura: largura,
      novaPagina: function () { paginas.push([]); },
      paginas: function () { return paginas.length; },
      irPara: function (i, fn) { var resto = paginas.splice(i + 1); fn(); paginas = paginas.concat(resto); },
      texto: function (t, x, y, fonte, corpo, cor) { emitir('BT ' + (cor || '0 0 0') + ' rg /' + fonte + ' ' + corpo + ' Tf ' + n(x) + ' ' + n(ALTURA - y) + ' Td ' + cadeia(t) + ' Tj ET'); },
      linha: function (x1, y1, x2, y2, esp, cor) { emitir((cor || '0 0 0') + ' RG ' + esp + ' w ' + n(x1) + ' ' + n(ALTURA - y1) + ' m ' + n(x2) + ' ' + n(ALTURA - y2) + ' l S'); },
      caixa: function (x, y, lado) { emitir('0 0 0 RG .7 w ' + n(x) + ' ' + n(ALTURA - y - lado) + ' ' + lado + ' ' + lado + ' re S'); },
      faixa: function (x, y, l, a, cor) { emitir(cor + ' rg ' + n(x) + ' ' + n(ALTURA - y - a) + ' ' + n(l) + ' ' + n(a) + ' re f'); },
      blob: function () {
        var objetos = ['<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>', '',
          '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
          '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
          '<< /Title ' + hex16(titulo) + ' >>'];
        var filhos = paginas.map(function (p) {
          var fluxo = p.join('\n');
          objetos.push('<< /Length ' + fluxo.length + ' >>\nstream\n' + fluxo + '\nendstream');
          objetos.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + objetos.length + ' 0 R >>');
          return objetos.length + ' 0 R';
        });
        objetos[1] = '<< /Type /Pages /Kids [' + filhos.join(' ') + '] /Count ' + filhos.length + ' >>';
        var saida = '%PDF-1.4\n', posicoes = [];
        objetos.forEach(function (o, i) { posicoes.push(saida.length); saida += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
        var xref = saida.length;
        saida += 'xref\n0 ' + (objetos.length + 1) + '\n0000000000 65535 f \n' + posicoes.map(function (p) { return ('0000000000' + p).slice(-10) + ' 00000 n \n'; }).join('') +
          'trailer\n<< /Size ' + (objetos.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF';
        var dados = new Uint8Array(saida.length);
        for (var i = 0; i < saida.length; i++) dados[i] = saida.charCodeAt(i);
        return new Blob([dados], { type: 'application/pdf' });
      }
    };
  }
  window.criarPdf = criar;
})();
