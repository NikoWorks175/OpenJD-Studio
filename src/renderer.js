import * as monaco from 'monaco-editor';

import EditorWorker from '../node_modules/monaco-editor/esm/vs/editor/editor.worker.js?worker';
import JsonWorker from '../node_modules/monaco-editor/esm/vs/language/json/json.worker.js?worker';
import CssWorker from '../node_modules/monaco-editor/esm/vs/language/css/css.worker.js?worker';
import HtmlWorker from '../node_modules/monaco-editor/esm/vs/language/html/html.worker.js?worker';
import TsWorker from '../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js?worker';

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import '../node_modules/monaco-editor/min/vs/editor/editor.main.css';
import './style.css';

self.MonacoEnvironment = {
    getWorker(_workerId, label) {
        switch (label) {
            case 'json':
                return new JsonWorker();
            case 'css':
            case 'scss':
            case 'less':
                return new CssWorker();
            case 'html':
            case 'handlebars':
            case 'razor':
                return new HtmlWorker();
            case 'typescript':
            case 'javascript':
                return new TsWorker();
            default:
                return new EditorWorker();
        }
    }
};

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const APP_VERSION = '26.12.2';
const $ = selector => document.querySelector(selector);

document.querySelector('#app').innerHTML = `
    <div class="workspace" id="workspace">

        <aside class="activity-rail">
            <div class="rail-top">
                <button class="rail-button active"
                        data-view="explorer"
                        title="Project Explorer"
                        aria-label="Project Explorer">
                    <span class="material-icon">folder_open</span>
                </button>

                <button class="rail-button"
                        data-view="search"
                        title="Search"
                        aria-label="Search">
                    <span class="material-icon">search</span>
                </button>
            </div>

            <div class="rail-bottom">
                <button class="rail-button"
                        id="theme-button"
                        title="Toggle theme"
                        aria-label="Toggle theme">
                    <span class="material-icon" id="theme-icon">
                        dark_mode
                    </span>
                </button>
            </div>
        </aside>

        <aside class="sidebar">
            <div class="sidebar-header">
                <span id="sidebar-title">PROJECT</span>
            </div>

            <div id="sidebar-content" class="sidebar-content"></div>
        </aside>

        <main class="main-area">

            <div class="editor-tab-strip" id="tab-strip"></div>

            <div class="breadcrumb-bar">
                <div class="breadcrumbs" id="breadcrumbs">
                    <span class="breadcrumb-muted">OpenJD</span>
                    <span class="breadcrumb-separator">›</span>
                    <span>Welcome</span>
                </div>

                <button class="icon-button"
                        id="details-toggle"
                        title="Toggle file details"
                        aria-label="Toggle file details">
                    <span class="material-icon">info</span>
                </button>
            </div>

            <div class="editor-host" id="editor-host"></div>

            <footer class="status-bar">
                <div class="status-left">
                    <span class="status-indicator"></span>
                    <span id="status-message">Ready</span>
                </div>

                <div class="status-right">
                    <span id="status-position"></span>
                    <span id="status-encoding"></span>
                    <span>OpenJD Studio ${APP_VERSION}</span>
                </div>
            </footer>

        </main>

        <aside class="details-panel" id="details-panel" hidden>
            <div class="details-header">
                <span>FILE DETAILS</span>

                <button class="icon-button"
                        id="details-close"
                        title="Close details">
                    <span class="material-icon">close</span>
                </button>
            </div>

            <div id="details-content" class="details-content">
                <div class="details-empty">
                    Select a file to view its information.
                </div>
            </div>
        </aside>

    </div>
`;

const state = {
    archive: null,
    archiveEntries: [],
    archiveTree: null,
    tabs: [],
    activeTab: null,
    activeView: 'explorer',
    theme: 'dark',
    detailsOpen: false
};

const workspace = $('#workspace');
const sidebarContent = $('#sidebar-content');
const editorHost = $('#editor-host');
const tabStrip = $('#tab-strip');

monaco.editor.defineTheme('openjd-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
        { token: 'comment', foreground: '7E8795', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C792EA' },
        { token: 'string', foreground: 'A8C98A' },
        { token: 'number', foreground: 'D6A86B' },
        { token: 'type', foreground: '82AADD' },
        { token: 'identifier', foreground: 'D7DCE5' }
    ],
    colors: {
        'editor.background': '#1E2127',
        'editor.foreground': '#D7DCE5',
        'editorLineNumber.foreground': '#646D7B',
        'editorLineNumber.activeForeground': '#B5BDCA',
        'editorCursor.foreground': '#8CB7F0',
        'editor.selectionBackground': '#31445F',
        'editor.inactiveSelectionBackground': '#293746',
        'editor.lineHighlightBackground': '#252A32',
        'editorGutter.background': '#1E2127',
        'editorIndentGuide.background1': '#303640',
        'editorIndentGuide.activeBackground1': '#4A5667',
        'editorWidget.background': '#292E36',
        'editorWidget.border': '#424956',
        'editorSuggestWidget.background': '#292E36',
        'editorSuggestWidget.border': '#424956',
        'editorSuggestWidget.selectedBackground': '#38485D',
        'minimap.background': '#1E2127',
        'scrollbarSlider.background': '#535B6880',
        'scrollbarSlider.hoverBackground': '#687384A0'
    }
});

monaco.editor.defineTheme('openjd-light', {
    base: 'vs',
    inherit: true,
    rules: [
        { token: 'comment', foreground: '818995', fontStyle: 'italic' },
        { token: 'keyword', foreground: '8052B5' },
        { token: 'string', foreground: '497C36' },
        { token: 'number', foreground: 'A66A20' },
        { token: 'type', foreground: '326DA5' }
    ],
    colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#303640',
        'editorLineNumber.foreground': '#9CA3AE',
        'editorLineNumber.activeForeground': '#525C69',
        'editorCursor.foreground': '#477FC5',
        'editor.selectionBackground': '#D7E6F8',
        'editor.lineHighlightBackground': '#F5F7FA',
        'editorGutter.background': '#FFFFFF',
        'editorIndentGuide.background1': '#E7EAF0',
        'editorIndentGuide.activeBackground1': '#B9C9DB',
        'editorWidget.background': '#FFFFFF',
        'editorWidget.border': '#DCE1E8',
        'editorSuggestWidget.background': '#FFFFFF',
        'editorSuggestWidget.border': '#DCE1E8',
        'editorSuggestWidget.selectedBackground': '#E7EFF9',
        'minimap.background': '#FFFFFF'
    }
});

function icon(name, extraClass = '') {
    const element = document.createElement('span');

    element.className = `material-icon ${extraClass}`.trim();
    element.textContent = name;

    return element;
}

function setStatus(message) {
    $('#status-message').textContent = message;
}

function setTheme(theme) {
    state.theme = theme;

    document.body.dataset.theme = theme;

    workspace.dataset.theme = theme;

    $('#theme-icon').textContent =
        theme === 'dark' ? 'light_mode' : 'dark_mode';

    monaco.editor.setTheme(
        theme === 'dark' ? 'openjd-dark' : 'openjd-light'
    );

    localStorage.setItem('openjd-theme', theme);
}

function toggleTheme() {
    setTheme(
        state.theme === 'dark' ? 'light' : 'dark'
    );
}

function escapeText(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function extensionOf(name) {
    const index = name.lastIndexOf('.');

    return index > 0
        ? name.slice(index + 1).toLowerCase()
        : '';
}

function isArchive(name) {
    return ['jar', 'zip', 'war', 'ear', 'jmod'].includes(
        extensionOf(name)
    );
}

function displayIcon(name, directory = false) {
    if (directory) return 'folder';

    const ext = extensionOf(name);

    if (['java', 'class'].includes(ext)) return 'data_object';
    if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'].includes(ext)) return 'image';
    if (ext === 'pdf') return 'picture_as_pdf';
    if (['jar', 'zip', 'war', 'ear', 'jmod'].includes(ext)) return 'folder_zip';
    if (['json', 'jsonc'].includes(ext)) return 'data_object';
    if (['js', 'mjs', 'cjs'].includes(ext)) return 'javascript';
    if (['html', 'htm'].includes(ext)) return 'html';
    if (['css', 'scss', 'less'].includes(ext)) return 'css';
    if (['md', 'txt', 'log'].includes(ext)) return 'description';

    return 'draft';
}

function buildArchiveTree(entries, archiveName) {
    const root = {
        name: archiveName,
        path: '',
        directory: true,
        children: new Map()
    };

    for (const entry of entries) {
        const cleanPath = entry.path
            .replaceAll('\\', '/')
            .replace(/^\/+/, '')
            .replace(/\/+$/, '');

        if (!cleanPath) continue;

        const parts = cleanPath.split('/');
        let current = root;
        let currentPath = '';

        parts.forEach((part, index) => {
            currentPath = currentPath
                ? `${currentPath}/${part}`
                : part;

            const directory =
                index < parts.length - 1 || entry.directory;

            if (!current.children.has(part)) {
                current.children.set(part, {
                    name: part,
                    path: currentPath,
                    directory,
                    size: directory ? 0 : entry.size,
                    children: new Map()
                });
            }

            current = current.children.get(part);

            if (!directory) {
                current.size = entry.size;
            }
        });
    }

    sortTree(root);

    return root;
}

function sortTree(node) {
    const children = [...node.children.values()];

    children.sort((a, b) => {
        if (a.directory !== b.directory) {
            return a.directory ? -1 : 1;
        }

        return a.name.localeCompare(
            b.name,
            undefined,
            { sensitivity: 'base' }
        );
    });

    node.children = new Map(
        children.map(child => [child.name, child])
    );

    for (const child of node.children.values()) {
        sortTree(child);
    }
}

function renderTreeNode(node, depth = 0) {
    const wrapper = document.createElement('div');
    wrapper.className = 'tree-node';

    const row = document.createElement('button');
    row.className = 'tree-row';
    row.style.paddingLeft = `${10 + depth * 14}px`;
    row.title = node.path || node.name;

    if (node.directory) {
        const arrow = icon('chevron_right', 'tree-arrow');
        row.append(arrow);
        row.append(icon('folder', 'tree-file-icon'));
    } else {
        row.append(icon('circle', 'tree-arrow-placeholder'));
        row.append(icon(displayIcon(node.name), 'tree-file-icon'));
    }

    const label = document.createElement('span');
    label.className = 'tree-label';
    label.textContent = node.name;

    row.append(label);

    wrapper.append(row);

    if (node.directory) {
        const children = document.createElement('div');
        children.className = 'tree-children';
        children.hidden = true;

        for (const child of node.children.values()) {
            children.append(renderTreeNode(child, depth + 1));
        }

        wrapper.append(children);

        row.addEventListener('click', () => {
            const expanded = !children.hidden;

            children.hidden = expanded;
            row.classList.toggle('expanded', !expanded);
        });

    } else {
        row.addEventListener('click', () => {
            openArchiveEntry(node);
        });
    }

    return wrapper;
}

function renderExplorer() {
    sidebarContent.replaceChildren();

    if (!state.archive) {
        const empty = document.createElement('div');
        empty.className = 'sidebar-empty';

        empty.innerHTML = `
            <span class="material-icon empty-icon">folder_open</span>
            <div class="empty-title">No archive opened</div>
            <div class="empty-description">
                Open a JAR, ZIP, WAR or EAR archive from
                <strong>File → Open Archive</strong>.
            </div>
        `;

        sidebarContent.append(empty);
        return;
    }

    const project = document.createElement('div');
    project.className = 'project-root';

    const archiveRow = document.createElement('div');
    archiveRow.className = 'project-root-row';

    archiveRow.append(icon('folder_zip'));

    const archiveName = document.createElement('span');
    archiveName.textContent = state.archive.name;

    archiveRow.append(archiveName);
    project.append(archiveRow);

    const tree = document.createElement('div');
    tree.className = 'project-tree';

    for (const child of state.archiveTree.children.values()) {
        tree.append(renderTreeNode(child, 0));
    }

    project.append(tree);
    sidebarContent.append(project);
}

function renderSearch() {
    sidebarContent.replaceChildren();

    const wrapper = document.createElement('div');
    wrapper.className = 'search-panel';

    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'search-input';
    input.placeholder = 'Search files by name...';
    input.autocomplete = 'off';

    const count = document.createElement('div');
    count.className = 'search-count';
    count.textContent = state.archive
        ? `${state.archiveEntries.length} archive entries`
        : 'No archive opened';

    const results = document.createElement('div');
    results.className = 'search-results';

    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = state.archive
        ? 'Start typing to find files.'
        : 'Open an archive to search its files.';

    results.append(empty);

    input.addEventListener('input', () => {
        results.replaceChildren();

        const query = input.value.trim().toLowerCase();

        if (!query) {
            results.append(empty);
            return;
        }

        if (!state.archive) {
            results.append(empty);
            return;
        }

        const matches = state.archiveEntries
            .filter(entry =>
                entry.path.toLowerCase().includes(query)
            )
            .slice(0, 500);

        count.textContent =
            `${matches.length} matching entries`;

        if (!matches.length) {
            const noResults = document.createElement('div');
            noResults.className = 'search-empty';
            noResults.textContent = 'No matching files.';
            results.append(noResults);
            return;
        }

        for (const entry of matches) {
            if (entry.directory) continue;

            const button = document.createElement('button');
            button.className = 'search-result';

            button.append(
                icon(displayIcon(entry.name)),
            );

            const text = document.createElement('span');
            text.className = 'search-result-text';

            const name = document.createElement('span');
            name.className = 'search-result-name';
            name.textContent = entry.name;

            const path = document.createElement('span');
            path.className = 'search-result-path';
            path.textContent = entry.path;

            text.append(name, path);
            button.append(text);

            button.addEventListener('click', () => {
                openArchiveEntry(entry);
            });

            results.append(button);
        }
    });

    wrapper.append(input, count, results);
    sidebarContent.append(wrapper);

    input.focus();
}

function switchView(view) {
    state.activeView = view;

    document.querySelectorAll('.rail-button[data-view]')
        .forEach(button => {
            button.classList.toggle(
                'active',
                button.dataset.view === view
            );
        });

    $('#sidebar-title').textContent =
        view === 'explorer' ? 'PROJECT' : 'SEARCH';

    if (view === 'explorer') {
        renderExplorer();
    } else {
        renderSearch();
    }
}

async function openArchiveFromMenu() {
    try {
        const result = await window.openjd.openArchive();

        if (!result) return;

        state.archive = result.archive;
        state.archiveEntries = result.entries;

        state.archiveTree = buildArchiveTree(
            result.entries,
            result.archive.name
        );

        switchView('explorer');

        setStatus(
            `${result.entries.length.toLocaleString()} entries loaded`
        );

    } catch (error) {
        showError('Unable to open archive', error);
    }
}

async function openArchivePath(filePath) {
    try {
        const result = await window.openjd.openArchivePath(filePath);

        state.archive = result.archive;
        state.archiveEntries = result.entries;

        state.archiveTree = buildArchiveTree(
            result.entries,
            result.archive.name
        );

        switchView('explorer');

        setStatus(
            `${result.entries.length.toLocaleString()} entries loaded`
        );

    } catch (error) {
        showError('Unable to open archive', error);
    }
}

async function openFileFromMenu() {
    try {
        const file = await window.openjd.openFile();

        if (!file) return;

        if (isArchive(file.name)) {
            await openArchivePath(file.path);
            return;
        }

        const result = await window.openjd.readFile(file.path);

        createTab({
            id: file.path,
            name: file.name,
            path: file.path,
            source: 'File',
            readOnly: false,
            data: new Uint8Array(result.data),
            size: result.size
        });

    } catch (error) {
        showError('Unable to open file', error);
    }
}

async function openArchiveEntry(entry) {
    if (!state.archive) return;

    const id = `${state.archive.path}!/${entry.path}`;

    if (state.tabs.some(tab => tab.id === id)) {
        activateTab(id);
        return;
    }

    try {
        setStatus(`Opening ${entry.name}...`);

        const result = await window.openjd.readArchiveEntry(
            state.archive.path,
            entry.path
        );

        createTab({
            id,
            name: entry.name,
            path: entry.path,
            source: state.archive.name,
            readOnly: true,
            data: new Uint8Array(result.data),
            size: result.size
        });

    } catch (error) {
        showError(`Unable to open ${entry.name}`, error);
    }
}

function detectText(data, name) {
    if (extensionOf(name) === 'class') return false;

    const textExtensions = new Set([
        'txt', 'md', 'markdown', 'java', 'json', 'jsonc',
        'xml', 'html', 'htm', 'css', 'scss', 'js', 'mjs',
        'cjs', 'ts', 'tsx', 'jsx', 'py', 'sh', 'bash',
        'zsh', 'properties', 'yml', 'yaml', 'toml', 'ini',
        'cfg', 'conf', 'log', 'csv', 'sql', 'c', 'h',
        'cpp', 'hpp', 'cs', 'go', 'rs', 'gradle', 'kt',
        'kts', 'swift', 'rb', 'php', 'lua', 'diff',
        'patch', 'env', 'gitignore', 'makefile'
    ]);

    if (textExtensions.has(extensionOf(name))) return true;

    const sample = data.subarray(0, Math.min(data.length, 8192));

    if (sample.includes(0)) return false;

    let controls = 0;

    for (const byte of sample) {
        if (
            (byte < 9 || (byte > 13 && byte < 32)) ||
            byte === 127
        ) {
            controls++;
        }
    }

    return sample.length === 0 ||
        controls / sample.length < 0.02;
}

function isImage(name, data) {
    const ext = extensionOf(name);

    const known = [
        'png', 'jpg', 'jpeg', 'gif', 'bmp',
        'webp', 'svg', 'tif', 'tiff', 'avif', 'ico'
    ];

    if (known.includes(ext)) return true;

    return (
        data.length >= 8 &&
        data[0] === 0x89 &&
        data[1] === 0x50 &&
        data[2] === 0x4e &&
        data[3] === 0x47
    ) || (
        data.length >= 3 &&
        data[0] === 0xff &&
        data[1] === 0xd8 &&
        data[2] === 0xff
    ) || (
        data.length >= 6 &&
        String.fromCharCode(...data.subarray(0, 3)) === 'GIF'
    );
}

function isPdf(name, data) {
    return extensionOf(name) === 'pdf' ||
        (
            data.length >= 5 &&
            String.fromCharCode(...data.subarray(0, 5)) === '%PDF-'
        );
}

function decodeText(data) {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(data);
    } catch {
        return new TextDecoder('windows-1252').decode(data);
    }
}

function languageFor(name) {
    const ext = extensionOf(name);

    const languages = {
        java: 'java',
        json: 'json',
        jsonc: 'json',
        xml: 'xml',
        html: 'html',
        htm: 'html',
        css: 'css',
        scss: 'scss',
        js: 'javascript',
        mjs: 'javascript',
        cjs: 'javascript',
        ts: 'typescript',
        tsx: 'typescript',
        jsx: 'javascript',
        py: 'python',
        sh: 'shell',
        bash: 'shell',
        zsh: 'shell',
        md: 'markdown',
        yaml: 'yaml',
        yml: 'yaml',
        sql: 'sql',
        c: 'cpp',
        h: 'cpp',
        cpp: 'cpp',
        hpp: 'cpp',
        cs: 'csharp',
        go: 'go',
        rs: 'rust',
        kt: 'kotlin',
        swift: 'swift',
        php: 'php',
        rb: 'ruby',
        lua: 'lua',
        ini: 'ini',
        properties: 'ini',
        toml: 'ini',
        diff: 'diff'
    };

    return languages[ext] || 'plaintext';
}

function bytesToHex(data, limit = 48 * 1024) {
    const length = Math.min(data.length, limit);
    const rows = [];

    for (let offset = 0; offset < length; offset += 16) {
        const chunk = data.subarray(
            offset,
            Math.min(offset + 16, length)
        );

        const hex = [...chunk]
            .map(byte => byte.toString(16).padStart(2, '0').toUpperCase())
            .join(' ')
            .padEnd(47, ' ');

        const ascii = [...chunk]
            .map(byte =>
                byte >= 32 && byte <= 126
                    ? String.fromCharCode(byte)
                    : '.'
            )
            .join('');

        rows.push(
            `${offset.toString(16).padStart(8, '0').toUpperCase()}  ${hex}  ${ascii}`
        );
    }

    return {
        text: rows.join('\n'),
        truncated: data.length > length,
        shown: length
    };
}

function createTab(data) {
    const existing = state.tabs.find(tab => tab.id === data.id);

    if (existing) {
        activateTab(existing.id);
        return;
    }

    const tab = {
        ...data,
        dirty: false,
        editor: null,
        view: document.createElement('div'),
        objectUrl: null,
        pdf: null
    };

    tab.view.className = 'document-view';
    tab.view.hidden = true;

    state.tabs.push(tab);
    editorHost.append(tab.view);

    renderDocument(tab);
    activateTab(tab.id);
}

async function renderDocument(tab) {
    tab.view.replaceChildren();

    if (isPdf(tab.name, tab.data)) {
        await renderPdf(tab);
        return;
    }

    if (isImage(tab.name, tab.data)) {
        renderImage(tab);
        return;
    }

    const ext = extensionOf(tab.name);

    if (['mp4', 'webm', 'mov', 'm4v'].includes(ext)) {
        renderMedia(tab, 'video');
        return;
    }

    if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) {
        renderMedia(tab, 'audio');
        return;
    }

    if (detectText(tab.data, tab.name)) {
        renderText(tab);
        return;
    }

    renderHex(tab);
}

function renderText(tab) {
    const container = document.createElement('div');
    container.className = 'monaco-container';

    tab.view.append(container);

    const maxTextSize = 8 * 1024 * 1024;
    const truncated = tab.data.length > maxTextSize;

    const visibleBytes = truncated
        ? tab.data.subarray(0, maxTextSize)
        : tab.data;

    const value = decodeText(visibleBytes);

    tab.textContent = value;

    if (truncated) {
        tab.readOnly = true;

        const notice = document.createElement('div');
        notice.className = 'file-notice';
        notice.textContent =
            'Preview limited to 8 MB. Editing and saving are disabled for this preview.';

        tab.view.append(notice);
    }

    tab.editor = monaco.editor.create(container, {
        value,
        language: languageFor(tab.name),
        theme: state.theme === 'dark' ? 'openjd-dark' : 'openjd-light',
        readOnly: tab.readOnly,
        domReadOnly: true,
        automaticLayout: true,
        fontFamily: '"SF Mono", Menlo, Monaco, Consolas, monospace',
        fontSize: 13,
        lineHeight: 22,
        minimap: {
            enabled: true,
            renderCharacters: false,
            scale: 0.75
        },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        bracketPairColorization: {
            enabled: true
        },
        guides: {
            indentation: true,
            bracketPairs: true
        },
        padding: {
            top: 14,
            bottom: 18
        },
        tabSize: 4,
        wordWrap: 'off'
    });

    tab.editor.onDidChangeCursorPosition(event => {
        $('#status-position').textContent =
            `Ln ${event.position.lineNumber}, Col ${event.position.column}`;
    });

    tab.editor.onDidChangeModelContent(() => {
        if (tab.readOnly) return;

        tab.dirty = true;
        renderTabStrip();
        renderDetails(tab);
    });
}

function renderHex(tab) {
    tab.editor?.dispose();
    tab.editor = null;
    tab.view.replaceChildren();

    const wrapper = document.createElement('div');
    wrapper.className = 'hex-view';

    const header = document.createElement('div');
    header.className = 'preview-toolbar';

    const label = document.createElement('span');
    label.textContent = 'HEX / ASCII';

    const size = document.createElement('span');
    size.className = 'preview-meta';
    size.textContent = formatSize(tab.data.length);

    const isClassFile = extensionOf(tab.name) === 'class';

    if (isClassFile) {
        const controls = document.createElement('div');
        controls.className = 'preview-controls';

        const decompileButton = makeButton(
            'code',
            'Decompile Java bytecode',
            'Decompile'
        );

        decompileButton.addEventListener('click', async () => {
            if (tab.decompiledText) {
                renderDecompiled(tab);
                return;
            }

            decompileButton.disabled = true;
            setStatus('Decompiling ' + tab.name + '...');

            try {
                const source = await window.openjd.decompileClass(
                    tab.name,
                    tab.data
                );

                if (!state.tabs.includes(tab)) return;

                tab.decompiledText = source;
                renderDecompiled(tab);

                if (state.activeTab?.id === tab.id) {
                    setStatus('Decompiled ' + tab.name);
                }

            } catch (error) {
                if (state.tabs.includes(tab)) {
                    showError('Unable to decompile class', error);
                }
            } finally {
                decompileButton.disabled = false;
            }
        });

        controls.append(decompileButton);
        header.append(label, size, controls);

    } else {
        header.append(label, size);
    }

    const note = document.createElement('div');
    note.className = 'file-notice';

    if (extensionOf(tab.name) === 'class') {
        note.textContent =
            'Java bytecode. Decompile to preview reconstructed Java source. The result stays in memory and is not saved as a .java file.';
    } else {
        note.textContent =
            'Binary preview. The file is displayed as hexadecimal and ASCII data.';
    }

    const result = bytesToHex(tab.data);

    const pre = document.createElement('pre');
    pre.className = 'hex-content';
    pre.textContent = result.text;

    if (result.truncated) {
        const footer = document.createElement('div');
        footer.className = 'file-notice';
        footer.textContent =
            `Showing the first ${formatSize(result.shown)} of ${formatSize(tab.data.length)}.`;
        wrapper.append(header, note, pre, footer);
    } else {
        wrapper.append(header, note, pre);
    }

    tab.view.append(wrapper);
}


function renderDecompiled(tab) {
    tab.editor?.dispose();
    tab.editor = null;
    tab.view.replaceChildren();

    const wrapper = document.createElement('div');
    wrapper.className = 'hex-view';

    const header = document.createElement('div');
    header.className = 'preview-toolbar';

    const title = document.createElement('span');
    title.textContent = tab.name.replace(/\.class$/i, '.java');

    const meta = document.createElement('span');
    meta.className = 'preview-meta';
    meta.textContent = 'Decompiled in memory · not saved';

    const controls = document.createElement('div');
    controls.className = 'preview-controls';

    const showHexButton = makeButton(
        'data_object',
        'Show original HEX',
        'Show HEX'
    );

    showHexButton.addEventListener('click', () => {
        renderHex(tab);
    });

    controls.append(showHexButton);
    header.append(title, meta, controls);

    const container = document.createElement('div');
    container.className = 'monaco-container';
    container.style.flex = '1';
    container.style.minHeight = '0';
    container.style.height = 'auto';

    wrapper.append(header, container);
    tab.view.append(wrapper);

    tab.editor = monaco.editor.create(container, {
        value: tab.decompiledText,
        language: 'java',
        theme: state.theme === 'dark'
            ? 'openjd-dark'
            : 'openjd-light',
        readOnly: true,
        domReadOnly: true,
        automaticLayout: true,
        fontFamily: '"SF Mono", Menlo, Monaco, Consolas, monospace',
        fontSize: 13,
        lineHeight: 22,
        minimap: {
            enabled: true,
            renderCharacters: false,
            scale: 0.75
        },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        smoothScrolling: true,
        bracketPairColorization: {
            enabled: true
        },
        guides: {
            indentation: true,
            bracketPairs: true
        },
        padding: {
            top: 14,
            bottom: 18
        },
        tabSize: 4,
        wordWrap: 'off'
    });

    tab.editor.onDidChangeCursorPosition(event => {
        $('#status-position').textContent =
            'Ln ' + event.position.lineNumber +
            ', Col ' + event.position.column;
    });

    requestAnimationFrame(() => tab.editor?.layout());
}

function renderImage(tab) {
    const wrapper = document.createElement('div');
    wrapper.className = 'image-viewer';

    const toolbar = document.createElement('div');
    toolbar.className = 'preview-toolbar';

    const title = document.createElement('span');
    title.textContent = tab.name;

    const dimensions = document.createElement('span');
    dimensions.className = 'preview-meta';

    const controls = document.createElement('div');
    controls.className = 'preview-controls';

    const zoomLabel = document.createElement('span');
    zoomLabel.className = 'preview-meta';
    zoomLabel.textContent = '100%';

    const zoomOut = makeButton('zoom_out', 'Zoom out');
    const fitButton = makeButton('fit_screen', 'Fit to window');
    const zoomIn = makeButton('zoom_in', 'Zoom in');
    const actualButton = makeButton('filter_1', 'Actual size');

    controls.append(
        zoomOut,
        fitButton,
        zoomIn,
        actualButton,
        zoomLabel
    );

    toolbar.append(title, dimensions, controls);

    const stage = document.createElement('div');
    stage.className = 'image-stage';

    const image = document.createElement('img');
    image.className = 'preview-image';
    image.alt = tab.name;

    const mime = mimeFor(tab.name);

    tab.objectUrl = URL.createObjectURL(
        new Blob([tab.data], { type: mime })
    );

    image.src = tab.objectUrl;

    stage.append(image);
    wrapper.append(toolbar, stage);
    tab.view.append(wrapper);

    let scale = 1;

    function applyZoom() {
        image.style.width = `${Math.max(1, image.naturalWidth * scale)}px`;
        image.style.maxWidth = 'none';
        image.style.maxHeight = 'none';

        zoomLabel.textContent = `${Math.round(scale * 100)}%`;
    }

    image.addEventListener('load', () => {
        dimensions.textContent =
            `${image.naturalWidth} × ${image.naturalHeight}`;

        fit();
    });

    function fit() {
        const width = Math.max(100, stage.clientWidth - 60);
        const height = Math.max(100, stage.clientHeight - 60);

        scale = Math.min(
            width / image.naturalWidth,
            height / image.naturalHeight,
            1
        );

        applyZoom();
    }

    zoomOut.addEventListener('click', () => {
        scale = Math.max(0.1, scale / 1.2);
        applyZoom();
    });

    zoomIn.addEventListener('click', () => {
        scale = Math.min(5, scale * 1.2);
        applyZoom();
    });

    actualButton.addEventListener('click', () => {
        scale = 1;
        applyZoom();
    });

    fitButton.addEventListener('click', fit);

    tab.fitImage = fit;
}

function makeButton(symbol, title, text = '') {
    const button = document.createElement('button');
    button.className = 'viewer-button';
    button.title = title;
    button.append(icon(symbol));

    if (text) {
        const label = document.createElement('span');
        label.textContent = text;
        button.append(label);
    }

    return button;
}

function mimeFor(name) {
    const ext = extensionOf(name);

    const types = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        gif: 'image/gif',
        bmp: 'image/bmp',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        tif: 'image/tiff',
        tiff: 'image/tiff',
        avif: 'image/avif',
        ico: 'image/x-icon',
        mp4: 'video/mp4',
        webm: 'video/webm',
        mov: 'video/quicktime',
        mp3: 'audio/mpeg',
        wav: 'audio/wav',
        ogg: 'audio/ogg',
        m4a: 'audio/mp4',
        flac: 'audio/flac'
    };

    return types[ext] || 'application/octet-stream';
}

function renderMedia(tab, kind) {
    const wrapper = document.createElement('div');
    wrapper.className = 'media-viewer';

    const media = document.createElement(kind);
    media.controls = true;
    media.preload = 'metadata';

    tab.objectUrl = URL.createObjectURL(
        new Blob([tab.data], { type: mimeFor(tab.name) })
    );

    media.src = tab.objectUrl;

    wrapper.append(media);
    tab.view.append(wrapper);
}

async function renderPdf(tab) {
    const wrapper = document.createElement('div');
    wrapper.className = 'pdf-viewer';

    const toolbar = document.createElement('div');
    toolbar.className = 'preview-toolbar';

    const previous = makeButton('chevron_left', 'Previous page');
    const next = makeButton('chevron_right', 'Next page');

    const pageLabel = document.createElement('span');
    pageLabel.className = 'preview-meta';
    pageLabel.textContent = 'Loading PDF...';

    const zoomOut = makeButton('remove', 'Zoom out');
    const zoomIn = makeButton('add', 'Zoom in');

    const left = document.createElement('div');
    left.className = 'pdf-page-controls';
    left.append(previous, pageLabel, next);

    const right = document.createElement('div');
    right.className = 'preview-controls';
    right.append(zoomOut, zoomIn);

    toolbar.append(
        document.createElement('span'),
        left,
        right
    );

    const stage = document.createElement('div');
    stage.className = 'pdf-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'pdf-canvas';

    stage.append(canvas);
    wrapper.append(toolbar, stage);
    tab.view.append(wrapper);

    let documentHandle;

    try {
        documentHandle = await pdfjsLib.getDocument({
            data: tab.data
        }).promise;

        tab.pdf = documentHandle;

        let pageNumber = 1;
        let scale = 1.2;
        let rendering = false;

        async function renderPage() {
            if (rendering) return;

            rendering = true;

            try {
                const page = await documentHandle.getPage(pageNumber);
                const viewport = page.getViewport({ scale });

                const pixelRatio = window.devicePixelRatio || 1;

                canvas.width = Math.floor(viewport.width * pixelRatio);
                canvas.height = Math.floor(viewport.height * pixelRatio);

                canvas.style.width = `${viewport.width}px`;
                canvas.style.height = `${viewport.height}px`;

                const context = canvas.getContext('2d');

                await page.render({
                    canvasContext: context,
                    viewport,
                    transform: pixelRatio !== 1
                        ? [pixelRatio, 0, 0, pixelRatio, 0, 0]
                        : null
                }).promise;

                pageLabel.textContent =
                    `Page ${pageNumber} of ${documentHandle.numPages}`;

                previous.disabled = pageNumber <= 1;
                next.disabled = pageNumber >= documentHandle.numPages;

            } catch (error) {
                showError('Unable to render PDF page', error);
            } finally {
                rendering = false;
            }
        }

        previous.addEventListener('click', () => {
            if (pageNumber > 1) {
                pageNumber--;
                renderPage();
            }
        });

        next.addEventListener('click', () => {
            if (pageNumber < documentHandle.numPages) {
                pageNumber++;
                renderPage();
            }
        });

        zoomOut.addEventListener('click', () => {
            scale = Math.max(0.5, scale - 0.15);
            renderPage();
        });

        zoomIn.addEventListener('click', () => {
            scale = Math.min(3, scale + 0.15);
            renderPage();
        });

        await renderPage();

    } catch (error) {
        wrapper.replaceChildren();

        const message = document.createElement('div');
        message.className = 'preview-error';
        message.textContent =
            `Unable to open PDF: ${error.message}`;

        wrapper.append(message);
    }
}

function activateTab(id) {
    const tab = state.tabs.find(item => item.id === id);

    if (!tab) return;

    state.activeTab = tab;

    for (const item of state.tabs) {
        item.view.hidden = item.id !== id;
    }

    renderTabStrip();
    renderBreadcrumbs(tab);
    renderDetails(tab);

    if (tab.editor) {
        requestAnimationFrame(() => tab.editor.layout());
        tab.editor.focus();
    }

    if (tab.fitImage) {
        requestAnimationFrame(tab.fitImage);
    }

    $('#status-encoding').textContent =
        tab.editor ? 'UTF-8' : '';

    $('#status-position').textContent = '';

    setStatus(tab.name);
}

function renderTabStrip() {
    tabStrip.replaceChildren();

    for (const tab of state.tabs) {
        const button = document.createElement('button');
        button.className = 'editor-tab';

        if (state.activeTab?.id === tab.id) {
            button.classList.add('active');
        }

        const fileIcon = icon(displayIcon(tab.name), 'tab-icon');

        const label = document.createElement('span');
        label.className = 'tab-name';
        label.textContent = tab.name;

        const dirty = document.createElement('span');
        dirty.className = 'tab-dirty';
        dirty.textContent = tab.dirty ? '●' : '';

        const close = document.createElement('span');
        close.className = 'tab-close material-icon';
        close.textContent = 'close';

        button.append(fileIcon, label, dirty, close);

        button.addEventListener('click', event => {
            if (event.target === close) {
                closeTab(tab.id);
            } else {
                activateTab(tab.id);
            }
        });

        tabStrip.append(button);
    }
}

function renderBreadcrumbs(tab) {
    const root = document.createElement('span');
    root.className = 'breadcrumb-muted';
    root.textContent = tab.source;

    const separator = document.createElement('span');
    separator.className = 'breadcrumb-separator';
    separator.textContent = '›';

    const name = document.createElement('span');
    name.textContent = tab.path || tab.name;

    const crumbs = $('#breadcrumbs');
    crumbs.replaceChildren(root, separator, name);
}

function renderDetails(tab) {
    const panel = $('#details-content');
    panel.replaceChildren();

    if (!tab) {
        const empty = document.createElement('div');
        empty.className = 'details-empty';
        empty.textContent = 'Select a file to view its information.';
        panel.append(empty);
        return;
    }

    const rows = [
        ['Name', tab.name],
        ['Type', extensionOf(tab.name).toUpperCase() || 'Unknown'],
        ['Size', formatSize(tab.size)],
        ['Source', tab.source],
        ['Location', tab.path],
        ['Access', tab.readOnly || extensionOf(tab.name) === 'class' ? 'Read only' : 'Editable']
    ];

    for (const [label, value] of rows) {
        const row = document.createElement('div');
        row.className = 'detail-row';

        const key = document.createElement('div');
        key.className = 'detail-label';
        key.textContent = label;

        const content = document.createElement('div');
        content.className = 'detail-value';
        content.textContent = value;

        row.append(key, content);
        panel.append(row);
    }
}

function toggleDetails() {
    state.detailsOpen = !state.detailsOpen;

    workspace.classList.toggle(
        'with-details',
        state.detailsOpen
    );

    $('#details-panel').hidden = !state.detailsOpen;

    if (state.activeTab) {
        renderDetails(state.activeTab);
    }
}

async function saveActiveTab(saveAs = false) {
    const tab = state.activeTab;

    if (!tab || !tab.editor || tab.readOnly) {
        setStatus('This file cannot be saved from the current view.');
        return;
    }

    try {
        let targetPath = tab.path;

        if (saveAs || !targetPath) {
            targetPath = await window.openjd.saveAs(tab.name);

            if (!targetPath) return;
        }

        const result = await window.openjd.saveFile(
            targetPath,
            tab.editor.getValue()
        );

        tab.path = result.path;
        tab.name = result.name;
        tab.source = 'File';
        tab.dirty = false;
        tab.readOnly = false;

        renderTabStrip();
        renderBreadcrumbs(tab);
        renderDetails(tab);

        setStatus(`Saved ${tab.name}`);

    } catch (error) {
        showError('Unable to save file', error);
    }
}

function closeTab(id) {
    const index = state.tabs.findIndex(tab => tab.id === id);

    if (index < 0) return;

    const tab = state.tabs[index];

    if (tab.dirty) {
        const discard = window.confirm(
            `Discard unsaved changes to ${tab.name}?`
        );

        if (!discard) return;
    }

    tab.editor?.dispose();
    tab.pdf?.destroy?.();

    if (tab.objectUrl) {
        URL.revokeObjectURL(tab.objectUrl);
    }

    tab.view.remove();
    state.tabs.splice(index, 1);

    if (state.activeTab?.id === id) {
        state.activeTab = null;

        if (state.tabs.length) {
            activateTab(
                state.tabs[Math.max(0, index - 1)].id
            );
        } else {
            showWelcome();
        }
    }

    renderTabStrip();
}

function showWelcome() {
    state.activeTab = null;

    $('#breadcrumbs').innerHTML = `
        <span class="breadcrumb-muted">OpenJD</span>
        <span class="breadcrumb-separator">›</span>
        <span>Welcome</span>
    `;

    editorHost.replaceChildren();

    const welcome = document.createElement('div');
    welcome.className = 'welcome-screen';

    welcome.innerHTML = `
        <div class="welcome-content">
            <h1>OpenJD Studio</h1>
            <p class="welcome-subtitle">
                Java archive exploration and analysis
            </p>

            <div class="welcome-divider"></div>

            <div class="welcome-section-title">GET STARTED</div>

            <div class="welcome-action">
                <span class="material-icon">folder_zip</span>
                <span>File <strong>›</strong> Open Archive</span>
                <span class="welcome-shortcut">⌘ ⇧ O</span>
            </div>

            <div class="welcome-action">
                <span class="material-icon">description</span>
                <span>File <strong>›</strong> Open File</span>
                <span class="welcome-shortcut">⌘ O</span>
            </div>

            <div class="welcome-footer">
                OpenJD Studio ${APP_VERSION}
            </div>
        </div>
    `;

    editorHost.append(welcome);
    renderDetails(null);
    setStatus('Ready');
}

function formatSize(bytes) {
    if (!Number.isFinite(bytes)) return 'Unknown';

    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function showError(title, error) {
    const message = error?.message || String(error);

    setStatus(title);

    const dialog = document.createElement('div');
    dialog.className = 'dialog-backdrop';

    const card = document.createElement('div');
    card.className = 'error-dialog';

    const heading = document.createElement('h2');
    heading.textContent = title;

    const description = document.createElement('p');
    description.textContent = message;

    const close = document.createElement('button');
    close.className = 'primary-button';
    close.textContent = 'Close';
    close.addEventListener('click', () => dialog.remove());

    card.append(heading, description, close);
    dialog.append(card);

    document.body.append(dialog);
}

function showAbout() {
    showError(
        'OpenJD Studio',
        `Version ${APP_VERSION}\nElectron desktop application.`
    );
}

/* Activity bar */

document.querySelectorAll('.rail-button[data-view]')
    .forEach(button => {
        button.addEventListener('click', () => {
            switchView(button.dataset.view);
        });
    });

$('#theme-button').addEventListener('click', toggleTheme);
$('#details-toggle').addEventListener('click', toggleDetails);
$('#details-close').addEventListener('click', toggleDetails);

/* Native application menu */

window.openjd.onMenuAction(action => {
    switch (action) {
        case 'open-file':
            openFileFromMenu();
            break;

        case 'open-archive':
            openArchiveFromMenu();
            break;

        case 'save':
            saveActiveTab(false);
            break;

        case 'save-as':
            saveActiveTab(true);
            break;

        case 'close-tab':
            if (state.activeTab) {
                closeTab(state.activeTab.id);
            }
            break;

        case 'toggle-theme':
            toggleTheme();
            break;

        case 'toggle-details':
            toggleDetails();
            break;

        case 'about':
            showAbout();
            break;
    }
});

/* Initial state */

const savedTheme = localStorage.getItem('openjd-theme');

setTheme(savedTheme === 'light' ? 'light' : 'dark');
switchView('explorer');
showWelcome();

window.addEventListener('resize', () => {
    for (const tab of state.tabs) {
        tab.editor?.layout();
        tab.fitImage?.();
    }
});
