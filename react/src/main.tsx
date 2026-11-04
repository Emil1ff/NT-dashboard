import React from 'react';
import { createRoot } from 'react-dom/client';
import { ReactApp } from './app/ReactApp';
import '@shared/styles/globals.css';

const root = document.getElementById('root');
if (!root) throw new Error('Application root was not found');

createRoot(root).render(
  <React.StrictMode>
    <ReactApp />
  </React.StrictMode>
);
