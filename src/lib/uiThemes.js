/**
 * Temas da interface. `glass` é uma variação do dark em que as superfícies
 * ficam translúcidas e deixam ver o gradiente de fundo da janela. Os tokens
 * CSS do tema continuam opacos; a translucidez vem das regras `.glass .bg-*`
 * em App.css, para não quebrar os modificadores de opacidade do Tailwind.
 */
export const UI_THEMES = ['dark', 'light', 'glass'];

export const DEFAULT_UI_THEME = 'dark';

export const UI_THEME_LABELS = {
    dark: 'Dark',
    light: 'Light',
    glass: 'Glass',
};

/** Tema desconhecido (config.json antigo ou corrompido) cai no dark. */
export const normalizeUiTheme = (theme) => (
    UI_THEMES.includes(theme) ? theme : DEFAULT_UI_THEME
);

/** Próximo tema do ciclo do botão da barra de menu. */
export const nextUiTheme = (theme) => {
    const index = UI_THEMES.indexOf(normalizeUiTheme(theme));
    return UI_THEMES[(index + 1) % UI_THEMES.length];
};

/**
 * Classes do `<html>`. O glass leva `dark` junto porque os componentes
 * dependem do variante `dark:` do Tailwind para texto, borda e hover.
 */
export const uiThemeClasses = (theme) => {
    const normalized = normalizeUiTheme(theme);
    return normalized === 'glass' ? ['dark', 'glass'] : [normalized];
};

/** O Toaster do sonner só aceita light/dark/system. */
export const toasterTheme = (theme) => (
    normalizeUiTheme(theme) === 'light' ? 'light' : 'dark'
);
