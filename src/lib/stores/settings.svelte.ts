import { DEFAULT_SETTINGS, type Settings } from '$lib/types/settings';

const STORAGE_KEYS = {
  theme: 'theme',
  accent: 'accent',
  bgImage: 'bgImage',
  bgSize: 'bgSize',
  bgPos: 'bgPos',
  userName: 'userName',
  userAvatar: 'userAvatar',
  customFont: 'customFont',
  customCss: 'customCss',
  visited: 'visited',
  uiScale: 'uiScale',
  animations: 'animations',
  reduceMotion: 'reduceMotion',
  masterVolume: 'masterVolume',
  systemSounds: 'systemSounds',
  notificationSounds: 'notificationSounds',
  notifications: 'notifications',
  notificationPosition: 'notificationPosition',
  highContrast: 'highContrast',
  largeText: 'largeText'
} as const;

function createSettingsStore() {
  let settings = $state<Settings>({ ...DEFAULT_SETTINGS });

  function loadFromLocalStorage() {
    if (typeof window === 'undefined') return;

    const theme = localStorage.getItem(STORAGE_KEYS.theme);
    if (theme === 'light' || theme === 'dark') {
      settings.theme = theme;
    }

    const accent = localStorage.getItem(STORAGE_KEYS.accent);
    if (accent) {
      settings.accentRgb = accent;
      settings.accent = `rgb(${accent})`;
    }

    const bgImage = localStorage.getItem(STORAGE_KEYS.bgImage);
    if (bgImage) settings.bgImage = bgImage;

    const bgSize = localStorage.getItem(STORAGE_KEYS.bgSize);
    if (bgSize === 'cover' || bgSize === 'contain') {
      settings.bgSize = bgSize;
    }

    const bgPos = localStorage.getItem(STORAGE_KEYS.bgPos);
    if (bgPos === 'top' || bgPos === 'left' || bgPos === 'center') {
      settings.bgPos = bgPos;
    }

    const userName = localStorage.getItem(STORAGE_KEYS.userName);
    if (userName) settings.userName = userName;

    const userAvatar = localStorage.getItem(STORAGE_KEYS.userAvatar);
    if (userAvatar) settings.userAvatar = userAvatar;

    const customFont = localStorage.getItem(STORAGE_KEYS.customFont);
    if (customFont) settings.customFont = customFont;

    const customCss = localStorage.getItem(STORAGE_KEYS.customCss);
    if (customCss) settings.customCss = customCss;

    const visited = localStorage.getItem(STORAGE_KEYS.visited);
    if (visited === 'true') settings.visited = true;

    // Display settings
    const uiScale = localStorage.getItem(STORAGE_KEYS.uiScale);
    if (uiScale) settings.uiScale = parseInt(uiScale, 10);

    const animations = localStorage.getItem(STORAGE_KEYS.animations);
    if (animations !== null) settings.animations = animations === 'true';

    const reduceMotion = localStorage.getItem(STORAGE_KEYS.reduceMotion);
    if (reduceMotion !== null) settings.reduceMotion = reduceMotion === 'true';

    // Sound settings
    const masterVolume = localStorage.getItem(STORAGE_KEYS.masterVolume);
    if (masterVolume) settings.masterVolume = parseInt(masterVolume, 10);

    const systemSounds = localStorage.getItem(STORAGE_KEYS.systemSounds);
    if (systemSounds !== null) settings.systemSounds = systemSounds === 'true';

    const notificationSounds = localStorage.getItem(STORAGE_KEYS.notificationSounds);
    if (notificationSounds !== null) settings.notificationSounds = notificationSounds === 'true';

    // Notification settings
    const notifications = localStorage.getItem(STORAGE_KEYS.notifications);
    if (notifications !== null) settings.notifications = notifications === 'true';

    const notificationPosition = localStorage.getItem(STORAGE_KEYS.notificationPosition);
    if (notificationPosition && ['top-right', 'top-left', 'bottom-right', 'bottom-left'].includes(notificationPosition)) {
      settings.notificationPosition = notificationPosition as Settings['notificationPosition'];
    }

    // Accessibility
    const highContrast = localStorage.getItem(STORAGE_KEYS.highContrast);
    if (highContrast !== null) settings.highContrast = highContrast === 'true';

    const largeText = localStorage.getItem(STORAGE_KEYS.largeText);
    if (largeText !== null) settings.largeText = largeText === 'true';
  }

  function setTheme(theme: 'light' | 'dark') {
    settings.theme = theme;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    }
  }

  function setAccent(rgb: string) {
    settings.accentRgb = rgb;
    settings.accent = `rgb(${rgb})`;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.accent, rgb);
    }
  }

  function setBackground(image: string, size?: 'cover' | 'contain', pos?: 'top' | 'left' | 'center') {
    settings.bgImage = image;
    if (size) settings.bgSize = size;
    if (pos) settings.bgPos = pos;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.bgImage, image);
      if (size) localStorage.setItem(STORAGE_KEYS.bgSize, size);
      if (pos) localStorage.setItem(STORAGE_KEYS.bgPos, pos);
    }
  }

  function setUser(name: string, avatar?: string) {
    settings.userName = name;
    if (avatar !== undefined) settings.userAvatar = avatar;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.userName, name);
      if (avatar !== undefined) localStorage.setItem(STORAGE_KEYS.userAvatar, avatar);
    }
  }

  function setCustomization(font?: string, css?: string) {
    if (font !== undefined) settings.customFont = font;
    if (css !== undefined) settings.customCss = css;
    if (typeof window !== 'undefined') {
      if (font !== undefined) {
        if (font) localStorage.setItem(STORAGE_KEYS.customFont, font);
        else localStorage.removeItem(STORAGE_KEYS.customFont);
      }
      if (css !== undefined) {
        if (css) localStorage.setItem(STORAGE_KEYS.customCss, css);
        else localStorage.removeItem(STORAGE_KEYS.customCss);
      }
    }
  }

  function setVisited() {
    settings.visited = true;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.visited, 'true');
    }
  }

  function setDisplaySettings(options: { uiScale?: number; animations?: boolean; reduceMotion?: boolean }) {
    if (options.uiScale !== undefined) {
      settings.uiScale = options.uiScale;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.uiScale, options.uiScale.toString());
      }
    }
    if (options.animations !== undefined) {
      settings.animations = options.animations;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.animations, options.animations.toString());
      }
    }
    if (options.reduceMotion !== undefined) {
      settings.reduceMotion = options.reduceMotion;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.reduceMotion, options.reduceMotion.toString());
      }
    }
  }

  function setSoundSettings(options: { masterVolume?: number; systemSounds?: boolean; notificationSounds?: boolean }) {
    if (options.masterVolume !== undefined) {
      settings.masterVolume = options.masterVolume;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.masterVolume, options.masterVolume.toString());
      }
    }
    if (options.systemSounds !== undefined) {
      settings.systemSounds = options.systemSounds;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.systemSounds, options.systemSounds.toString());
      }
    }
    if (options.notificationSounds !== undefined) {
      settings.notificationSounds = options.notificationSounds;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.notificationSounds, options.notificationSounds.toString());
      }
    }
  }

  function setNotificationSettings(options: { notifications?: boolean; notificationPosition?: Settings['notificationPosition'] }) {
    if (options.notifications !== undefined) {
      settings.notifications = options.notifications;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.notifications, options.notifications.toString());
      }
    }
    if (options.notificationPosition !== undefined) {
      settings.notificationPosition = options.notificationPosition;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.notificationPosition, options.notificationPosition);
      }
    }
  }

  function setAccessibilitySettings(options: { highContrast?: boolean; largeText?: boolean }) {
    if (options.highContrast !== undefined) {
      settings.highContrast = options.highContrast;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.highContrast, options.highContrast.toString());
      }
    }
    if (options.largeText !== undefined) {
      settings.largeText = options.largeText;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.largeText, options.largeText.toString());
      }
    }
  }

  function generateRandomBackground(): string {
    const letters = '0123456789ABCDEF';
    let c1 = '#', c2 = '#';
    for (let i = 0; i < 6; i++) {
      c1 += letters[Math.floor(Math.random() * 16)];
      c2 += letters[Math.floor(Math.random() * 16)];
    }
    const gradient = `linear-gradient(${c1}, ${c2})`;
    setBackground(gradient);
    return gradient;
  }

  function resetToDefaults() {
    if (typeof window !== 'undefined') {
      // Clear all settings from localStorage
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    }
    // Reset state to defaults
    Object.assign(settings, { ...DEFAULT_SETTINGS });
  }

  function exportSettings(): string {
    return JSON.stringify(settings, null, 2);
  }

  function importSettings(json: string): boolean {
    try {
      const imported = JSON.parse(json);
      // Validate and apply each setting
      if (imported.theme === 'light' || imported.theme === 'dark') {
        setTheme(imported.theme);
      }
      if (imported.accentRgb) setAccent(imported.accentRgb);
      if (imported.bgImage) setBackground(imported.bgImage, imported.bgSize, imported.bgPos);
      if (imported.userName) setUser(imported.userName, imported.userAvatar);
      if (imported.customFont !== undefined || imported.customCss !== undefined) {
        setCustomization(imported.customFont, imported.customCss);
      }
      setDisplaySettings({
        uiScale: imported.uiScale,
        animations: imported.animations,
        reduceMotion: imported.reduceMotion
      });
      setSoundSettings({
        masterVolume: imported.masterVolume,
        systemSounds: imported.systemSounds,
        notificationSounds: imported.notificationSounds
      });
      setNotificationSettings({
        notifications: imported.notifications,
        notificationPosition: imported.notificationPosition
      });
      setAccessibilitySettings({
        highContrast: imported.highContrast,
        largeText: imported.largeText
      });
      return true;
    } catch {
      return false;
    }
  }

  function getStorageUsage(): { used: number; total: number; percentage: number } {
    if (typeof window === 'undefined') {
      return { used: 0, total: 5 * 1024 * 1024, percentage: 0 };
    }

    let used = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        used += localStorage.getItem(key)?.length || 0;
      }
    }
    // localStorage typically has a 5MB limit
    const total = 5 * 1024 * 1024;
    return {
      used,
      total,
      percentage: (used / total) * 100
    };
  }

  return {
    get settings() { return settings; },
    loadFromLocalStorage,
    setTheme,
    setAccent,
    setBackground,
    setUser,
    setCustomization,
    setVisited,
    setDisplaySettings,
    setSoundSettings,
    setNotificationSettings,
    setAccessibilitySettings,
    generateRandomBackground,
    resetToDefaults,
    exportSettings,
    importSettings,
    getStorageUsage
  };
}

export const settingsStore = createSettingsStore();
