&#x20;\<img width="1280" height="320" alt="bannerJD" src="[https://github.com/user-attachments/assets/47be0080-daeb-4344-8d78-0f3f47022476](https://github.com/user-attachments/assets/47be0080-daeb-4344-8d78-0f3f47022476)" />

---

\<p align="center">   \<img src="[https://img.shields.io/github/v/release/NikoWorks175/OpenJD-Studio](https://img.shields.io/github/v/release/NikoWorks175/OpenJD-Studio)" />   \<img src="[https://img.shields.io/github/license/NikoWorks175/OpenJD-Studio?logo=apache&logoColor=white](https://img.shields.io/github/license/NikoWorks175/OpenJD-Studio?logo=apache\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Electron-45.7.0-47848F?logo=electron&logoColor=white](https://img.shields.io/badge/Electron-45.7.0-47848F?logo=electron\&logoColor=white)" /> \</p>

---

OpenJD Studio is a desktop application for exploring, inspecting and analyzing Java archives.

It provides a unified interface for browsing archive contents, examining file metadata, viewing resources and inspecting supported file formats. Java class files can also be decompiled into readable source code, making it easier to examine compiled Java applications and libraries.

OpenJD Studio is designed to bring archive browsing and file inspection together in a single desktop application.

**Files are read-only:** OpenJD Studio allows users to view and inspect archive contents, but does not support modifying files.

## Features

### Archive Management

- Open JAR, ZIP, WAR, EAR and JMOD archives.
- Browse archive contents through a directory tree.
- Search for files and entries within archives.
- Open multiple files in separate tabs.
- View file information and metadata.
- Export files from archives.

### File Inspection

- View supported text files.
- Syntax highlighting powered by Monaco Editor.
- Decompile Java `.class` files into readable Java source code.
- Preview images and PDF documents.
- Preview supported audio and video files.
- Inspect binary data in hexadecimal and ASCII formats.

### Interface

- Dark and light themes.
- Tab-based file navigation.
- Integrated file preview.
- Dedicated views for different file types.

## Documentation

The OpenJD Studio documentation is currently being prepared.

A project Wiki is planned to provide detailed information about the application's features, usage, supported formats and development workflow.

In the meantime, the README and the project's source code provide the primary references for understanding and working with OpenJD Studio.

> [!WARNING]
> The Wiki is currently under development and is expected to be released within the next 5 to 6 months. This timeframe is an estimate and may change.

## Supported Platforms

OpenJD Studio provides downloadable packages for the following platforms:

| Platform | Available packages |
| -------- | ------------------ |
| macOS    | DMG, ZIP           |
| Windows  | NSIS installer     |
| Linux    | AppImage, DEB      |

All available downloads are published through [GitHub Releases](https://github.com/NikoWorks175/OpenJD-Studio/releases).

Package availability may vary between releases.

## Requirements

To run OpenJD Studio from source, you need:

- Node.js (LTS)
- npm

Additional platform-specific dependencies may be required when building distributable packages.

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

### Start the development environment

```bash
npm run dev
```

This starts the Vite development server and launches the Electron application.

### Build the application

```bash
npm run build
```

This compiles the application for distribution.

### Package the application

```bash
npm run dist
```

The generated packages are written to the `release/` directory.

## Building and Distribution

OpenJD Studio uses Electron Builder to package the application for different operating systems.

Platform builds are handled separately:

- **Windows:** built through the Windows GitHub Actions workflow.
- **Linux:** built through the Linux GitHub Actions workflow.
- **macOS:** built locally on an Apple Silicon Mac.

Cross-platform builds may require a compatible build environment and additional platform-specific dependencies.

### macOS

To create a local macOS build:

```bash
npm run dist:mac
```

This generates the DMG and ZIP packages in `release/`. It does not upload files to GitHub.

To build and upload the macOS packages to an existing draft release:

```bash
gh auth login
npm run release:mac
```

The release script expects the matching draft release to already contain the Windows and Linux update manifests.

macOS packages are intentionally unsigned and do not require an Apple Developer certificate.

## Application Updates

OpenJD Studio uses different update mechanisms depending on the operating system.

### Windows and Linux

Windows and Linux use `electron-updater` to check for, download and install application updates through GitHub Releases.

Each platform has its own update manifest:

| Platform | Update manifest    |
| -------- | ------------------ |
| Windows  | `latest.yml`       |
| Linux    | `latest-linux.yml` |

### macOS

macOS uses a separate manual update process because the distributed application is unsigned.

The application checks the latest published GitHub Release, compares its version with the installed version and offers to open the download page for the newer Apple Silicon DMG.

The user must quit OpenJD Studio and replace the existing application with the downloaded version.

The `latest-mac.yml` manifest and ZIP package are retained as release assets, but they are not used for automatic installation of unsigned macOS builds.

## Release Workflow

The release process uses a draft GitHub Release to collect packages from all supported platforms before publication.

### 1. Prepare the release

Update the version in `package.json` and create a matching draft GitHub Release.

For example:

- Application version: `26.12.2`
- Release tag: `v26.12.2`

The version and release tag must match.

### 2. Build Windows and Linux

Run the two GitHub Actions workflows separately:

- `Build Windows`
- `Build Linux`

Each workflow builds its platform packages and uploads the corresponding update manifest and distribution files to the matching draft release.

### 3. Build macOS

On an Apple Silicon Mac, run:

```bash
git pull
npm ci
gh auth login
npm run release:mac
```

The script verifies that the draft release contains the Windows and Linux manifests, builds the macOS DMG and ZIP packages, generates `latest-mac.yml` and uploads the resulting files.

### 4. Publish the release

After all platform builds have completed successfully, publish the draft release manually.

The release must be published before installed applications can discover it through the update system.

Keep all three update manifests in the same release:

- Windows: `latest.yml`
- Linux: `latest-linux.yml`
- macOS: `latest-mac.yml`

These filenames are platform-specific and must not be renamed or merged.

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

| Directory   | Description                                |
| ----------- | ------------------------------------------ |
| `electron/` | Electron main process and preload scripts. |
| `scripts/`  | Release automation scripts.                |
| `src/`      | Application interface and renderer logic.  |
| `build/`    | Application build resources.               |
| `dist/`     | Compiled frontend output.                  |
| `release/`  | Generated distribution packages.           |

The `dist/` and `release/` directories contain generated files. Development changes should normally be made in the source files.

## Dependencies

The application is built using the following main technologies:

| Dependency       | Purpose                                 |
| ---------------- | --------------------------------------- |
| Electron         | Desktop application runtime.            |
| Vite             | Frontend development and build system.  |
| Monaco Editor    | Text viewing and syntax highlighting.   |
| Vineflower       | Java class decompilation.               |
| PDF.js           | PDF document rendering.                 |
| adm-zip          | ZIP archive handling.                   |
| electron-updater | Windows and Linux application updates.  |
| Electron Builder | Application packaging and distribution. |

## License

OpenJD Studio is distributed under the [Apache License 2.0](LICENSE).

See the `LICENSE` file for the complete license terms.
