import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { LazyMotion } from 'motion/react';
import App from './App.jsx';
import './index.css';

const loadMotionFeatures = () => import('./lib/motionFeatures.js').then((mod) => mod.default);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LazyMotion features={loadMotionFeatures}>
        <App />
      </LazyMotion>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#11131c', color: '#e2e8f0', border: '1px solid rgb(255 255 255 / 0.1)', borderRadius: '14px', fontSize: '14px' },
          success: { iconTheme: { primary: '#2dd4a7', secondary: '#11131c' } },
        }}
      />
    </BrowserRouter>
  </StrictMode>,
);
