import React from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import './design.css';
import App from './App.jsx';
import ExplainPage from './components/ExplainPage.jsx';
import { LangProvider } from './i18n/index.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      {window.location.pathname.replace(/\/+$/, '') === '/explica' ? <ExplainPage /> : <App />}
    </LangProvider>
  </React.StrictMode>
);
