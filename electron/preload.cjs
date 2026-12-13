'use strict';

const {
    contextBridge,
    ipcRenderer
} = require('electron');

contextBridge.exposeInMainWorld('openjd', {
    openFile: () =>
        ipcRenderer.invoke('dialog:open-file'),

    openArchive: () =>
        ipcRenderer.invoke('dialog:open-archive'),

    openArchivePath: filePath =>
        ipcRenderer.invoke('archive:open-path', filePath),

    readFile: filePath =>
        ipcRenderer.invoke('file:read', filePath),

    readArchiveEntry: (archivePath, entryPath) =>
        ipcRenderer.invoke('archive:read-entry', {
            archivePath,
            entryPath
        }),

    decompileClass: (name, data) =>
        ipcRenderer.invoke('class:decompile', {
            name,
            data
        }),

    saveAs: defaultName =>
        ipcRenderer.invoke('dialog:save-as', defaultName),

    saveFile: (filePath, content) =>
        ipcRenderer.invoke('file:save', {
            filePath,
            content
        }),

    onMenuAction: callback => {
        if (typeof callback !== 'function') {
            return () => {};
        }

        const listener = (_event, action) => callback(action);

        ipcRenderer.on('menu:action', listener);

        return () => {
            ipcRenderer.removeListener('menu:action', listener);
        };
    }
});
