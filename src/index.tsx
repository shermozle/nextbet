import './nextbet/style.css';
import { createRoot } from 'react-dom/client';
import { initAnalytics } from './nextbet/analytics';
import { NextbetApp } from './nextbet/NextbetApp';
initAnalytics();
const root = document.getElementById('root');
if (!root) throw new Error('Root missing');
createRoot(root).render(<NextbetApp />);
