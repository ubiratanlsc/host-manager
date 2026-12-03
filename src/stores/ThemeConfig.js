import { create } from "zustand";
import { DEFAULT_UI_THEME, normalizeUiTheme } from "../lib/uiThemes";

/**
 * ThemeConfig - Configurações de tema da aplicação
 *
 * Estado:
 * - theme: Tema da interface (dark/light/glass)
 * - colorTheme: Nome do color scheme do terminal (ex: "Default Dark", "Dracula")
 */
const ThemeConfig = create((set) => ({
    theme: DEFAULT_UI_THEME,
    colorTheme: "Default Dark",
    // Normaliza aqui porque é por onde passam o botão da barra, as
    // configurações e o `configs.theme` restaurado do config.json.
    setTheme: (theme) => set({ theme: normalizeUiTheme(theme) }),
    setColorTheme: (colorTheme) => set({ colorTheme }),
}));

export default ThemeConfig;
