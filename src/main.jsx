import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { I18nProvider } from './i18n';
import './styles/app.css';

function getDefaultLang() {
  if (window.api?.getLocale instanceof Function) return 'en';
  return navigator.language?.startsWith('tr') ? 'tr' : 'en';
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider defaultLang={getDefaultLang()}>
      <App />
    </I18nProvider>
  </React.StrictMode>
);
