import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppProvider } from './context';
import './styles.css';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const app = (
  <BrowserRouter>
    <AppProvider>
      <App />
    </AppProvider>
  </BrowserRouter>
);

createRoot(document.getElementById('root')).render(
  publishableKey
    ? <ClerkProvider publishableKey={publishableKey}>{app}</ClerkProvider>
    : app,
);
