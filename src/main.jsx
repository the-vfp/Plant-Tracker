import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { seedIfEmpty } from './seed.js';
import { protectStorage, startBackupClock } from './backup.js';
import './styles/global.css';

protectStorage();
startBackupClock();
seedIfEmpty();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
