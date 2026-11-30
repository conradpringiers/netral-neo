import { FileText, FolderOpen, Globe2, Presentation, Sparkles } from 'lucide-react';
import { host } from '../host';
import { useAppStore } from '../state/store';
import { Logo } from './Logo';

const KINDS = [
  {
    icon: Presentation,
    label: 'Decks',
    text: 'Shape a presentation, slide by slide.',
    color: 'var(--kind-deck)',
    soft: 'var(--kind-deck-soft)',
  },
  {
    icon: Globe2,
    label: 'Blocks',
    text: 'Build a one-page site, block by block.',
    color: 'var(--kind-site)',
    soft: 'var(--kind-site-soft)',
  },
  {
    icon: FileText,
    label: 'Docs',
    text: 'Write in a calm, focused place.',
    color: 'var(--kind-doc)',
    soft: 'var(--kind-doc-soft)',
  },
];

export function Onboarding() {
  const vaultBusy = useAppStore((state) => state.vaultBusy);
  const needsReconnect = useAppStore((state) => state.needsReconnect);
  const store = useAppStore.getState();

  const primary = () => {
    if (needsReconnect) void store.reconnectVault();
    else void store.chooseVault();
  };

  return (
    <div className="onboarding">
      <div className="onboarding-glow" aria-hidden="true" />
      <div className="onboarding-card">
        <Logo size={52} radius={0.26} />
        <h1 className="onboarding-title">Welcome to Netral</h1>
        <p className="onboarding-text">
          A quiet place for decks, blocks and docs. Choose a folder for your vault — everything
          you make lives there, in files you own.
        </p>

        <div className="onboarding-kinds">
          {KINDS.map((kind) => {
            const Icon = kind.icon;
            return (
              <div className="onboarding-kind" key={kind.label}>
                <span
                  className="onboarding-kind-icon"
                  style={{ background: kind.soft, color: kind.color }}
                >
                  <Icon size={16} strokeWidth={1.9} />
                </span>
                <div>
                  <strong>{kind.label}</strong>
                  <span>{kind.text}</span>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-lg onboarding-primary"
          onClick={primary}
          disabled={vaultBusy}
        >
          {vaultBusy ? (
            <span className="spinner" />
          ) : needsReconnect ? (
            <FolderOpen size={16} />
          ) : (
            <FolderOpen size={16} />
          )}
          {needsReconnect ? 'Reconnect your folder' : host.demo ? 'Enter the demo' : 'Choose a folder'}
        </button>

        {needsReconnect ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void store.chooseVault()}
            disabled={vaultBusy}
          >
            Use a different folder
          </button>
        ) : null}

        {!host.isDesktop && !host.demo ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              window.location.href = `${window.location.pathname}?demo=1`;
            }}
          >
            <Sparkles size={13} /> Try the browser demo
          </button>
        ) : null}

        <p className="onboarding-note">
          {host.demo
            ? 'You are in the browser demo. Files stay in memory and disappear when you reload.'
            : 'No account, no cloud, no lock-in. Netral only reads the folders you choose.'}
        </p>
      </div>
    </div>
  );
}
