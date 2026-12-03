import React from 'react';
import { createRoot } from 'react-dom/client';
import { ReactApp } from './app/ReactApp';
import { warmAuthenticatedSession } from '@services/api/auth/sessionWarmup';
import '@shared/styles/globals.css';

const root = document.getElementById('root');
if (!root) throw new Error('Application root was not found');

void warmAuthenticatedSession();
void import('@services/api/overview/overviewApi')
  .then(({ getOverview }) => getOverview())
  .catch(() => undefined);

createRoot(root).render(
  <React.StrictMode>
    <ReactApp />
  </React.StrictMode>
);
