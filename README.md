<img width="1280" height="320" alt="bannerJD" src="https://github.com/user-attachments/assets/47be0080-daeb-4344-8d78-0f3f47022476" />

---
<p align="center">
  <img src="https://img.shields.io/github/v/release/NikoWorks175/OpenJD-Studio" />
  <img src="https://img.shields.io/github/license/NikoWorks175/OpenJD-Studio?logo=apache&logoColor=white" />
  <img src="https://img.shields.io/badge/Electron-45.7.0-47848F?logo=electron&logoColor=white" />
  <a href="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-windows.yml">
    <img src="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-windows.yml/badge.svg" />
  </a>
  <a href="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-macos.yml">
    <img src="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-macos.yml/badge.svg" />
  </a>
  <a href="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-linux.yml">
    <img src="https://github.com/NikoWorks175/OpenJD-Studio/actions/workflows/build-linux.yml/badge.svg" />
  </a>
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

OpenJD Studio uses `electron-updater` to check for application updates through GitHub Releases.

Electron Builder generates the update metadata and packages required by the updater.

For automatic updates to work, the corresponding GitHub Release must contain the required metadata and distribution files.

> [!NOTE]
> macOS automatic updates require a properly signed application. Unsigned builds are intended primarily for local testing and development.

## Release Workflow

The repository uses GitHub Actions to build application packages.

A release build is triggered by pushing a version tag:

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

The workflow builds the application for the configured platforms and publishes the generated packages to the corresponding GitHub Release.

The workflow uses the repository-provided `GITHUB_TOKEN` for release uploads.

> [!TIP]
> Keep the version in `package.json` consistent with the version tag used for the release.

## Project Structure

```text
OpenJD-Studio/
├── electron/
│   ├── main.cjs
│   └── preload.cjs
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
