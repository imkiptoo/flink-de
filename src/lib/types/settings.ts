export interface Settings {
  theme: 'light' | 'dark';
  accent: string;
  accentRgb: string;
  bgImage: string;
  bgSize: 'cover' | 'contain';
  bgPos: 'top' | 'left' | 'center';
  userName: string;
  userAvatar: string;
  customFont: string;
  customCss: string;
  visited: boolean;
  // Display settings
  uiScale: number;
  animations: boolean;
  reduceMotion: boolean;
  // Sound settings
  masterVolume: number;
  systemSounds: boolean;
  notificationSounds: boolean;
  // Notification settings
  notifications: boolean;
  notificationPosition: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  // Accessibility
  highContrast: boolean;
  largeText: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  accent: '#0088ff',
  accentRgb: '0, 136, 255',
  bgImage: '',
  bgSize: 'cover',
  bgPos: 'center',
  userName: 'user',
  userAvatar: '',
  customFont: '',
  customCss: '',
  visited: false,
  // Display settings
  uiScale: 100,
  animations: true,
  reduceMotion: false,
  // Sound settings
  masterVolume: 80,
  systemSounds: true,
  notificationSounds: true,
  // Notification settings
  notifications: true,
  notificationPosition: 'top-right',
  // Accessibility
  highContrast: false,
  largeText: false
};

export const KEYBOARD_SHORTCUTS = [
  { action: 'Close window', keys: 'Alt + F4' },
  { action: 'Minimize window', keys: 'Super + Down' },
  { action: 'Maximize window', keys: 'Super + Up' },
  { action: 'Move window left', keys: 'Super + Left' },
  { action: 'Move window right', keys: 'Super + Right' },
  { action: 'Show app drawer', keys: 'Super' },
  { action: 'Switch windows', keys: 'Alt + Tab' },
  { action: 'Open terminal', keys: 'Ctrl + Alt + T' },
  { action: 'Open file manager', keys: 'Super + E' },
  { action: 'Lock screen', keys: 'Super + L' },
  { action: 'Take screenshot', keys: 'Print Screen' },
  { action: 'Copy', keys: 'Ctrl + C' },
  { action: 'Paste', keys: 'Ctrl + V' },
  { action: 'Cut', keys: 'Ctrl + X' },
  { action: 'Undo', keys: 'Ctrl + Z' },
  { action: 'Redo', keys: 'Ctrl + Shift + Z' },
  { action: 'Select all', keys: 'Ctrl + A' },
  { action: 'Find', keys: 'Ctrl + F' },
  { action: 'Save', keys: 'Ctrl + S' },
  { action: 'New', keys: 'Ctrl + N' }
];

export const ACCENT_COLORS = [
  { name: 'Blue', value: '0, 136, 255' },
  { name: 'Purple', value: '136, 0, 255' },
  { name: 'Pink', value: '255, 0, 136' },
  { name: 'Red', value: '255, 68, 68' },
  { name: 'Orange', value: '255, 136, 0' },
  { name: 'Yellow', value: '255, 204, 0' },
  { name: 'Green', value: '68, 204, 68' },
  { name: 'Teal', value: '0, 204, 170' }
];

export const WALLPAPERS = [
  // Gradients
  { name: 'Teal', value: 'linear-gradient(rgb(54, 193, 220), rgb(54, 234, 162))' },
  { name: 'Pink', value: 'linear-gradient(rgb(220, 113, 174), rgb(188, 138, 232))' },
  { name: 'Purple', value: 'linear-gradient(rgb(49, 161, 215), rgb(221, 32, 245))' },
  { name: 'Dark', value: 'linear-gradient(rgb(34, 34, 34), rgb(68, 68, 68))' },
  // Images
  { name: 'Honeywave', value: "url('/assets/wallpapers/Honeywave.jpg')" },
  { name: 'Ice Cold', value: "url('/assets/wallpapers/IceCold.png')" },
  { name: 'Milky Way', value: "url('/assets/wallpapers/MilkyWay.png')" },
  { name: 'Summer', value: "url('/assets/wallpapers/Summer.jpg')" }
];
