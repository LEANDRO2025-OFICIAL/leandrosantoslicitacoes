(function () {
  try { var t = localStorage.getItem('ls-tema'); if (t === 'claro' || t === 'escuro') document.documentElement.setAttribute('data-tema', t); } catch (e) {}
})();
