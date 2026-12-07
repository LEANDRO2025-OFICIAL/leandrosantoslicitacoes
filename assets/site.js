(function () {
  var WA = '5567993264269';
  var y = document.getElementById('ano');
  if (y) y.textContent = new Date().getFullYear();

  var b = document.querySelector('.burger'), m = document.querySelector('.menu');
  if (b && m) {
    b.addEventListener('click', function () {
      var open = m.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    m.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }
    });
  }

  var f = document.getElementById('f');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { return (document.getElementById(id).value || '').trim().slice(0, 600); };
      var out = document.getElementById('f-msg-out');
      out.textContent = '';
      if (!g('nome') || !g('inst') || !g('cid') || g('msg').length < 10) {
        out.textContent = 'Preencha nome, ' + (f.dataset.inst || 'órgão').toLowerCase() + ', cidade/UF e a necessidade (mínimo de 10 caracteres).';
        return;
      }
      var t = (f.dataset.intro || 'Olá, Leandro. Gostaria de solicitar um diagnóstico institucional.') + '\n\n' +
        'Nome: ' + g('nome') + '\n' + (f.dataset.inst || 'Órgão') + ': ' + g('inst') +
        (g('cargo') ? '\n' + (f.dataset.inst ? 'Ramo' : 'Cargo') + ': ' + g('cargo') : '') +
        '\nCidade/UF: ' + g('cid') + '\nNecessidade: ' + g('msg');
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
      var w = null;
      try { w = window.open(url, '_blank', 'noopener'); } catch (x) { w = null; }
      if (!w) {
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = 'Toque aqui para abrir a mensagem no WhatsApp';
        out.appendChild(a);
      }
    });
  }
})();
