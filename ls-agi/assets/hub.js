/* LS AGI Brasil: filtro do catálogo e demonstração da trilha encadeada. Sem rede, sem dependência. */
(function () {
  "use strict";

  /* Filtro por público */
  var botoes = document.querySelectorAll("[data-filtro]");
  var linhas = document.querySelectorAll("[data-publico]");
  botoes.forEach(function (botao) {
    botao.addEventListener("click", function () {
      var alvo = botao.getAttribute("data-filtro");
      botoes.forEach(function (b) { b.setAttribute("aria-pressed", b === botao ? "true" : "false"); });
      linhas.forEach(function (linha) {
        var tem = alvo === "todos" || linha.getAttribute("data-publico").split(" ").indexOf(alvo) !== -1;
        linha.hidden = !tem;
      });
    });
  });

  /* Trilha encadeada por hash (SHA-256 calculado no navegador) */
  var cadeia = document.querySelector("[data-cadeia]");
  if (!cadeia) { return; }
  var veredito = cadeia.querySelector("[data-veredito]");
  var subtle = window.crypto && window.crypto.subtle;
  if (!subtle || !window.TextEncoder) {
    veredito.textContent = cadeia.getAttribute("data-sem-suporte");
    return;
  }
  var elos = Array.prototype.slice.call(cadeia.querySelectorAll("[data-elo]"));
  var campo = cadeia.querySelector("input");
  var restaurar = cadeia.querySelector("[data-restaurar]");
  var original = campo.value;
  var gravados = [];
  var vez = 0;

  function sha256(texto) {
    return subtle.digest("SHA-256", new TextEncoder().encode(texto)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }
  function conteudo(elo) {
    var valor = elo.contains(campo) ? campo.value.trim() : "";
    return [elo.getAttribute("data-elo"), elo.getAttribute("data-quando"), elo.getAttribute("data-ator"), elo.getAttribute("data-acao"), valor].join("|");
  }
  function curto(h) { return h.slice(0, 16); }

  /* Calcula a cadeia inteira a partir do conteúdo atual. */
  function calcular() {
    var anterior = "0".repeat(64);
    var saida = [];
    return elos.reduce(function (fila, elo) {
      return fila.then(function () {
        return sha256(anterior + "|" + conteudo(elo)).then(function (h) {
          saida.push({ anterior: anterior, hash: h });
          anterior = h;
        });
      });
    }, Promise.resolve()).then(function () { return saida; });
  }

  function pintar(atuais) {
    var primeiro = -1;
    elos.forEach(function (elo, i) {
      var mudou = atuais[i].hash !== gravados[i].hash;
      if (mudou && primeiro === -1) { primeiro = i; }
      elo.classList.toggle("quebrado", mudou);
      elo.querySelector("[data-anterior]").textContent = curto(gravados[i].anterior);
      elo.querySelector("[data-hash]").textContent = curto(gravados[i].hash);
      var aviso = elo.querySelector("[data-aviso]");
      aviso.textContent = !mudou ? "" : (i === primeiro ? cadeia.getAttribute("data-msg-alterado") : cadeia.getAttribute("data-msg-anterior")) + " " + curto(atuais[i].hash);
    });
    var ok = primeiro === -1;
    veredito.classList.toggle("ruim", !ok);
    veredito.textContent = ok
      ? cadeia.getAttribute("data-msg-integra")
      : cadeia.getAttribute("data-msg-quebrada").replace("{n}", String(primeiro + 1));
    restaurar.hidden = ok;
  }

  function conferir() {
    var minha = ++vez;
    calcular().then(function (atuais) { if (minha === vez) { pintar(atuais); } });
  }

  calcular().then(function (inicial) {
    gravados = inicial;
    pintar(inicial);
    campo.addEventListener("input", conferir);
    restaurar.addEventListener("click", function () {
      campo.value = original;
      conferir();
      campo.focus();
    });
  });
})();
