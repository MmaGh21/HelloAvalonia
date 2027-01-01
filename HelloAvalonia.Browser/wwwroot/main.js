const startTime = performance.now();

// Watch for Avalonia hiding the splash screen (first frame rendered)
const splashEl = document.getElementById('avalonia-splash');
const timerEl = document.getElementById('load-timer');

if (splashEl && timerEl) {
    const observer = new MutationObserver(() => {
        if (splashEl.classList.contains('splash-close')) {
            const seconds = ((performance.now() - startTime) / 1000).toFixed(2);
            timerEl.textContent = `Loaded in ${seconds}s`;
            console.log(`[Startup] Total load time: ${seconds}s`);
            observer.disconnect();
        }
    });
    observer.observe(splashEl, { attributes: true, attributeFilter: ['class'] });
}



import { dotnet } from './_framework/dotnet.js';

const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

if (typeof window === 'undefined') {
    throw new Error('Expected to be running in a browser');
}

let bytesLoaded = 0;
let bytesTotal = 0;
let maxPercent = 0;

function updateProgress(isFinished = false) {
    if (!progressBar) return;

    let percent = isFinished
        ? 100
        : bytesTotal > 0
            ? Math.min(95, Math.round((bytesLoaded / bytesTotal) * 95))
            : 0;

    // Never allow the progress bar to jump backward when a new asset batch starts
    if (percent > maxPercent) {
        maxPercent = percent;
        progressBar.style.width = `${maxPercent}%`;
        if (progressText) {
            progressText.textContent = isFinished
                ? 'Starting app...'
                : `Loading (${maxPercent}%)...`;
        }
    }
}

const dotnetRuntime = await dotnet
    .withDiagnosticTracing(false)
    .withApplicationArgumentsFromQuery()
    .withResourceLoader((type, name, defaultUri, integrity) => {
        if (type === 'dotnetjs') {
            return null;
        }

        return fetch(defaultUri, {
            integrity,
            cache: 'force-cache' }).then(response => {
            const contentLength = Number(response.headers.get('content-length')) || 0;
            bytesTotal += contentLength;

            if (!response.body || contentLength === 0) {
                return response;
            }

            const reader = response.body.getReader();
            const stream = new ReadableStream({
                async start(controller) {
                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        bytesLoaded += value.byteLength;
                        updateProgress(false);
                        controller.enqueue(value);
                    }
                    controller.close();
                }
            });

            return new Response(stream, {
                status: response.status,
                statusText: response.statusText,
                headers: response.headers
            });
        });
    })
    .create();

// Lock bar at 100% once all resources are downloaded and compiled
updateProgress(true);

const config = dotnetRuntime.getConfig();
await dotnetRuntime.runMain(config.mainAssemblyName, [globalThis.location.href]);
