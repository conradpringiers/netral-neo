import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/utils';

export function Menu({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('menu', className)}>{children}</div>;
}

export function MenuItem({
  icon: Icon,
  label,
  hint,
  onClick,
  danger,
  active,
  disabled,
}: {
  icon?: LucideIcon;
  label: ReactNode;
  hint?: string;
  onClick?: () => void;
  danger?: boolean;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={cx('menu-item', danger && 'is-danger', active && 'is-active')}
      onClick={onClick}
      disabled={disabled}
    >
      {Icon ? (
        <span className="menu-item-icon">
          <Icon size={15} strokeWidth={1.9} />
        </span>
      ) : (
        <span className="menu-item-icon" />
      )}
      <span className="menu-item-label">{label}</span>
      {hint ? <span className="menu-item-hint">{hint}</span> : null}
    </button>
  );
}

export function MenuSeparator() {
  return <div className="menu-sep" role="separator" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="menu-label">{children}</div>;
}
