import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { Theme } from '@carbon/react';
import App from './App';
import { AuthProvider } from './auth/AuthProvider';
import './styles/index.scss';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Elemento #root não encontrado.');
}

createRoot(container).render(
  <StrictMode>
    <Theme theme="white" className="app-theme">
      <HashRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </HashRouter>
    </Theme>
  </StrictMode>
);
