import { normalizeUiTheme } from './uiThemes.js';

/**
 * Transparência do canvas do terminal no tema glass.
 *
 * O xterm pinta o fundo dentro do próprio canvas, então nenhuma regra de CSS
 * alcança essa área: o alpha tem que entrar no `theme.background` da instância,
 * com `allowTransparency` ligado. Fica em 0.42 porque o painel atrás já tem o
 * seu próprio tingimento e os dois se somam sobre o que estiver na área de
 * trabalho.
 */
export const TERMINAL_GLASS_ALPHA = 0.42;

/** `allowTransparency` custa composição extra, então só no glass. */
export const allowsTerminalTransparency = (uiTheme) => (
    normalizeUiTheme(uiTheme) === 'glass'
);

const HEX_BACKGROUND = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** Duplica cada dígito do hex curto: `#123` → `112233`. */
const expandShortHex = (digits) => digits.split('').map((d) => d + d).join('');

const hexToRgba = (hex, alpha) => {
    const digits = hex.slice(1);
    const full = digits.length <= 4 ? expandShortHex(digits) : digits;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    // Um alpha que já viesse no tema é descartado: quem manda é o do vidro.
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Paleta do xterm ajustada ao tema da interface.
 *
 * Devolve o mesmo objeto fora do glass — e também quando o fundo não é um hex
 * legível (nome de cor, gradiente, ausente), caso em que o terminal fica opaco
 * em vez de ficar sem fundo. A identidade importa: trocar o objeto faz o xterm
 * recarregar a paleta inteira a cada render.
 */
export const terminalThemeForUi = (colors, uiTheme, alpha = TERMINAL_GLASS_ALPHA) => {
    if (!colors || !allowsTerminalTransparency(uiTheme)) return colors;

    const { background } = colors;
    if (typeof background !== 'string' || !HEX_BACKGROUND.test(background)) return colors;

    return { ...colors, background: hexToRgba(background, alpha) };
};
