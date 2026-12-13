'use strict';

const { app } = require('electron');

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);

const VINEFLOWER_VERSION = '1.12.0';
const MAX_CLASS_SIZE = 32 * 1024 * 1024;
const MAX_OUTPUT_SIZE = 32 * 1024 * 1024;
const DECOMPILATION_TIMEOUT = 120000;

function getVineflowerPath() {
    if (app.isPackaged) {
        return path.join(
            process.resourcesPath,
            'vineflower',
            `vineflower-${VINEFLOWER_VERSION}.jar`
        );
    }

    return path.join(
        __dirname,
        '..',
        'resources',
        `vineflower-${VINEFLOWER_VERSION}.jar`
    );
}

function toBuffer(value) {
    if (Buffer.isBuffer(value)) {
        return value;
    }

    if (value instanceof ArrayBuffer) {
        return Buffer.from(value);
    }

    if (ArrayBuffer.isView(value)) {
        return Buffer.from(
            value.buffer,
            value.byteOffset,
            value.byteLength
        );
    }

    if (Array.isArray(value)) {
        return Buffer.from(value);
    }

    throw new Error('Invalid class file data.');
}

async function decompileClass(payload) {
    if (
        !payload ||
        typeof payload.name !== 'string' ||
        path.extname(payload.name).toLowerCase() !== '.class'
    ) {
        throw new Error('Only Java .class files can be decompiled.');
    }

    const data = toBuffer(payload.data);

    if (data.length > MAX_CLASS_SIZE) {
        throw new Error('Class file exceeds the 32 MB decompilation limit.');
    }

    if (
        data.length < 8 ||
        data.readUInt32BE(0) !== 0xCAFEBABE
    ) {
        throw new Error('The selected file is not a valid Java class file.');
    }

    const vineflowerPath = getVineflowerPath();

    try {
        await fs.access(vineflowerPath);
    } catch {
        throw new Error('Vineflower engine could not be found.');
    }

    const temporaryDirectory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'openjd-vineflower-')
    );

    const inputPath = path.join(
        temporaryDirectory,
        'Input.class'
    );

    try {
        await fs.writeFile(inputPath, data);

        const javaExecutable = process.platform === 'win32'
            ? 'java.exe'
            : 'java';

        let result;

        try {
            result = await execFileAsync(
                javaExecutable,
                [
                    '-jar',
                    vineflowerPath,
                    '--log-level=error',
                    inputPath
                ],
                {
                    cwd: temporaryDirectory,
                    timeout: DECOMPILATION_TIMEOUT,
                    maxBuffer: MAX_OUTPUT_SIZE,
                    windowsHide: true,
                    encoding: 'utf8'
                }
            );
        } catch (error) {
            if (error.code === 'ENOENT') {
                throw new Error(
                    'Java 17 or newer was not found. Install Java and reopen OpenJD Studio.'
                );
            }

            if (error.killed) {
                throw new Error(
                    'Decompilation timed out after 120 seconds.'
                );
            }

            const detail = String(
                error.stderr ||
                error.stdout ||
                error.message ||
                'Unknown decompiler error.'
            ).trim();

            throw new Error(
                `Vineflower could not decompile this class. ${detail.slice(0, 2500)}`
            );
        }

        const source = String(result.stdout || '').trim();

        if (!source) {
            throw new Error(
                'Vineflower did not return any Java source code.'
            );
        }

        return `${source}\n`;

    } finally {
        await fs.rm(temporaryDirectory, {
            recursive: true,
            force: true
        });
    }
}

module.exports = function registerDecompiler(ipcMain, assertTrusted) {
    ipcMain.handle('class:decompile', async (event, payload) => {
        assertTrusted(event);

        return decompileClass(payload);
    });
};
