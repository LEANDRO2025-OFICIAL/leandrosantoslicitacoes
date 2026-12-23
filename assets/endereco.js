/* Tira da barra de endereço os parâmetros de rastreio; os outros parâmetros e o # ficam. */
(function () {
  'use strict';
  var u = new URL(location.href), antes = u.href;
  Array.from(u.searchParams.keys()).forEach(function (k) {
    if (/^(utm_.*|fbclid|gclid|igsh|igshid)$/i.test(k)) u.searchParams.delete(k);
  });
  if (u.href !== antes) history.replaceState(history.state, '', u.href);
})();
