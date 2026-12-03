import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DEFAULT_UI_THEME,
    UI_THEMES,
    nextUiTheme,
    normalizeUiTheme,
    toasterTheme,
    uiThemeClasses,
} from './uiThemes.js';

test('offers dark, light and glass as the interface themes', () => {
    assert.deepEqual(UI_THEMES, ['dark', 'light', 'glass']);
    assert.equal(DEFAULT_UI_THEME, 'dark');
});

test('keeps a known theme and falls back to dark for anything else', () => {
    assert.equal(normalizeUiTheme('glass'), 'glass');
    assert.equal(normalizeUiTheme('light'), 'light');
    assert.equal(normalizeUiTheme('neon'), 'dark');
    assert.equal(normalizeUiTheme(undefined), 'dark');
    assert.equal(normalizeUiTheme(null), 'dark');
});

test('cycles dark to light to glass and back', () => {
    assert.equal(nextUiTheme('dark'), 'light');
    assert.equal(nextUiTheme('light'), 'glass');
    assert.equal(nextUiTheme('glass'), 'dark');
    assert.equal(nextUiTheme('neon'), 'light');
});

test('gives glass the dark class too, so dark: variants keep working', () => {
    assert.deepEqual(uiThemeClasses('dark'), ['dark']);
    assert.deepEqual(uiThemeClasses('light'), ['light']);
    assert.deepEqual(uiThemeClasses('glass'), ['dark', 'glass']);
    assert.deepEqual(uiThemeClasses('neon'), ['dark']);
});

test('maps the theme to one sonner accepts', () => {
    assert.equal(toasterTheme('light'), 'light');
    assert.equal(toasterTheme('dark'), 'dark');
    assert.equal(toasterTheme('glass'), 'dark');
    assert.equal(toasterTheme('neon'), 'dark');
});
