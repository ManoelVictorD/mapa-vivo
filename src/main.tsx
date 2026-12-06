import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
