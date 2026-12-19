// Frame-buster (baseline A7/A127): o GitHub Pages nao permite header
// CSP, entao a protecao contra framing e este script, e nao a diretiva
// frame-ancestors na meta CSP (que o navegador ignora e denuncia no
// console). Roda como script classico no head, antes da renderizacao.
// Silencioso por construcao: nada e escrito no console.
(function () {
  'use strict';
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location;
    }
  } catch (e) {
    try {
      window.self.location = window.self.location.href;
    } catch (e2) {
      // Sem saida segura: o conteudo fica no frame, mas nada vaza.
    }
  }
})();
