import {
  Check,
  Copy,
  Folder,
  FolderOpen,
  Minus,
  Monitor,
  Moon,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { host, windowControls } from '../host';
import { useAppStore, type Appearance } from '../state/store';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { Logo } from './Logo';

const APPEARANCES: Array<{ id: Appearance; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function TitleBar() {
  const screen = useAppStore((state) => state.screen);
  const vault = useAppStore((state) => state.vault);
  const appearance = useAppStore((state) => state.appearance);
  const [vaultAnchor, setVaultAnchor] = useState<HTMLElement | null>(null);
  const [appearanceAnchor, setAppearanceAnchor] = useState<HTMLElement | null>(null);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!host.isDesktop) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    void windowControls.isMaximized().then((value) => {
      if (!cancelled) setMaximized(value);
    });
    void windowControls
      .onResized(() => {
        void windowControls.isMaximized().then(setMaximized);
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    if (host.isDesktop) {
      document.documentElement.dataset.maximized = String(maximized);
    }
  }, [maximized]);

  const activeAppearance = APPEARANCES.find((item) => item.id === appearance) ?? APPEARANCES[0];
  const AppearanceIcon = activeAppearance.icon;
  const store = useAppStore.getState();

  return (
    <header className="titlebar" data-tauri-drag-region>
      <div className="tb-left" data-tauri-drag-region>
        <Logo size={19} />
        <span className="tb-word" data-tauri-drag-region>
          Netral
        </span>
        {vault && screen === 'home' ? (
          <>
            <span className="tb-sep" data-tauri-drag-region />
            <button
              type="button"
              className="vault-chip"
              onClick={(event) => setVaultAnchor(event.currentTarget)}
              title="Vault options"
            >
              <Folder size={13} />
              <span className="vault-chip-name">{vault.name}</span>
            </button>
          </>
        ) : null}
      </div>

      <div className="tb-right">
        <button
          type="button"
          className="tb-icon"
          onClick={(event) => setAppearanceAnchor(event.currentTarget)}
          title={`Appearance: ${activeAppearance.label}`}
          aria-label="Appearance"
        >
          <AppearanceIcon size={15} />
        </button>

        {host.isDesktop ? (
          <div className="win-controls">
            <button
              type="button"
              className="win-btn"
              onClick={() => void windowControls.minimize()}
              aria-label="Minimize"
            >
              <Minus size={15} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              className="win-btn"
              onClick={() => {
                void windowControls.toggleMaximize();
              }}
              aria-label={maximized ? 'Restore' : 'Maximize'}
            >
              {maximized ? <Copy size={11} strokeWidth={1.8} /> : <Square size={11} strokeWidth={1.8} />}
            </button>
            <button
              type="button"
              className="win-btn win-close"
              onClick={() => void windowControls.close()}
              aria-label="Close"
            >
              <X size={14} strokeWidth={1.7} />
            </button>
          </div>
        ) : null}
      </div>

      <Popover
        open={Boolean(appearanceAnchor)}
        anchor={appearanceAnchor}
        onClose={() => setAppearanceAnchor(null)}
        align="end"
        width={190}
      >
        <Menu>
          <MenuLabel>Appearance</MenuLabel>
          {APPEARANCES.map((item) => {
            const Icon = item.icon;
            return (
              <MenuItem
                key={item.id}
                icon={Icon}
                label={item.label}
                active={item.id === appearance}
                hint={item.id === appearance ? '✓' : undefined}
                onClick={() => {
                  void store.setAppearance(item.id);
                  setAppearanceAnchor(null);
                }}
              />
            );
          })}
        </Menu>
      </Popover>

      <Popover
        open={Boolean(vaultAnchor)}
        anchor={vaultAnchor}
        onClose={() => setVaultAnchor(null)}
        width={300}
      >
        <div className="vault-menu">
          <div className="vault-menu-head">
            <span className="vault-menu-name">
              <Folder size={14} /> {vault?.name}
            </span>
            <span className="vault-menu-path">{vault?.path}</span>
          </div>
          <Menu>
            {host.isDesktop && !host.demo ? (
              <MenuItem
                icon={FolderOpen}
                label="Reveal in folder"
                onClick={() => {
                  setVaultAnchor(null);
                  if (vault) void host.revealPath(vault.path);
                }}
              />
            ) : null}
            {!host.demo ? (
              <MenuItem
                icon={Folder}
                label="Change folder…"
                onClick={() => {
                  setVaultAnchor(null);
                  void store.chooseVault();
                }}
              />
            ) : (
              <MenuItem icon={Check} label="Browser demo — nothing is written to disk" />
            )}
            {!host.demo ? (
              <>
                <MenuSeparator />
                <MenuItem
                  icon={X}
                  label="Disconnect vault"
                  danger
                  onClick={() => {
                    setVaultAnchor(null);
                    void store.forgetVault();
                  }}
                />
              </>
            ) : null}
          </Menu>
        </div>
      </Popover>
    </header>
  );
}
