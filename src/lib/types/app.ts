export interface AppDefinition {
  id: string;
  name: string;
  drawerLabel?: string; // Different label for app drawer
  icon: string;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  resizable?: boolean;
  dialog?: boolean;
}

// Order matches original drawer order
export const APP_DEFINITIONS: Record<string, AppDefinition> = {
  intro: {
    id: 'intro',
    name: 'Welcome to flink-de',
    drawerLabel: 'Introduction',
    icon: '/assets/icons/default/apps/intro.svg',
    width: 960,
    height: 720
  },
  files: {
    id: 'files',
    name: 'File Manager (DEV)',
    drawerLabel: 'File Manager',
    icon: '/assets/icons/default/apps/files.svg',
    width: 675,
    height: 480
  },
  calc: {
    id: 'calc',
    name: 'Calculator',
    icon: '/assets/icons/default/apps/calc.svg',
    width: 380,
    height: 480,
    minWidth: 320,
    minHeight: 400,
    resizable: true
  },
  ed: {
    id: 'ed',
    name: 'Untitled',
    drawerLabel: 'Text Editor',
    icon: '/assets/icons/default/apps/ed.svg',
    width: 1024,
    height: 720
  },
  image: {
    id: 'image',
    name: 'Image Viewer',
    icon: '/assets/icons/default/apps/image.svg',
    width: 640,
    height: 480,
    minWidth: 480,
    minHeight: 360
  },
  term: {
    id: 'term',
    name: 'Terminal (DEV)',
    drawerLabel: 'Terminal',
    icon: '/assets/icons/default/apps/term.svg',
    width: 640,
    height: 480
  },
  web: {
    id: 'web',
    name: 'Browser (DEV)',
    drawerLabel: 'Browser',
    icon: '/assets/icons/default/apps/web.svg',
    width: 800,
    height: 500
  },
  paint: {
    id: 'paint',
    name: 'Untitled',
    drawerLabel: 'Paint',
    icon: '/assets/icons/default/apps/paint.svg',
    width: 900,
    height: 650
  },
  playground: {
    id: 'playground',
    name: 'Playground (alpha)',
    drawerLabel: 'Playground',
    icon: '/assets/icons/default/apps/playground.svg',
    width: 1024,
    height: 680,
    minWidth: 640,
    minHeight: 480
  },
  emu: {
    id: 'emu',
    name: 'Games',
    icon: '/assets/icons/default/apps/emu.svg',
    width: 780,
    height: 500
  },
  vscode: {
    id: 'vscode',
    name: 'Visual Studio Code',
    drawerLabel: 'Code',
    icon: '/assets/icons/default/apps/vscode.svg',
    width: 800,
    height: 500
  },
  run: {
    id: 'run',
    name: 'Run',
    icon: '/assets/icons/default/apps/run.svg',
    width: 340,
    height: 320,
    resizable: false,
    dialog: true
  },
  settings: {
    id: 'settings',
    name: 'Settings',
    icon: '/assets/icons/default/apps/settings.svg',
    width: 970,
    height: 700,
    minWidth: 480,
    minHeight: 480
  }
};

export const APP_IDS = Object.keys(APP_DEFINITIONS) as AppId[];
export type AppId = keyof typeof APP_DEFINITIONS;
