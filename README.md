<img width="1280" height="320" alt="bannerJD" src="https://github.com/user-attachments/assets/47be0080-daeb-4344-8d78-0f3f47022476" />

---
<p align="center">
  <img src="https://img.shields.io/github/v/release/NikoWorks175/OpenJD-Studio" />
  <img src="https://img.shields.io/github/license/NikoWorks175/OpenJD-Studio?logo=apache&logoColor=white" />
  <img src="https://img.shields.io/badge/Electron-45.7.0-47848F?logo=electron&logoColor=white" />
</p>

---

OpenJD Studio is a desktop application for browsing and inspecting Java archives. It supports common Java archive formats and provides tools for viewing, editing and examining files contained within them.

## Features

- Open JAR, ZIP, WAR, EAR and JMOD archives.
- Browse archive contents through a directory tree.
- Search for entries within an archive.
- View and edit text files.
- Syntax highlighting through Monaco Editor.
- Preview images and PDF documents.
- Preview audio and video files.
- Inspect binary data in hexadecimal and ASCII formats.
- Open multiple files in tabs.
- View file information and metadata.
- Save changes and export files.
- Dark and light themes.

## Supported Platforms

OpenJD Studio provides packages for the following platforms:

| Platform | Package formats |
| --- | --- |
| macOS | DMG, ZIP |
| Windows | NSIS installer |
| Linux | AppImage, DEB |

Downloads are available from [GitHub Releases](https://github.com/NikoWorks175/OpenJD-Studio/releases).

> [!NOTE]
> Available package formats may vary depending on the release and target platform.

## Requirements

To run the application from source:

- Node.js (LTS)
- npm

To build platform packages, additional platform-specific dependencies may be required by Electron Builder.

## Development

### Clone the repository

```bash
git clone https://github.com/NikoWorks175/OpenJD-Studio.git
cd OpenJD-Studio
```

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

### Build the application

```bash
npm run build
```

### Package the application

```bash
npm run dist
```

Generated packages are written to the `release/` directory.

> [!TIP]
> Use `npm run dev` during development. It starts the Vite development server and launches the Electron application.

## Building

OpenJD Studio uses Electron Builder to package the application.

The `dist` script builds the application for the current host platform. Cross-platform builds are configured through GitHub Actions.

> [!WARNING]
> Building for another operating system may require a compatible build environment. Some targets also require additional tools, signing certificates or platform-specific dependencies.

## Automatic Updates

OpenJD Studio uses `electron-updater` with GitHub Releases. Electron Builder creates a separate update manifest for each platform:

| Platform | Update manifest |
| --- | --- |
| Windows | `latest.yml` |
| Linux | `latest-linux.yml` |
| macOS | `latest-mac.yml` |

These filenames are different by design. All three can exist as assets in the same GitHub Release; do not rename them or replace them with one shared filename.

The release must be published before installed applications can discover it. Draft releases are used while builds are being assembled and are not visible to the updater.

macOS builds are intentionally unsigned. Because Squirrel.Mac requires a signed app, OpenJD Studio uses a separate manual update flow on macOS: it checks the latest published GitHub Release, detects a newer Apple Silicon DMG, and offers to open its download URL. The user then quits the app and replaces it from the downloaded DMG. Windows and Linux continue to use `electron-updater` for automatic installation.

## Release Workflow

Windows and Linux are built by their own GitHub Actions workflows. Run **Build Windows** and **Build Linux** separately; there is no combined build step required.

Each workflow uploads its installer/packages and its own update manifest to the draft GitHub Release matching the version in `package.json`.

Build macOS locally on an Apple Silicon Mac:

```bash
git pull
npm ci
gh auth login
npm run release:mac
```

The `release:mac` command checks that the matching draft release already contains `latest.yml` (Windows) and `latest-linux.yml` (Linux). It builds unsigned macOS DMG and ZIP packages without requiring an Apple developer certificate, generates `latest-mac.yml`, and uploads the macOS files to that same draft release.

The three manifests are intentionally different and must remain separate:

- Windows: `latest.yml`
- Linux: `latest-linux.yml`
- macOS: `latest-mac.yml`

The macOS ZIP and `latest-mac.yml` are retained as release assets, but unsigned macOS installations do not use Squirrel.Mac for self-installation. The built-in macOS update check instead offers the published ARM64 DMG for manual replacement. No Apple Developer certificate is required for this workflow.

For a local macOS package without publishing to GitHub, run:

```bash
npm run dist:mac
```

That command creates the DMG and ZIP in `release/`, but does not publish `latest-mac.yml` or upload the files.

After all three platform builds have uploaded their files, publish the draft release manually. The macOS manual update check only sees published releases. Keep the version in `package.json` consistent with the draft tag, for example `26.12.2` and `v26.12.2`.

## Project Structure

```text
OpenJD-Studio/
├── electron/
│   ├── main.cjs
│   └── preload.cjs
├── scripts/
│   └── release-macos.cjs
├── src/
│   ├── renderer.js
│   └── style.css
├── build/
├── dist/
├── release/
├── index.html
├── package.json
└── vite.config.js
```

- `electron/` — Electron main process and preload scripts.
- `scripts/` — Local release automation for macOS.
- `src/` — Application interface and renderer logic.
- `build/` — Application build resources.
- `dist/` — Compiled frontend output.
- `release/` — Generated distribution packages.

> [!NOTE]
> `dist/` and `release/` contain generated files. Changes should normally be made in the source files rather than directly in these directories.

## Dependencies

OpenJD Studio uses the following main dependencies:

| Dependency | Purpose |
| --- | --- |
| Electron | Desktop application runtime |
| Vite | Frontend development and build |
| Monaco Editor | Text editing and syntax highlighting |
| PDF.js | PDF rendering |
| adm-zip | ZIP archive handling |
| electron-updater | Application updates |
| Electron Builder | Application packaging |

## License

OpenJD Studio is licensed under the [Apache License 2.0](LICENSE).

See the `LICENSE` file for the complete license terms.
