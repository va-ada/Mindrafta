/*
-- This is the entry point for the React application.
-- It renders the main router component into the DOM.
-- No major changes needed here.
*/
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import AppRouter from './routes'; // Changed to import the router component
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <AppRouter />
  </React.StrictMode>
);

reportWebVitals();