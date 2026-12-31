# Deploying an Avalonia (.NET 10) WebAssembly App to GitHub Pages

This guide documents the complete setup used to publish `HelloAvalonia.Browser` to GitHub Pages (`https://github.io`).

---

## 1. Repository & Project Preparation

### A. `.gitignore` Configuration
Ensure build artifacts, Visual Studio caches, and generated WebAssembly bundles are excluded from source control:
* Ignore `bin/`, `obj/`, `.vs/`, and `out/`
* Ignore generated WebAssembly outputs (`**/wwwroot/_framework/`, `**/wwwroot/dotnet.*.js`, `**/wwwroot/dotnet.*.wasm`) while keeping source assets (`index.html`, `app.css`, `main.js`)

### B. `HelloAvalonia.Browser.csproj` Settings
Ensure native WebAssembly linking (required for `libSkiaSharp`) and optional Ahead-of-Time (AOT) compilation are configured in `<PropertyGroup>`:

```xml
<PropertyGroup>
  <RootNamespace>HelloAvalonia</RootNamespace>
  <TargetFramework>net10.0-browser</TargetFramework>
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  <Nullable>enable</Nullable>
  <OverrideHtmlAssetPlaceholders>true</OverrideHtmlAssetPlaceholders>
  <WasmBuildNative>true</WasmBuildNative>
  <RunAOTCompilation>true</RunAOTCompilation>
</PropertyGroup>
```

### C. Relative Paths in `wwwroot/index.html`
Because GitHub Pages hosts project sites under a subpath (`/HelloAvalonia/`), all asset paths in `index.html` must be relative (no leading `/`):
* `<link rel="stylesheet" href="./app.css" />`
* `<script type='module' src="main#[.{fingerprint}].js"></script>` (automatically resolved with relative paths during `dotnet publish`)

---

## 2. GitHub Repository Settings

1. **Public Visibility:** On a free GitHub account, set the repository visibility to **Public** (*Settings > General > Danger Zone > Change repository visibility*).
2. **Enable GitHub Actions as Pages Source:**
   * Go to **Settings > Pages** (*Code and automation*).
   * Under **Build and deployment > Source**, select **GitHub Actions**.

---

## 3. GitHub Actions Workflow (`.github/workflows/deploy.yml`)

Create `.github/workflows/deploy.yml` in the root of the repository:

```yaml
name: Deploy Avalonia WASM
on:
  push:
    branches: [ main ]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-dotnet@v5
        with:
          dotnet-version: '10.0.x'
      - name: Restore WASM Workload for .NET 10
        run: dotnet workload restore HelloAvalonia.Browser/HelloAvalonia.Browser.csproj
      - name: Publish Avalonia Browser App
        run: dotnet publish HelloAvalonia.Browser -c Release -o out
      - name: Add .nojekyll for _framework folder
        run: touch out/wwwroot/.nojekyll
      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: out/wwwroot

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

### Key Details in This Workflow
* **`dotnet workload restore HelloAvalonia.Browser/HelloAvalonia.Browser.csproj`:** Ensures the exact `wasm-tools-net10` workload is installed even when newer SDKs (.NET 11) exist on the GitHub runner.
* **`touch out/wwwroot/.nojekyll`:** Prevents GitHub Pages' default Jekyll processor from ignoring the `_framework` folder (which starts with an underscore).

---

## 4. Verification & Diagnostics

* **Live URL:** Found under **Settings > Pages**, in the **Actions** run summary under the `deploy` job, or in the right-hand **Deployments** sidebar on the main **Code** page.
* **Gzip Compression:** GitHub Pages automatically serves `.wasm` and `.js` files with `content-encoding: gzip` (verifiable in Chrome DevTools `F12` > **Network** > filter by `.wasm` > **Headers**).
* **Expected DevTools Console Notices:**
  * `WebGL: INVALID_ENUM: getParameter: invalid parameter name, WEBGL_debug_renderer_info not enabled` — Normal SkiaSharp GPU capability check; safe to ignore.
  * `GET .../favicon.ico 404` — Harmless domain-root browser request; fixable by adding `<link rel="icon" href="./favicon.ico" />` in `index.html`.
