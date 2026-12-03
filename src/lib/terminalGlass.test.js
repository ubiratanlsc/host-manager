import test from 'node:test';
import assert from 'node:assert/strict';
import {
    TERMINAL_GLASS_ALPHA,
    allowsTerminalTransparency,
    terminalThemeForUi,
} from './terminalGlass.js';

const dracula = { background: '#282a36', foreground: '#f8f8f2', red: '#ff5555' };

test('only the glass theme asks xterm for a transparent canvas', () => {
    assert.equal(allowsTerminalTransparency('glass'), true);
    assert.equal(allowsTerminalTransparency('dark'), false);
    assert.equal(allowsTerminalTransparency('light'), false);
    assert.equal(allowsTerminalTransparency('neon'), false);
});

test('keeps the very same theme object outside glass', () => {
    // Identidade importa: trocar o objeto faz o xterm recarregar a paleta.
    assert.equal(terminalThemeForUi(dracula, 'dark'), dracula);
    assert.equal(terminalThemeForUi(dracula, 'light'), dracula);
});

test('turns the background translucent in glass and leaves the palette alone', () => {
    const glass = terminalThemeForUi(dracula, 'glass');

    assert.equal(glass.background, `rgba(40, 42, 54, ${TERMINAL_GLASS_ALPHA})`);
    assert.equal(glass.foreground, '#f8f8f2');
    assert.equal(glass.red, '#ff5555');
    assert.equal(dracula.background, '#282a36');
});

test('reads short and alpha hex backgrounds', () => {
    assert.equal(
        terminalThemeForUi({ background: '#123' }, 'glass').background,
        `rgba(17, 34, 51, ${TERMINAL_GLASS_ALPHA})`,
    );
    // O alpha do tema do usuário é substituído pelo do vidro, não multiplicado.
    assert.equal(
        terminalThemeForUi({ background: '#0a1a2aff' }, 'glass').background,
        `rgba(10, 26, 42, ${TERMINAL_GLASS_ALPHA})`,
    );
});

test('leaves a background it cannot read untouched', () => {
    const named = { background: 'rebeccapurple' };
    const empty = {};
    assert.equal(terminalThemeForUi(named, 'glass'), named);
    assert.equal(terminalThemeForUi(empty, 'glass'), empty);
    assert.equal(terminalThemeForUi(undefined, 'glass'), undefined);
});

test('accepts a custom alpha', () => {
    assert.equal(
        terminalThemeForUi(dracula, 'glass', 0.8).background,
        'rgba(40, 42, 54, 0.8)',
    );
});
