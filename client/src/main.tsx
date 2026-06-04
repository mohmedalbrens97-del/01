import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/query-client';
import App from './App';
// Self-hosted variable fonts (free, no external CDN call): Fraunces for the
// editorial display face, Public Sans for body. Imported before index.css so
// the @font-face rules are registered before the theme references them.
import '@fontsource-variable/fraunces';
import '@fontsource-variable/public-sans';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
