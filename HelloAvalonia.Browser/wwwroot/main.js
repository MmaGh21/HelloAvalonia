import { dotnet } from './_framework/dotnet.js';

const startTime = performance.now();
const progressText = document.getElementById('progress-text');
const splashEl = document.getElementById('avalonia-splash');
const timerEl = document.getElementById('load-timer');

window.addEventListener('error', (e) => {
    if (progressText) progressText.textContent = `Error: ${e.message}`;
});
window.addEventListener('unhandledrejection', (e) => {
    if (progressText) progressText.textContent = `Error: ${e.reason}`;
});

if (splashEl && timerEl) {
    const observer = new MutationObserver(() => {
        if (splashEl.classList.contains('splash-close')) {
            const seconds = ((performance.now() - startTime) / 1000).toFixed(2);
            timerEl.textContent = `Loaded in ${seconds}s`;
            observer.disconnect();
        }
    });
    observer.observe(splashEl, { attributes: true, attributeFilter: ['class'] });
}

if (progressText) progressText.textContent = 'Downloading & starting runtime...';

const dotnetRuntime = await dotnet
    .withDiagnosticTracing(false)
    .withApplicationArgumentsFromQuery()
    .create();

if (progressText) progressText.textContent = 'Rendering UI...';

const config = dotnetRuntime.getConfig();
await dotnetRuntime.runMain(config.mainAssemblyName, [globalThis.location.href]);
