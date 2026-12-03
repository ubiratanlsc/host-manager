/**
 * Clipboard do terminal: atalhos de copiar/colar e OSC 52.
 *
 * TUIs como Claude Code e opencode ligam o modo mouse do terminal, então o
 * xterm não cria seleção própria: a TUI seleciona sozinha e pede a cópia ao
 * terminal pela sequência OSC 52 (ESC ] 52 ; <alvos> ; <base64> BEL).
 */

/** Teto do payload base64 aceito (~3 MiB de texto), evita travar o renderer. */
export const MAX_OSC52_PAYLOAD_CHARS = 4 * 1024 * 1024;

const OSC52_IDENT = 52;
const OSC52_TARGETS = /^[cpqs0-7]*$/;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const LATIN_LETTER = /^[a-z]$/i;

const utf8 = new TextDecoder('utf-8', { fatal: true });

/**
 * Decodifica o corpo de um OSC 52. Devolve o texto a copiar, ou null quando
 * o pedido deve ser ignorado: leitura do clipboard ("?"), que deixaria um host
 * remoto ler o que o usuário copiou, payload vazio, malformado ou grande demais.
 * @param {string} data conteúdo após "52;"
 * @returns {string | null}
 */
export function decodeOsc52(data) {
    if (typeof data !== 'string') return null;

    const separator = data.indexOf(';');
    if (separator < 0) return null;

    const targets = data.slice(0, separator);
    const payload = data.slice(separator + 1);
    if (!OSC52_TARGETS.test(targets)) return null;
    if (payload === '' || payload === '?') return null;
    if (payload.length > MAX_OSC52_PAYLOAD_CHARS || !BASE64.test(payload)) return null;

    try {
        const binary = atob(payload);
        const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        return utf8.decode(bytes);
    } catch {
        return null;
    }
}

/**
 * Compara a tecla pelo caractere digitado; cai para a tecla física só quando
 * o layout não produz letra latina (ex.: cirílico), para não quebrar Dvorak.
 */
const isLetterKey = (event, letter) => {
    const key = typeof event.key === 'string' ? event.key : '';
    if (LATIN_LETTER.test(key)) return key.toLowerCase() === letter;
    return event.code === `Key${letter.toUpperCase()}`;
};

/**
 * Classifica um keydown como atalho de clipboard.
 * - 'copy': Ctrl+Shift+C, sempre copia e nunca vira ^C para o programa;
 * - 'copy-or-interrupt': Ctrl+C, copia se houver seleção, senão interrompe;
 * - 'paste': Ctrl+V ou Ctrl+Shift+V.
 * @returns {'copy' | 'copy-or-interrupt' | 'paste' | null}
 */
export function getClipboardShortcut(event) {
    if (!event?.ctrlKey || event.altKey || event.metaKey) return null;

    if (isLetterKey(event, 'c')) return event.shiftKey ? 'copy' : 'copy-or-interrupt';
    if (isLetterKey(event, 'v')) return 'paste';
    return null;
}

const reportError = (onError, error) => {
    try {
        onError?.(error);
    } catch {
        // O callback de erro não pode derrubar o handler do terminal.
    }
};

const safeWrite = (writeText, text, onError) => {
    try {
        Promise.resolve(writeText(text)).catch((error) => reportError(onError, error));
    } catch (error) {
        reportError(onError, error);
    }
};

/**
 * Copia a seleção atual do xterm. Devolve true se havia algo a copiar.
 * @returns {boolean}
 */
export function copyTerminalSelection(xterm, writeText, onError) {
    if (!xterm.hasSelection()) return false;

    const text = xterm.getSelection();
    if (!text) return false;

    safeWrite(writeText, text, onError);
    return true;
}

/**
 * Registra o handler de OSC 52 no parser do xterm. A sequência é sempre
 * consumida (devolve true), inclusive pedidos de leitura, que são recusados.
 * @returns {{ dispose(): void }}
 */
export function attachOsc52Clipboard(xterm, writeText, onError) {
    return xterm.parser.registerOscHandler(OSC52_IDENT, (data) => {
        const text = decodeOsc52(data);
        if (text !== null) safeWrite(writeText, text, onError);
        return true;
    });
}
