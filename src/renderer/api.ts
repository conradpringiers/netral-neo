import type { ReactNode } from 'react';
import type { Block } from '../model/types';

export interface TextOptions {
  fieldId: string;
  tag?: keyof React.JSX.IntrinsicElements;
  className?: string;
  placeholder?: string;
  singleLine?: boolean;
  plain?: boolean;
  multiline?: boolean;
  role?: 'primary' | 'secondary';
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onSlash?: (rect: DOMRect) => void;
  ariaLabel?: string;
}

export type RichFn = (
  html: string,
  onChange: ((html: string) => void) | null,
  options: TextOptions,
) => ReactNode;

export interface RendererApi {
  rich: RichFn;
  nested: (blocks: Block[], onChange: (blocks: Block[]) => void) => ReactNode;
  patch: (id: string, patch: Record<string, unknown>) => void;
  removeBlock: (id: string) => void;
  exitList: (blockId: string) => void;
  chooseImage: (id: string, index?: number) => void;
  focusField: (fieldId: string) => void;
  onLink: (href: string) => void;
}
