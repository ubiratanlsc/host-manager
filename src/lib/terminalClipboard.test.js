import assert from 'node:assert/strict';
import test from 'node:test';

import {
    MAX_OSC52_PAYLOAD_CHARS,
    attachOsc52Clipboard,
    copyTerminalSelection,
    decodeOsc52,
    getClipboardShortcut,
} from './terminalClipboard.js';

const toBase64 = (text) => Buffer.from(text, 'utf8').toString('base64');

test('decodes an OSC 52 clipboard write, including UTF-8 text', () => {
    assert.equal(decodeOsc52(`c;${toBase64('olá, mundo ✓')}`), 'olá, mundo ✓');
    assert.equal(decodeOsc52(`;${toBase64('sem alvo')}`), 'sem alvo');
    assert.equal(decodeOsc52(`pc;${toBase64('dois alvos')}`), 'dois alvos');
});

test('refuses OSC 52 clipboard reads so a remote host cannot read the clipboard', () => {
    assert.equal(decodeOsc52('c;?'), null);
});

test('ignores malformed, empty or oversized OSC 52 payloads', () => {
    assert.equal(decodeOsc52('sem-separador'), null);
    assert.equal(decodeOsc52('x;aGVsbG8='), null);
    assert.equal(decodeOsc52('c;'), null);
    assert.equal(decodeOsc52('c;não é base64!'), null);
    assert.equal(decodeOsc52(`c;${'A'.repeat(MAX_OSC52_PAYLOAD_CHARS + 4)}`), null);
    // 0xFF sozinho não é UTF-8 válido.
    assert.equal(decodeOsc52('c;/w=='), null);
});

test('classifies Ctrl+Shift+C as a copy shortcut regardless of key case', () => {
    assert.equal(getClipboardShortcut({ key: 'C', code: 'KeyC', ctrlKey: true, shiftKey: true }), 'copy');
    assert.equal(getClipboardShortcut({ key: 'c', code: 'KeyC', ctrlKey: true, shiftKey: true }), 'copy');
});

test('classifies plain Ctrl+C as copy-or-interrupt', () => {
    assert.equal(getClipboardShortcut({ key: 'c', code: 'KeyC', ctrlKey: true }), 'copy-or-interrupt');
});

test('classifies Ctrl+V and Ctrl+Shift+V as paste', () => {
    assert.equal(getClipboardShortcut({ key: 'v', code: 'KeyV', ctrlKey: true }), 'paste');
    assert.equal(getClipboardShortcut({ key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true }), 'paste');
});

test('uses the physical key only when the layout does not produce a Latin letter', () => {
    assert.equal(getClipboardShortcut({ key: 'с', code: 'KeyC', ctrlKey: true, shiftKey: true }), 'copy');
    // Dvorak: a tecla física KeyC digita "j", então Ctrl+J não pode copiar.
    assert.equal(getClipboardShortcut({ key: 'j', code: 'KeyC', ctrlKey: true }), null);
});

test('ignores combinations that are not clipboard shortcuts', () => {
    assert.equal(getClipboardShortcut({ key: 'c', code: 'KeyC' }), null);
    assert.equal(getClipboardShortcut({ key: 'c', code: 'KeyC', ctrlKey: true, altKey: true }), null);
    assert.equal(getClipboardShortcut({ key: 'c', code: 'KeyC', ctrlKey: true, metaKey: true }), null);
    assert.equal(getClipboardShortcut({ key: 'x', code: 'KeyX', ctrlKey: true }), null);
});

const fakeTerminal = (selection) => ({
    hasSelection: () => selection.length > 0,
    getSelection: () => selection,
});

test('copies the terminal selection and reports whether anything was copied', async () => {
    const written = [];
    const writeText = async (text) => { written.push(text); };

    assert.equal(copyTerminalSelection(fakeTerminal('ls -la'), writeText), true);
    assert.equal(copyTerminalSelection(fakeTerminal(''), writeText), false);
    await Promise.resolve();
    assert.deepEqual(written, ['ls -la']);
});

test('reports clipboard write failures without throwing', async () => {
    const errors = [];
    const failingWrite = async () => { throw new Error('denied'); };
    const throwingWrite = () => { throw new Error('sync'); };

    copyTerminalSelection(fakeTerminal('a'), failingWrite, (error) => errors.push(error.message));
    copyTerminalSelection(fakeTerminal('b'), throwingWrite, (error) => errors.push(error.message));
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(errors.sort(), ['denied', 'sync']);
});

test('registers an OSC 52 handler that writes TUI copies to the clipboard', async () => {
    let registered;
    const disposable = { dispose() {} };
    const xterm = {
        parser: {
            registerOscHandler(ident, handler) {
                registered = { ident, handler };
                return disposable;
            },
        },
    };
    const written = [];

    const result = attachOsc52Clipboard(xterm, async (text) => { written.push(text); });

    assert.equal(result, disposable);
    assert.equal(registered.ident, 52);
    assert.equal(registered.handler(`c;${toBase64('copiado pela TUI')}`), true);
    assert.equal(registered.handler('c;?'), true);
    await Promise.resolve();
    assert.deepEqual(written, ['copiado pela TUI']);
});
