import React from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles.css';
import './design.css';
import App from './App.jsx';
import ExplainPage from './components/ExplainPage.jsx';
import StatusPage from './components/StatusPage.jsx';
import DemoBar, { demoActive } from './components/DemoBar.jsx';
import { LangProvider } from './i18n/index.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      {{ '/explica': <ExplainPage />, '/estado': <StatusPage /> }[window.location.pathname.replace(/\/+$/, '')] ?? <App />}
      {demoActive() && <DemoBar />}
    </LangProvider>
  </React.StrictMode>
);
