import { APP_DEFINITIONS, type AppId } from '$lib/types/app';
import type { WindowState, PanelTile } from '$lib/types/window';

function createWindowsStore() {
  let windows = $state<WindowState[]>([]);
  let processStack = $state<string[]>([]);
  let pinnedApps = $state<string[]>(['files', 'web', 'calc', 'ed', 'term']);

  const panelTiles = $derived.by<PanelTile[]>(() => {
    const tiles: PanelTile[] = [];

    // Add pinned apps first
    for (const appId of pinnedApps) {
      const def = APP_DEFINITIONS[appId as AppId];
      const win = windows.find(w => w.appId === appId);
      tiles.push({
        appId,
        title: def?.name ?? appId,
        icon: def?.icon ?? '/assets/icons/default/apps/utilities-terminal.svg',
        pinned: true,
        opened: !!win,
        minimized: win?.isMinimized ?? false,
        active: win?.isFocused ?? false
      });
    }

    // Add opened but unpinned apps
    for (const win of windows) {
      if (!pinnedApps.includes(win.appId)) {
        tiles.push({
          appId: win.appId,
          title: win.title,
          icon: win.icon,
          pinned: false,
          opened: true,
          minimized: win.isMinimized,
          active: win.isFocused
        });
      }
    }

    return tiles;
  });

  function getNextZIndex(): number {
    return windows.length + 1;
  }

  function centerWindow(width: number, height: number): { x: number; y: number } {
    if (typeof window === 'undefined') return { x: 100, y: 100 };
    const x = Math.max(0, (window.innerWidth - width) / 2);
    const y = Math.max(0, (window.innerHeight - 48 - height) / 2);
    return { x, y };
  }

  function openWindow(appId: AppId | string, options?: Partial<WindowState>) {
    // Check if window already exists
    const existing = windows.find(w => w.appId === appId);
    if (existing) {
      if (existing.isMinimized) {
        restoreWindow(appId);
      }
      focusWindow(appId);
      return existing;
    }

    const def = APP_DEFINITIONS[appId as AppId];
    const width = options?.width ?? def?.width ?? 400;
    const height = options?.height ?? def?.height ?? 300;
    const { x, y } = centerWindow(width, height);

    const newWindow: WindowState = {
      id: appId,
      appId,
      title: options?.title ?? def?.name ?? appId,
      icon: options?.icon ?? def?.icon ?? '/assets/icons/default/apps/utilities-terminal.svg',
      x: options?.x ?? x,
      y: options?.y ?? y,
      width,
      height,
      minWidth: options?.minWidth ?? def?.minWidth ?? 200,
      minHeight: options?.minHeight ?? def?.minHeight ?? 150,
      zIndex: getNextZIndex(),
      isMaximized: false,
      isMinimized: false,
      isFocused: true,
      isDialog: options?.isDialog ?? def?.dialog ?? false,
      isResizable: options?.isResizable ?? def?.resizable ?? true,
      isExternal: options?.isExternal ?? false,
      externalUrl: options?.externalUrl,
      pinned: pinnedApps.includes(appId)
    };

    // Unfocus all other windows
    windows.forEach(w => w.isFocused = false);

    windows.push(newWindow);
    processStack.push(appId);

    return newWindow;
  }

  function openExternalWindow(name: string, icon: string, url: string, width: number, height: number) {
    const id = `${name.toLowerCase().replace(/[^\w]/gi, '_')}-${Math.floor(Math.random() * 2147483647)}`;

    return openWindow(id, {
      title: name,
      icon,
      width,
      height: height + 32, // Add CSD height
      isExternal: true,
      externalUrl: url,
      isResizable: true
    });
  }

  function closeWindow(appId: string) {
    const index = windows.findIndex(w => w.appId === appId);
    if (index !== -1) {
      const win = windows[index];
      windows.splice(index, 1);

      // Remove from process stack
      const stackIndex = processStack.indexOf(appId);
      if (stackIndex !== -1) {
        processStack.splice(stackIndex, 1);
      }

      // Focus the top window
      if (processStack.length > 0) {
        focusWindow(processStack[processStack.length - 1]);
      }

      // If external window, it gets removed
      return win.isExternal;
    }
    return false;
  }

  function focusWindow(appId: string) {
    const win = windows.find(w => w.appId === appId);
    if (!win) return;

    // Unfocus all windows
    windows.forEach(w => w.isFocused = false);
    win.isFocused = true;

    // Update process stack
    const stackIndex = processStack.indexOf(appId);
    if (stackIndex !== -1) {
      processStack.splice(stackIndex, 1);
    }
    processStack.push(appId);

    // Update z-indices
    processStack.forEach((id, i) => {
      const w = windows.find(w => w.appId === id);
      if (w) w.zIndex = i + 1;
    });
  }

  function minimizeWindow(appId: string) {
    const win = windows.find(w => w.appId === appId);
    if (!win) return;

    win.isMinimized = true;
    win.isFocused = false;

    // Focus the next top window
    const visibleWindows = windows.filter(w => !w.isMinimized);
    if (visibleWindows.length > 0) {
      const topWindow = visibleWindows.reduce((a, b) => a.zIndex > b.zIndex ? a : b);
      topWindow.isFocused = true;
    }
  }

  function restoreWindow(appId: string) {
    const win = windows.find(w => w.appId === appId);
    if (!win) return;

    win.isMinimized = false;
    focusWindow(appId);
  }

  function maximizeWindow(appId: string) {
    const win = windows.find(w => w.appId === appId);
    if (!win || win.isDialog) return;

    if (win.isMaximized) {
      // Restore
      if (win.prevWidth !== undefined) win.width = win.prevWidth;
      if (win.prevHeight !== undefined) win.height = win.prevHeight;
      if (win.prevX !== undefined) win.x = win.prevX;
      if (win.prevY !== undefined) win.y = win.prevY;
      win.isMaximized = false;
      win.prevWidth = undefined;
      win.prevHeight = undefined;
      win.prevX = undefined;
      win.prevY = undefined;
    } else {
      // Maximize
      win.prevWidth = win.width;
      win.prevHeight = win.height;
      win.prevX = win.x;
      win.prevY = win.y;
      win.x = 0;
      win.y = 0;
      win.width = typeof window !== 'undefined' ? window.innerWidth : 800;
      win.height = typeof window !== 'undefined' ? window.innerHeight - 48 : 600;
      win.isMaximized = true;
    }
  }

  function updateWindowPosition(appId: string, x: number, y: number) {
    const win = windows.find(w => w.appId === appId);
    if (!win) return;

    win.x = x;
    win.y = y;

    // If maximized, unmaximize
    if (win.isMaximized) {
      win.isMaximized = false;
      if (win.prevWidth !== undefined) win.width = win.prevWidth;
      if (win.prevHeight !== undefined) win.height = win.prevHeight;
      win.prevWidth = undefined;
      win.prevHeight = undefined;
      win.prevX = undefined;
      win.prevY = undefined;
    }
  }

  function updateWindowSize(appId: string, width: number, height: number, x?: number, y?: number) {
    const win = windows.find(w => w.appId === appId);
    if (!win) return;

    win.width = Math.max(win.minWidth, width);
    win.height = Math.max(win.minHeight, height);
    if (x !== undefined) win.x = x;
    if (y !== undefined) win.y = y;

    // If maximized, unmaximize
    if (win.isMaximized) {
      win.isMaximized = false;
      win.prevWidth = undefined;
      win.prevHeight = undefined;
      win.prevX = undefined;
      win.prevY = undefined;
    }
  }

  function updateWindowTitle(appId: string, title: string) {
    const win = windows.find(w => w.appId === appId);
    if (win) win.title = title;
  }

  function pinApp(appId: string) {
    if (!pinnedApps.includes(appId)) {
      pinnedApps.push(appId);
    }
    const win = windows.find(w => w.appId === appId);
    if (win) win.pinned = true;
  }

  function unpinApp(appId: string) {
    const index = pinnedApps.indexOf(appId);
    if (index !== -1) {
      pinnedApps.splice(index, 1);
    }
    const win = windows.find(w => w.appId === appId);
    if (win) win.pinned = false;
  }

  function getWindow(appId: string): WindowState | undefined {
    return windows.find(w => w.appId === appId);
  }

  function isWindowOpen(appId: string): boolean {
    return windows.some(w => w.appId === appId);
  }

  return {
    get windows() { return windows; },
    get processStack() { return processStack; },
    get pinnedApps() { return pinnedApps; },
    get panelTiles() { return panelTiles; },
    openWindow,
    openExternalWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    restoreWindow,
    maximizeWindow,
    updateWindowPosition,
    updateWindowSize,
    updateWindowTitle,
    pinApp,
    unpinApp,
    getWindow,
    isWindowOpen
  };
}

export const windowsStore = createWindowsStore();
