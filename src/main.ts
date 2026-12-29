/**
 * Citadel Tide — Application Entry Point
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import './ui/styles.css';
import { CitadelApp } from './ui/app';

const mount = document.getElementById('canvas-mount')!;
const overlay = document.getElementById('world-overlay')!;
const uiRoot = document.getElementById('ui-root')!;

const app = new CitadelApp(mount, overlay, uiRoot);

window.addEventListener('beforeunload', () => app.dispose());
