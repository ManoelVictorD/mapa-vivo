import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Silencia os diagnósticos internos do luma.gl (A39 — console silencioso).
// O HexagonLayer do mapa compila os módulos de shader gouraudMaterial e
// lighting do luma.gl 9.4.2, que emitem 4 mensagens no console durante a
// renderização NORMAL ("WebGL uniform block reflection failed..." e
// "layout for attribute ... not present in buffer layout"). Verificado em
// 09/12/2026: as mensagens vêm da biblioteca (somem se a camada é oculta,
// voltam com material:false, ocorrem sob SwiftShader E llvmpipe, e o app
// renderiza corretamente); não há correção no código do app nem upgrade
// disponível (9.4.2 é a última). O nível -1 desliga só o logger do luma.gl
// — erros do app, de rede e do deck.gl continuam aparecendo normalmente —
// e o job de console do CI continua conferindo a renderização real.
import { log as lumaLog } from '@luma.gl/core';
import App from './App';
// Inter auto-hospedada (@fontsource): antes vinha do Google Fonts via CDN
// (sem SRI possível — o CSS do Google varia por navegador). Mesma família
// e mesmos pesos usados no CSS (400/500/600/700/800); nada muda no visual.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './index.css';

lumaLog.setLevel(-1);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
