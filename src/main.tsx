import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { auth } from './lib/firebase';

const params = new URLSearchParams(window.location.search);
if (import.meta.env.DEV && params.get('reset') === '1') {
  localStorage.clear();
  auth.signOut().finally(() => {
    window.location.replace('/#register');
  });
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
