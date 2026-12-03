import { useEffect, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { getVersion } from '@tauri-apps/api/app';
import { MenuBar } from './components/header/MenuBar';
import { useAppInitialization } from './hooks/useAppInitialization';
import useModalStore from './stores/useModalStore';
import ThemeConfig from './stores/ThemeConfig';
import { UI_THEMES, toasterTheme, uiThemeClasses } from './lib/uiThemes';
import AppVersionConfig from './stores/AppVersionConfig';
import { checkForUpdates } from '@/lib/updater';
import DialogConection from './components/Modal/DialogConection';
import DialogHost from './components/Modal/DialogHost';
import DialogGroup from './components/Modal/DialogGroup';
import DialogSettings from './components/Modal/DialogSettings';
import DialogTag from './components/Modal/DialogTag';
import DialogListConections from './components/Modal/DialogListConections';
import DialogListGroups from './components/Modal/DialogListGroups';
import DialogListTags from './components/Modal/DialogListTags';
import MainLayout from '@/components/split/MainLayout';
import { Toaster } from 'sonner';
import QuickSearch from '@/components/Modal/QuickSearch';
import HostKeyDialog from '@/components/Modal/HostKeyDialog';
import CommandModals from '@/components/Modal/CommandModals';
import DialogBulkEditHosts from '@/components/Modal/DialogBulkEditHosts';
import DialogImportSshConfig from '@/components/Modal/DialogImportSshConfig';


const App = () => {
  // Inicializar a aplicação via hook customizado
  useAppInitialization();
  const { closeModal } = useModalStore();
  const modals = useModalStore((s) => s.modals);
  const overlayCount = useModalStore((s) => s.overlayCount);
  const theme = ThemeConfig((s) => s.theme);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);

  // Verificar se qualquer sobreposição (Modal ou componente fixo como Select) está aberto
  const isOverlayActive = Object.values(modals).some(Boolean) || overlayCount > 0;

  // Carrega a versão real do app e verifica atualizações silenciosamente no boot
  useEffect(() => {
    if (!isTauri()) return;
    let mounted = true;
    (async () => {
      try {
        const version = await getVersion();
        if (mounted) AppVersionConfig.getState().setVersion(version);
      } catch (_) {
        // ignora: ambiente sem Tauri ou API indisponível
      }
      checkForUpdates({ silent: true });
    })();
    return () => { mounted = false; };
  }, []);

  // Update HTML class for global dark mode (covers Portals/Modals)
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove(...UI_THEMES);
    root.classList.add(...uiThemeClasses(theme));
  }, [theme]);

  // Global keyboard shortcut for quick search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setQuickSearchOpen(prev => !prev);
      }
      if (e.key === 'Escape' && quickSearchOpen) {
        setQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quickSearchOpen]);

  return (
    <div className="h-screen flex flex-col overflow-hidden text-gray-900 dark:text-gray-100 font-[IBM Plex Sans]">
      <MenuBar />
      <div
        className="flex-1 min-h-0 flex flex-col overflow-hidden bg-background transition-colors duration-300"
        inert={isOverlayActive ? "" : undefined}
      >
        <MainLayout />
      </div>
      <DialogListConections onClose={() => closeModal('connections')} />
      <DialogListGroups onClose={() => closeModal('groupsList')} />
      <DialogListTags onClose={() => closeModal('tagList')} />
      <DialogConection onClose={() => closeModal('connect')} />
      <DialogHost onClose={() => closeModal('host')} />
      <DialogGroup onClose={() => closeModal('group')} />
      <DialogSettings onClose={() => closeModal('settings')} />
      <DialogTag onClose={() => closeModal('tag')} />
      <DialogImportSshConfig />
      <DialogBulkEditHosts />
      <QuickSearch open={quickSearchOpen} onClose={() => setQuickSearchOpen(false)} />
      <HostKeyDialog />
      <CommandModals />
      <Toaster theme={toasterTheme(theme)} position="bottom-right" richColors closeButton />
    </div>
  );
};

export default App;
