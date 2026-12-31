\# Avalonia Project Setup \& GitHub Pages Deployment Handoff

\*\*Date:\*\* December 30, 2026  

\*\*Project:\*\* `HelloAvalonia` (`C:\\Users\\mma21\\Documents\\Projects\\HelloAvalonia`)  

\*\*Environment:\*\* Windows 11 Home, Visual Studio 2026 (v18.0), .NET 10 (`net10.0-browser`)



\---



\## 1. Completed \& Resolved Today

\* \*\*Windows Security \& Previewer Fixed:\*\*

&#x20; \* Identified that Windows 11 \*\*Smart App Control\*\* (`0x800711C7`) was blocking unsigned Avalonia extension DLLs (`AvaloniaUI.Previewer.DesignerSupport.dll`) and causing previewer crash `-532462766`.

&#x20; \* Turned \*\*Off\*\* Smart App Control in \*Windows Security > App \& browser control > Smart App Control settings\* (UEFI Secure Boot was left untouched/enabled).

&#x20; \* Audited PowerShell history and removed the temporary self-signed certificate (`CN=VectraMesh Local Dev`) from `Cert:\\CurrentUser\\My` and `Cert:\\CurrentUser\\Root`.

\* \*\*WebAssembly (`libSkiaSharp`) Runtime Fixed:\*\*

&#x20; \* Diagnosed `System.DllNotFoundException: libSkiaSharp` that kept the browser stuck on the `"Powered by Avalonia"` splash screen.

&#x20; \* Added `<WasmBuildNative>true</WasmBuildNative>` to `HelloAvalonia.Browser.csproj`.

&#x20; \* Installed the `wasm-tools-net10` workload (`dotnet workload restore`).



\---



\## 2. Immediate Verification (Start Here Tomorrow)

1\. \*\*Verify Browser Build \& Render:\*\*

&#x20;  \* If Visual Studio was not yet restarted after installing `wasm-tools-net10`, close it completely, delete `bin` and `obj` inside `HelloAvalonia.Browser`, reopen `HelloAvalonia`, and run \*\*Build > Rebuild Solution\*\*.

&#x20;  \* Launch `HelloAvalonia.Browser` and hard-refresh (`Ctrl + Shift + R`) to confirm `"Welcome to Avalonia!"` renders identically to the Desktop app.



\---



\## 3. Next Goal: Deploy WebAssembly to GitHub Pages



\### Step A: Prepare `HelloAvalonia.Browser` for Subpath Hosting

\* Check `HelloAvalonia.Browser/wwwroot/index.html` to ensure asset references use relative paths (`./main.js`, `./app.css`) rather than root-relative paths (`/main.js`) so GitHub Pages subpath hosting (`https://<username>.github.io/<repo>/`) finds all files.



\### Step B: Configure GitHub Repository

1\. Push `HelloAvalonia` to GitHub.

2\. Go to \*\*Repository > Settings > Pages\*\*.

3\. Under \*\*Build and deployment > Source\*\*, select \*\*GitHub Actions\*\*.



\### Step C: Add `.github/workflows/deploy.yml`

```yaml

name: Deploy Avalonia WASM

on:

&#x20; push:

&#x20;   branches: \[ main ]

&#x20; workflow\_dispatch:



permissions:

&#x20; contents: read

&#x20; pages: write

&#x20; id-token: write



concurrency:

&#x20; group: "pages"

&#x20; cancel-in-progress: false



jobs:

&#x20; build:

&#x20;   runs-on: ubuntu-latest

&#x20;   steps:

&#x20;     - uses: actions/checkout@v4

&#x20;     - uses: actions/setup-dotnet@v4

&#x20;       with:

&#x20;         dotnet-version: '10.0.x'

&#x20;     - name: Install WASM Workload

&#x20;       run: dotnet workload install wasm-tools

&#x20;     - name: Publish Avalonia Browser App

&#x20;       run: dotnet publish HelloAvalonia.Browser -c Release -o out

&#x20;     - name: Add .nojekyll for \_framework folder

&#x20;       run: touch out/wwwroot/.nojekyll

&#x20;     - name: Upload Pages artifact

&#x20;       uses: actions/upload-pages-artifact@v3

&#x20;       with:

&#x20;         path: out/wwwroot



&#x20; deploy:

&#x20;   environment:

&#x20;     name: github-pages

&#x20;     url: \\${{ steps.deployment.outputs.page\_url }}

&#x20;   runs-on: ubuntu-latest

&#x20;   needs: build

&#x20;   steps:

&#x20;     - name: Deploy to GitHub Pages

&#x20;       id: deployment

&#x20;       uses: actions/deploy-pages@v4

```



\---



\## 4. Key Reminders for Ongoing Development

\* \*\*Shared UI:\*\* Put all cross-platform UI views and controls in `MainView.axaml` (inside the shared project). Keep `MainWindow.axaml` strictly for Desktop-only window properties (size, title, icon).

\* \*\*Security Habits:\*\* With Smart App Control off, Microsoft Defender Antivirus and SmartScreen remain active—stick to official SDKs, NuGet, and trusted sources for downloads.



