'use strict';

const {
    app,
    BrowserWindow,
    Menu,
    dialog,
    ipcMain,
    protocol,
    net
} = require('electron');

const path = require('node:path');
const fs = require('node:fs/promises');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const AdmZip = require('adm-zip');
const { autoUpdater } = require('electron-updater');

const APP_VERSION = app.getVersion();
const MAX_FILE_SIZE = 128 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 60000;

let mainWindow = null;

app.setName('OpenJD Studio');

protocol.registerSchemesAsPrivileged([
    {
        scheme: 'openjd',
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            corsEnabled: true,
            stream: true
        }
    }
]);

function assertTrusted(event) {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
        throw new Error('Untrusted IPC request.');
    }
}

function toTransferableBytes(buffer) {
    return new Uint8Array(
        buffer.buffer.slice(
            buffer.byteOffset,
            buffer.byteOffset + buffer.byteLength
        )
    );
}

async function archiveInformation(filePath) {
    const absolutePath = path.resolve(filePath);
    const stat = await fs.stat(absolutePath);

    if (!stat.isFile()) {
        throw new Error('The selected archive is not a file.');
    }

    const zip = new AdmZip(absolutePath);
    const allEntries = zip.getEntries();

    if (allEntries.length > MAX_ARCHIVE_ENTRIES) {
        throw new Error(
            `Archive contains too many entries (maximum ${MAX_ARCHIVE_ENTRIES}).`
        );
    }

    const entries = allEntries.map(entry => {
        const normalized = entry.entryName.replace(/\\/g, '/');

        return {
            name: normalized.split('/').filter(Boolean).pop() || normalized,
            path: normalized,
            directory: Boolean(entry.isDirectory),
            size: Number(entry.header?.size || 0)
        };
    });

    return {
        archive: {
            path: absolutePath,
            name: path.basename(absolutePath),
            size: stat.size
        },
        entries
    };
}

function sendMenuAction(action) {
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('menu:action', action);
    }
}

function buildApplicationMenu() {
    const template = [];

    if (process.platform === 'darwin') {
        template.push({
            label: app.name,
            submenu: [
                { role: 'about' },
                { type: 'separator' },
                { role: 'hide' },
                { role: 'hideOthers' },
                { role: 'unhide' },
                { type: 'separator' },
                { role: 'quit' }
            ]
        });
    }

    template.push(
        {
            label: 'File',
            submenu: [
                {
                    label: 'Open File...',
                    accelerator: 'CmdOrCtrl+O',
                    click: () => sendMenuAction('open-file')
                },
                {
                    label: 'Open Archive...',
                    accelerator: 'CmdOrCtrl+Shift+O',
                    click: () => sendMenuAction('open-archive')
                },
                { type: 'separator' },
                {
                    label: 'Save',
                    accelerator: 'CmdOrCtrl+S',
                    click: () => sendMenuAction('save')
                },
                {
                    label: 'Save As...',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click: () => sendMenuAction('save-as')
                },
                { type: 'separator' },
                {
                    label: 'Close Tab',
                    accelerator: 'CmdOrCtrl+W',
                    click: () => sendMenuAction('close-tab')
                },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                { role: 'selectAll' }
            ]
        },
        {
            label: 'View',
            submenu: [
                {
                    label: 'Toggle Theme',
                    accelerator: 'CmdOrCtrl+K, CmdOrCtrl+T',
                    click: () => sendMenuAction('toggle-theme')
                },
                {
                    label: 'Toggle Details Panel',
                    accelerator: 'CmdOrCtrl+J',
                    click: () => sendMenuAction('toggle-details')
                },
                { type: 'separator' },
                { role: 'reload' },
                { role: 'toggleDevTools' }
            ]
        },
        {
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'close' }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About OpenJD Studio',
                    click: () => sendMenuAction('about')
                }
            ]
        }
    );

    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerProductionProtocol() {
    const root = path.resolve(__dirname, '..', 'dist');

    protocol.handle('openjd', async request => {
        const pathname = decodeURIComponent(
            new URL(request.url).pathname
        );

        const relative = pathname.replace(/^\/+/, '') || 'index.html';
        const target = path.resolve(root, relative);

        if (
            target !== root &&
            !target.startsWith(root + path.sep)
        ) {
            return new Response('Not found', { status: 404 });
        }

        try {
            return await net.fetch(pathToFileURL(target).toString());
        } catch {
            return new Response('Not found', { status: 404 });
        }
    });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1500,
        height: 940,
        minWidth: 1050,
        minHeight: 680,
        title: `OpenJD Studio ${APP_VERSION}`,
        backgroundColor: '#1e2127',
        show: false,
        autoHideMenuBar: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true
        }
    });

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.webContents.setWindowOpenHandler(() => ({
        action: 'deny'
    }));

    mainWindow.webContents.on('will-navigate', event => {
        const url = event.url;

        const allowed =
            url.startsWith('openjd://app/') ||
            url.startsWith('http://127.0.0.1:5173/');

        if (!allowed) {
            event.preventDefault();
        }
    });

    if (process.argv.includes('--dev')) {
        mainWindow.loadURL('http://127.0.0.1:5173');
    } else {
        mainWindow.loadURL('openjd://app/index.html');
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

ipcMain.handle('dialog:open-file', async event => {
    assertTrusted(event);

    const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Open File',
        properties: ['openFile']
    });

    if (result.canceled || !result.filePaths.length) {
        return null;
    }

    const filePath = path.resolve(result.filePaths[0]);
    const stat = await fs.stat(filePath);

    return {
        path: filePath,
        name: path.basename(filePath),
        size: stat.size
    };
});

ipcMain.handle('dialog:open-archive', async event => {
    assertTrusted(event);

    const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Open Archive',
        properties: ['openFile'],
        filters: [
            {
                name: 'Java Archives',
                extensions: ['jar', 'zip', 'war', 'ear', 'jmod']
            },
            {
                name: 'All Files',
                extensions: ['*']
            }
        ]
    });

    if (result.canceled || !result.filePaths.length) {
        return null;
    }

    return archiveInformation(result.filePaths[0]);
});

ipcMain.handle('archive:open-path', async (event, filePath) => {
    assertTrusted(event);

    if (typeof filePath !== 'string') {
        throw new Error('Invalid archive path.');
    }

    return archiveInformation(filePath);
});

ipcMain.handle('file:read', async (event, filePath) => {
    assertTrusted(event);

    if (typeof filePath !== 'string') {
        throw new Error('Invalid file path.');
    }

    const absolutePath = path.resolve(filePath);
    const stat = await fs.stat(absolutePath);

    if (!stat.isFile()) {
        throw new Error('The selected path is not a file.');
    }

    if (stat.size > MAX_FILE_SIZE) {
        throw new Error('File exceeds the 128 MB preview limit.');
    }

    const buffer = await fs.readFile(absolutePath);

    return {
        data: toTransferableBytes(buffer),
        name: path.basename(absolutePath),
        size: stat.size
    };
});

ipcMain.handle('archive:read-entry', async (event, payload) => {
    assertTrusted(event);

    if (
        !payload ||
        typeof payload.archivePath !== 'string' ||
        typeof payload.entryPath !== 'string'
    ) {
        throw new Error('Invalid archive entry request.');
    }

    const entryPath = payload.entryPath.replace(/\\/g, '/');

    if (
        entryPath.startsWith('/') ||
        entryPath.split('/').includes('..')
    ) {
        throw new Error('Invalid archive entry path.');
    }

    const zip = new AdmZip(path.resolve(payload.archivePath));
    const entry = zip.getEntry(entryPath);

    if (!entry || entry.isDirectory) {
        throw new Error('Archive entry not found.');
    }

    const expectedSize = Number(entry.header?.size || 0);

    if (expectedSize > MAX_FILE_SIZE) {
        throw new Error('Archive entry exceeds the 128 MB preview limit.');
    }

    const buffer = entry.getData();

    if (buffer.length > MAX_FILE_SIZE) {
        throw new Error('Archive entry exceeds the preview limit.');
    }

    return {
        data: toTransferableBytes(buffer),
        name: path.basename(entryPath),
        size: buffer.length
    };
});

ipcMain.handle('dialog:save-as', async (event, defaultName) => {
    assertTrusted(event);

    const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Save File As',
        defaultPath: typeof defaultName === 'string'
            ? path.basename(defaultName)
            : 'untitled.txt'
    });

    if (result.canceled || !result.filePath) {
        return null;
    }

    return result.filePath;
});

ipcMain.handle('file:save', async (event, payload) => {
    assertTrusted(event);

    if (
        !payload ||
        typeof payload.filePath !== 'string' ||
        typeof payload.content !== 'string'
    ) {
        throw new Error('Invalid save request.');
    }

    if (payload.content.length > MAX_FILE_SIZE) {
        throw new Error('Text is too large to save.');
    }

    const absolutePath = path.resolve(payload.filePath);

    await fs.writeFile(
        absolutePath,
        payload.content,
        'utf8'
    );

    return {
        path: absolutePath,
        name: path.basename(absolutePath)
    };
});



function hasValidMacUpdateSignature() {
    if (process.platform !== 'darwin') {
        return true;
    }

    const result = spawnSync(
        'codesign',
        ['-dv', '--verbose=4', process.execPath],
        { encoding: 'utf8' }
    );

    const signatureInfo = `${result.stdout || ''}\n${result.stderr || ''}`;

    return result.status === 0 &&
        /Authority=Developer ID Application:/.test(signatureInfo) &&
        /TeamIdentifier=[A-Z0-9]+/.test(signatureInfo);
}

function initializeAutoUpdater() {
    if (!app.isPackaged || process.argv.includes('--dev')) {
        return;
    }

    if (!hasValidMacUpdateSignature()) {
        console.warn(
            '[OpenJD Updater] Automatic updates are disabled because this macOS app ' +
            'is not signed with a Developer ID Application certificate.'
        );
        return;
    }

    // electron-updater selects the platform manifest automatically:
    // latest.yml (Windows), latest-linux.yml (Linux), latest-mac.yml (macOS).
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.allowDowngrade = false;

    autoUpdater.on('checking-for-update', () => {
        console.info(`[OpenJD Updater] Checking for updates (current: ${APP_VERSION}).`);
    });

    autoUpdater.on('update-available', info => {
        console.info(`[OpenJD Updater] Update available: ${info.version}.`);
    });

    autoUpdater.on('update-not-available', () => {
        console.info('[OpenJD Updater] The application is up to date.');
    });

    autoUpdater.on('download-progress', progress => {
        console.info(
            `[OpenJD Updater] Download progress: ${Math.round(progress.percent)}%.`
        );
    });

    autoUpdater.on('update-downloaded', async () => {
        const options = {
            type: 'info',
            title: 'Update ready',
            message: 'A new version of OpenJD Studio is ready to install.',
            detail: 'Restart OpenJD Studio to complete the update.',
            buttons: ['Restart now', 'Later'],
            defaultId: 0,
            cancelId: 1
        };

        const result = mainWindow && !mainWindow.isDestroyed()
            ? await dialog.showMessageBox(mainWindow, options)
            : await dialog.showMessageBox(options);

        if (result.response === 0) {
            autoUpdater.quitAndInstall();
        }
    });

    autoUpdater.on('error', error => {
        console.error('[OpenJD Updater]', error);
    });

    setTimeout(() => {
        autoUpdater.checkForUpdates().catch(error => {
            console.error('[OpenJD Updater] Check failed:', error);
        });
    }, 3000);
}

app.whenReady().then(() => {
    if (!process.argv.includes('--dev')) {
        registerProductionProtocol();
    }

    buildApplicationMenu();
    createWindow();
    initializeAutoUpdater();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

require('./decompiler.cjs')(ipcMain, assertTrusted);
