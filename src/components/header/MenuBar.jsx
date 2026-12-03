import * as React from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Server, FolderTree, Tags, Settings, Sun, Moon, Sparkles, Menu as MenuIcon, Download, Wrench, FileInput } from 'lucide-react'
import {
    Copy,
    Minus,
    PcCheck,
    Plus,
    Square,
    TerminalTag,
    Xmark,
} from "iconoir-react";
import { cn } from "@/lib/utils";
import { UI_THEME_LABELS, nextUiTheme, normalizeUiTheme } from "@/lib/uiThemes";
import { useModalStore, ThemeConfig, TerminalConfig, useAppStore, useConfigStore, useSSHStore } from "@/stores";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useTerminalStore } from "@/stores";
import { checkForUpdates } from "@/lib/updater";
import { launchTool } from "@/lib/externalTools";
import AppVersionConfig from "@/stores/AppVersionConfig";
import BrandLogo from "@/assets/brand-logo.svg";
export function MenuBar({ className, disabled = false }) {
    const [isMobile, setIsMobile] = React.useState(false);
    const [openMax, setOpenMax] = React.useState(true);
    const { openModal } = useModalStore();
    const appVersion = AppVersionConfig((s) => s.version);
    const theme = ThemeConfig((s) => s.theme);
    const setTheme = ThemeConfig((s) => s.setTheme);
    const shells = useTerminalStore((state) => state.shells);
    const spawnPty = useTerminalStore((state) => state.spawnPty);
    const loadSystemShells = useTerminalStore((state) => state.loadSystemShells);
    const isInitialized = useTerminalStore((state) => state.isInitialized);
    const defaultShellCommand = TerminalConfig.getState().defaultShell;
    const appWindow = React.useMemo(() => {
        try {
            return isTauri() ? getCurrentWindow() : null;
        } catch (_) {
            return null;
        }
    }, []);
    // macOS já mostra os botões nativos (semáforo) via decorations + titleBarStyle "Overlay",
    // então os controles customizados abaixo só fazem sentido no Windows/Linux.
    const isMac = React.useMemo(() => {
        if (typeof navigator === "undefined") return false;
        return /Mac|iPhone|iPod|iPad/.test(navigator.platform || "") || /Macintosh/.test(navigator.userAgent || "");
    }, []);

    // Detect mobile
    React.useEffect(() => {
        const checkMobile = () => {
            // setIsMobile(window.innerWidth < 768);
            setIsMobile(window.innerWidth < 919);
        };
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    // Keyboard shortcuts extracted to custom hook
    useGlobalShortcuts(disabled);
    const handleSpawnTerminal = async () => {

        if (!isInitialized) {
            console.warn('[Home] Listeners not initialized yet');
            useAppStore.getState().addNotification({ type: 'warning', title: 'Sistema não iniciado', message: 'Aguarde a inicialização do terminal.' });
            return;
        }

        try {
            if (shells.length > 0) {
                // Respeita o shell padrão definido nas Configurações
                const preferred = defaultShellCommand
                    ? shells.find(s => s.name === defaultShellCommand)
                    : null;
                const selectedShell = preferred || shells[0];
                await spawnPty(selectedShell);
            } else {
                console.warn('[Home] No shells detected. Attempting fallback spawn...');
                await spawnPty({
                    name: 'PowerShell',
                    command: 'powershell.exe',
                    args: []
                });
            }

        } catch (error) {
            console.error('[Home] Error spawning terminal:', error);
            useAppStore.getState().addNotification({ type: 'error', title: 'Falha ao abrir terminal', message: error.message || error });
        }
    };
    const handleCheckUpdates = () => {
        checkForUpdates();
    };

    // Ferramentas externas na toolbar (lançadas sobre o host da sessão focada)
    const externalTools = useConfigStore((s) => s.externalTools);
    const customers = useConfigStore((s) => s.customers);
    const focusedSession = useSSHStore((s) => s.focusedSession);
    const sessions = useSSHStore((s) => s.sessions);
    const toolbarTools = externalTools.filter((t) => t.showOnToolbar !== false);

    const launchToolbarTool = (tool) => {
        const session = focusedSession ? sessions.get(focusedSession) : null;
        const hostName = session?.config?.host;
        if (!hostName) {
            useAppStore.getState().addNotification({ type: 'warning', title: 'Sem sessão ativa', message: 'Abra ou selecione uma conexão SSH para usar a ferramenta.' });
            return;
        }
        const customer = customers.find((c) => c.host === hostName)
            || { host: hostName, port: session.config.port, username: session.config.username };
        launchTool(tool, customer);
    };
    // Dark → Light → Glass → Dark
    const currentTheme = normalizeUiTheme(theme);
    const upcomingTheme = nextUiTheme(currentTheme);
    const ThemeIcon = { dark: Moon, light: Sun, glass: Sparkles }[currentTheme];
    const handleToggleTheme = () => {
        setTheme(upcomingTheme);
    };

    const minimizeWindow = async () => {
        if (!appWindow) return;
        await appWindow.minimize();
    };

    const maximizeWindow = async () => {
        if (!appWindow) return;
        await appWindow.toggleMaximize();
        setOpenMax(!openMax);
    };

    const closeWindow = async () => {
        if (!appWindow) return;
        await appWindow.close();
    };

    return (
        <header
            // aqui tinha um fixed
            data-tauri-drag-region
            className={cn(
                "top-0 left-0 right-0 z-50 h-14 bg-background border-b border-border shadow-sm flex items-center justify-between px-4 select-none transition-colors duration-300",
                isMac && "pl-20",
                className
            )}
        >
            {/* Left Section: Logo & Mobile Menu */}
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    className="flex items-center gap-2 hover:opacity-80 p-0 text-primary"
                    onClick={() => openModal("connections")}
                    disabled={disabled}
                >
                    <img src={BrandLogo} alt="host-manager" className="w-7 h-7 rounded-md flex-shrink-0" />
                    <span className="font-bold text-lg hidden sm:inline-block text-foreground" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                        host-manager
                    </span>
                </Button>
                {appVersion && (
                    <span
                        className="text-[10px] font-medium text-muted-foreground tabular-nums px-1.5 py-0.5 rounded bg-muted/60 hidden sm:inline-block"
                        title={`Versão ${appVersion}`}
                    >
                        v{appVersion}
                    </span>
                )}

                {isMobile && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                // className="w-8 h-8 rounded-lg [app-region:no-drag]"
                                disabled={disabled}
                            >
                                <MenuIcon size={20} />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                            {/* Navigation Items */}
                            <DropdownMenuItem onClick={() => openModal("connections")}>
                                <Server className="mr-2 h-4 w-4" />
                                <span>Hosts</span>
                                <DropdownMenuShortcut>Alt+1</DropdownMenuShortcut>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("groupsList")}>
                                <FolderTree className="mr-2 h-4 w-4" />
                                <span>Grupos</span>
                                <DropdownMenuShortcut>Alt+2</DropdownMenuShortcut>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("tagList")}>
                                <Tags className="mr-2 h-4 w-4" />
                                <span>Tags</span>
                                <DropdownMenuShortcut>Alt+3</DropdownMenuShortcut>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("settings")}>
                                <Settings className="mr-2 h-4 w-4" />
                                <span>Configurações</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={handleCheckUpdates}>
                                <Download className="mr-2 h-4 w-4" />
                                <span>Verificar atualizações</span>
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            {/* New Items */}
                            <DropdownMenuItem onClick={() => openModal("connect")}>
                                <TerminalTag className="mr-2 h-4 w-4" />
                                <span>Nova Conexão</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleSpawnTerminal()}>
                                <TerminalTag className="mr-2 h-4 w-4" />
                                <span>Novo Terminal Local</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("host")}>
                                <Server className="mr-2 h-4 w-4" />
                                <span>Novo Host</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("group")}>
                                <FolderTree className="mr-2 h-4 w-4" />
                                <span>Novo Grupo</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("tag")}>
                                <Tags className="mr-2 h-4 w-4" />
                                <span>Nova Tag</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openModal("importSsh")}>
                                <FileInput className="mr-2 h-4 w-4" />
                                <span>Importar do SSH config</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}

                {/* Desktop Navigation */}
                {!isMobile && (
                    <div className="flex items-center gap-1">
                        <Separator orientation="vertical" className="h-6 mx-2" />

                        {/* New Dropdown */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    id="new-dropdown-trigger"
                                    variant="ghost"
                                    size="sm"
                                    className="gap-2"
                                    disabled={disabled}
                                    title="Novo (Alt+N)"
                                >
                                    <MenuIcon />
                                    Novo
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-56">
                                <DropdownMenuItem onClick={() => openModal("connect")}>
                                    <TerminalTag className="mr-2 h-4 w-4" />
                                    <span>Conexão</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleSpawnTerminal()}>
                                    <TerminalTag className="mr-2 h-4 w-4" />
                                    <span>Terminal</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openModal("host")}>
                                    <Server className="mr-2 h-4 w-4" />
                                    <span>Host</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openModal("group")}>
                                    <FolderTree className="mr-2 h-4 w-4" />
                                    <span>Grupo</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openModal("tag")}>
                                    <Tags className="mr-2 h-4 w-4" />
                                    <span>Tag</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openModal("importSsh")}>
                                    <FileInput className="mr-2 h-4 w-4" />
                                    <span>Importar do SSH config</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        {/* Quick Navigation Buttons */}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="gap-2"
                            onClick={() => openModal("connections")}
                            disabled={disabled}
                            title="Hosts (Alt+1)"
                        >
                            <Server className="w-4 h-4" />
                            Hosts
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="gap-2"
                            onClick={() => openModal("groupsList")}
                            disabled={disabled}
                            title="Grupos (Alt+2)"
                        >
                            <FolderTree className="w-4 h-4" />
                            Grupos
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="gap-2"
                            onClick={() => openModal("tagList")}
                            disabled={disabled}
                            title="Tags (Alt+3)"
                        >
                            <Tags className="w-4 h-4" />
                            Tags
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="gap-2"
                            onClick={() => openModal("settings")}
                            disabled={disabled}
                        >
                            <Settings className="w-4 h-4" />
                            Configurações
                        </Button>

                        {toolbarTools.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="gap-2"
                                        disabled={disabled}
                                        title="Ferramentas externas"
                                    >
                                        <Wrench className="w-4 h-4" />
                                        Ferramentas
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-52">
                                    {toolbarTools.map((tool) => (
                                        <DropdownMenuItem key={tool.id} onClick={() => launchToolbarTool(tool)}>
                                            <Wrench className="mr-2 h-4 w-4" />
                                            {tool.name}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                    </div>
                )}
            </div>

            {/* Right Section: Theme & Window Controls */}
            <div className="flex items-center gap-2">
                {!isMobile && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 rounded-lg"
                        onClick={handleCheckUpdates}
                        disabled={disabled}
                        title="Verificar atualizações"
                    >
                        <Download className="w-4 h-4" />
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 rounded-lg"
                    onClick={handleToggleTheme}
                    disabled={disabled}
                    title={`Tema: ${UI_THEME_LABELS[currentTheme]} · clique para ${UI_THEME_LABELS[upcomingTheme]}`}
                    aria-label={`Tema: ${UI_THEME_LABELS[currentTheme]} · clique para ${UI_THEME_LABELS[upcomingTheme]}`}
                >
                    <ThemeIcon className="w-4 h-4" />
                </Button>

                {!isMac && (
                    <div className="flex items-center border-l border-border pl-2 ml-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-none hover:bg-black/5 dark:hover:bg-white/10"
                            onClick={minimizeWindow}
                        >
                            <Minus className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-none hover:bg-black/5 dark:hover:bg-white/10"
                            onClick={maximizeWindow}
                        >
                            {openMax ? (
                                <Square className="h-3.5 w-3.5" />
                            ) : (
                                <Copy className="h-3.5 w-3.5 rotate-90" />
                            )}
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-none hover:bg-red-500 hover:text-white"
                            onClick={closeWindow}
                        >
                            <Xmark className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </div>
        </header>
    );
}
