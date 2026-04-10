import type { AppId } from './app';

export interface WindowState {
  id: string;
  appId: AppId | string;
  title: string;
  icon: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
  isMaximized: boolean;
  isMinimized: boolean;
  isFocused: boolean;
  isDialog: boolean;
  isResizable: boolean;
  isExternal: boolean;
  prevX?: number;
  prevY?: number;
  prevWidth?: number;
  prevHeight?: number;
  externalUrl?: string;
  pinned: boolean;
}

export interface PanelTile {
  appId: string;
  title: string;
  icon: string;
  pinned: boolean;
  opened: boolean;
  minimized: boolean;
  active: boolean;
}

export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
