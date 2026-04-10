<script lang="ts">
  import { User, Monitor, Code, Info, Volume2, Bell, Accessibility, Keyboard, HardDrive, Download, Upload, RotateCcw } from 'lucide-svelte';
  import { settingsStore } from '$lib/stores';
  import { ACCENT_COLORS, WALLPAPERS, KEYBOARD_SHORTCUTS } from '$lib/types/settings';

  interface Props {
    windowId: string;
  }

  let { windowId }: Props = $props();

  type Tab = 'account' | 'appearance' | 'display' | 'sound' | 'notifications' | 'accessibility' | 'shortcuts' | 'storage' | 'customize' | 'about';
  let activeTab = $state<Tab>('account');

  // Form values
  let userName = $state(settingsStore.settings.userName);
  let userAvatar = $state(settingsStore.settings.userAvatar);
  let customFont = $state(settingsStore.settings.customFont);
  let customCss = $state(settingsStore.settings.customCss);
  let bgUrl = $state('');
  let bgSize = $state<'cover' | 'contain'>('cover');
  let bgPos = $state<'top' | 'left' | 'center'>('center');

  // Display settings
  let uiScale = $state(settingsStore.settings.uiScale);
  let animations = $state(settingsStore.settings.animations);
  let reduceMotion = $state(settingsStore.settings.reduceMotion);

  // Sound settings
  let masterVolume = $state(settingsStore.settings.masterVolume);
  let systemSounds = $state(settingsStore.settings.systemSounds);
  let notificationSounds = $state(settingsStore.settings.notificationSounds);

  // Notification settings
  let notifications = $state(settingsStore.settings.notifications);
  let notificationPosition = $state(settingsStore.settings.notificationPosition);

  // Accessibility settings
  let highContrast = $state(settingsStore.settings.highContrast);
  let largeText = $state(settingsStore.settings.largeText);

  // Import/Export
  let importText = $state('');
  let showImportDialog = $state(false);
  let importError = $state('');

  // Storage
  let storageUsage = $derived(settingsStore.getStorageUsage());

  // Shortcuts filter
  let shortcutFilter = $state('');
  let filteredShortcuts = $derived(
    KEYBOARD_SHORTCUTS.filter(s =>
      s.action.toLowerCase().includes(shortcutFilter.toLowerCase()) ||
      s.keys.toLowerCase().includes(shortcutFilter.toLowerCase())
    )
  );

  const tabs = [
    { id: 'account' as const, label: 'Account', icon: User },
    { id: 'appearance' as const, label: 'Appearance', icon: Monitor },
    { id: 'display' as const, label: 'Display', icon: Monitor },
    { id: 'sound' as const, label: 'Sound', icon: Volume2 },
    { id: 'notifications' as const, label: 'Notifications', icon: Bell },
    { id: 'accessibility' as const, label: 'Accessibility', icon: Accessibility },
    { id: 'shortcuts' as const, label: 'Shortcuts', icon: Keyboard },
    { id: 'storage' as const, label: 'Storage', icon: HardDrive },
    { id: 'customize' as const, label: 'Customize', icon: Code },
    { id: 'about' as const, label: 'About', icon: Info }
  ];

  function selectTab(tab: Tab) {
    activeTab = tab;
  }

  function applyUser() {
    settingsStore.setUser(userName, userAvatar);
  }

  function applyCustomization() {
    settingsStore.setCustomization(customFont || undefined, customCss || undefined);
    if (customFont) {
      document.body.style.fontFamily = customFont;
    } else {
      document.body.style.fontFamily = '';
    }
  }

  function setTheme(theme: 'light' | 'dark') {
    settingsStore.setTheme(theme);
  }

  function setAccent(rgb: string) {
    settingsStore.setAccent(rgb);
  }

  function setWallpaper(value: string) {
    settingsStore.setBackground(value, bgSize, bgPos);
  }

  function applyCustomBackground() {
    if (bgUrl) {
      settingsStore.setBackground(`url('${bgUrl}')`, bgSize, bgPos);
    }
  }

  function randomBackground() {
    settingsStore.generateRandomBackground();
  }

  function applyDisplaySettings() {
    settingsStore.setDisplaySettings({ uiScale, animations, reduceMotion });
    // Apply UI scale
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize = `${uiScale}%`;
    }
  }

  function applySoundSettings() {
    settingsStore.setSoundSettings({ masterVolume, systemSounds, notificationSounds });
  }

  function applyNotificationSettings() {
    settingsStore.setNotificationSettings({ notifications, notificationPosition });
  }

  function applyAccessibilitySettings() {
    settingsStore.setAccessibilitySettings({ highContrast, largeText });
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('high-contrast', highContrast);
      document.body.classList.toggle('large-text', largeText);
    }
  }

  function exportSettings() {
    const json = settingsStore.exportSettings();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flink-de-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport() {
    importError = '';
    if (!importText.trim()) {
      importError = 'Please paste settings JSON';
      return;
    }
    const success = settingsStore.importSettings(importText);
    if (success) {
      showImportDialog = false;
      importText = '';
      // Refresh local state
      userName = settingsStore.settings.userName;
      userAvatar = settingsStore.settings.userAvatar;
      customFont = settingsStore.settings.customFont;
      customCss = settingsStore.settings.customCss;
      uiScale = settingsStore.settings.uiScale;
      animations = settingsStore.settings.animations;
      reduceMotion = settingsStore.settings.reduceMotion;
      masterVolume = settingsStore.settings.masterVolume;
      systemSounds = settingsStore.settings.systemSounds;
      notificationSounds = settingsStore.settings.notificationSounds;
      notifications = settingsStore.settings.notifications;
      notificationPosition = settingsStore.settings.notificationPosition;
      highContrast = settingsStore.settings.highContrast;
      largeText = settingsStore.settings.largeText;
    } else {
      importError = 'Invalid settings JSON';
    }
  }

  function resetToDefaults() {
    if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
      settingsStore.resetToDefaults();
      // Refresh local state
      userName = settingsStore.settings.userName;
      userAvatar = settingsStore.settings.userAvatar;
      customFont = settingsStore.settings.customFont;
      customCss = settingsStore.settings.customCss;
      uiScale = settingsStore.settings.uiScale;
      animations = settingsStore.settings.animations;
      reduceMotion = settingsStore.settings.reduceMotion;
      masterVolume = settingsStore.settings.masterVolume;
      systemSounds = settingsStore.settings.systemSounds;
      notificationSounds = settingsStore.settings.notificationSounds;
      notifications = settingsStore.settings.notifications;
      notificationPosition = settingsStore.settings.notificationPosition;
      highContrast = settingsStore.settings.highContrast;
      largeText = settingsStore.settings.largeText;
      // Reset body styles
      document.body.style.fontFamily = '';
      document.documentElement.style.fontSize = '';
      document.body.classList.remove('high-contrast', 'large-text');
    }
  }

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearStorage() {
    if (confirm('Are you sure you want to clear all stored data? This will reset all settings and remove saved data.')) {
      localStorage.clear();
      settingsStore.resetToDefaults();
      location.reload();
    }
  }
</script>

<div class="flex-container">
  <div class="sidebar">
    <ul class="sidebar-nav">
      {#each tabs as tab}
        <li>
          <button
            class="sidebar-item"
            class:active={activeTab === tab.id}
            onclick={() => selectTab(tab.id)}
          >
            <svelte:component this={tab.icon} size={16} class="mr-10" />
            {tab.label}
          </button>
        </li>
      {/each}
    </ul>
  </div>

  <div class="settings-content padded-lg" style="flex: 1; overflow-y: auto;">

    {#if activeTab === 'account'}
      <div class="settings-row">
        <div class="settings-avatar-container">
          <div class="settings-avatar-circle">
            <img class="settings-avatar wh-100" src={settingsStore.settings.userAvatar || '/assets/icons/default/actions/user.svg'} alt="Avatar" />
          </div>
        </div>
      </div>

      <div class="settings-row">
        <div class="form-control">
          <label for="user-username">Username</label>
          <input
            id="user-username"
            type="text"
            class="input-box"
            bind:value={userName}
          />
        </div>

        <div class="form-control">
          <label for="user-avatar">Avatar URL</label>
          <input
            id="user-avatar"
            type="text"
            class="input-box"
            bind:value={userAvatar}
            placeholder="https://example.com/avatar.png"
          />
        </div>

        <div class="text-right">
          <button class="button" onclick={applyUser}>Apply</button>
        </div>
      </div>

    {:else if activeTab === 'appearance'}
      <div class="settings-row">
        <h3>Theme</h3>
        <div class="settings-appearance-current">
          <div
            class="bg-thumbnail active"
            class:selected={settingsStore.settings.theme === 'light'}
            style="background-color: #fafafa;"
            onclick={() => setTheme('light')}
            role="button"
            tabindex="0"
          >
            <div class="bg-thumbnail-active-window" style="background-color: #efefef;">
              <div class="bg-placeholder" style="background-color: #ccc;"></div>
              <div class="bg-placeholder" style="background-color: #ddd;"></div>
            </div>
            <div class="bg-thumbnail-active-panel" style="background-color: rgba(238,238,238,0.75);"></div>
          </div>
          <div
            class="bg-thumbnail active"
            class:selected={settingsStore.settings.theme === 'dark'}
            style="background-color: #333333;"
            onclick={() => setTheme('dark')}
            role="button"
            tabindex="0"
          >
            <div class="bg-thumbnail-active-window" style="background-color: #3b3b3b;">
              <div class="bg-placeholder" style="background-color: #555;"></div>
              <div class="bg-placeholder" style="background-color: #444;"></div>
            </div>
            <div class="bg-thumbnail-active-panel" style="background-color: rgba(17,17,17,0.75);"></div>
          </div>
        </div>
        <div class="text-center">
          <span class="bg-theme-label">Light</span>
          <span class="bg-theme-label" style="margin-left: 100px;">Dark</span>
        </div>
      </div>

      <div class="settings-row">
        <h3>Accent Color</h3>
        <div class="settings-appearance-current">
          {#each ACCENT_COLORS as color}
            <button
              class="bg-accent"
              class:selected={settingsStore.settings.accentRgb === color.value}
              style="background-color: rgb({color.value});"
              onclick={() => setAccent(color.value)}
              title={color.name}
            ></button>
          {/each}
          <input
            type="color"
            class="bg-accent custom"
            value={settingsStore.settings.accent}
            oninput={(e) => {
              const hex = (e.target as HTMLInputElement).value;
              const r = parseInt(hex.slice(1,3), 16);
              const g = parseInt(hex.slice(3,5), 16);
              const b = parseInt(hex.slice(5,7), 16);
              setAccent(`${r}, ${g}, ${b}`);
            }}
          />
        </div>
      </div>

      <div class="settings-row">
        <h3>Background</h3>
        <div class="settings-appearance-current">
          {#each WALLPAPERS as wallpaper}
            <div
              class="bg-thumbnail"
              class:selected={settingsStore.settings.bgImage === wallpaper.value}
              style="background-image: {wallpaper.value};"
              onclick={() => setWallpaper(wallpaper.value)}
              role="button"
              tabindex="0"
              title={wallpaper.name}
            ></div>
          {/each}
        </div>

        <div class="form-control">
          <label for="bg-url">Custom Image URL</label>
          <input
            id="bg-url"
            type="text"
            class="input-box"
            bind:value={bgUrl}
            placeholder="https://example.com/wallpaper.jpg"
          />
        </div>

        <div class="form-control">
          <label for="bg-size">Size</label>
          <select id="bg-size" class="select-box" bind:value={bgSize}>
            <option value="cover">Cover</option>
            <option value="contain">Contain</option>
          </select>
        </div>

        <div class="form-control">
          <label for="bg-pos">Position</label>
          <select id="bg-pos" class="select-box" bind:value={bgPos}>
            <option value="center">Center</option>
            <option value="top">Top</option>
            <option value="left">Left</option>
          </select>
        </div>

        <div class="d-flex" style="gap: 8px; justify-content: flex-end;">
          <button class="button" onclick={randomBackground}>Random</button>
          <button class="button" onclick={applyCustomBackground}>Apply</button>
        </div>
      </div>

    {:else if activeTab === 'display'}
      <div class="settings-row">
        <h3>UI Scale</h3>
        <div class="form-control">
          <label for="ui-scale">Scale ({uiScale}%)</label>
          <input
            id="ui-scale"
            type="range"
            min="75"
            max="150"
            step="5"
            bind:value={uiScale}
            class="slider"
          />
          <div class="d-flex" style="justify-content: space-between; font-size: 12px; color: var(--text-secondary);">
            <span>75%</span>
            <span>100%</span>
            <span>150%</span>
          </div>
        </div>
      </div>

      <div class="settings-row">
        <h3>Animations</h3>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={animations} />
            <span>Enable window animations</span>
          </label>
        </div>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={reduceMotion} />
            <span>Reduce motion (minimize animation effects)</span>
          </label>
        </div>
      </div>

      <div class="text-right">
        <button class="button" onclick={applyDisplaySettings}>Apply</button>
      </div>

    {:else if activeTab === 'sound'}
      <div class="settings-row">
        <h3>Volume</h3>
        <div class="form-control">
          <label for="master-volume">Master Volume ({masterVolume}%)</label>
          <input
            id="master-volume"
            type="range"
            min="0"
            max="100"
            bind:value={masterVolume}
            class="slider"
          />
        </div>
      </div>

      <div class="settings-row">
        <h3>Sound Effects</h3>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={systemSounds} />
            <span>System sounds (clicks, alerts)</span>
          </label>
        </div>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={notificationSounds} />
            <span>Notification sounds</span>
          </label>
        </div>
      </div>

      <div class="text-right">
        <button class="button" onclick={applySoundSettings}>Apply</button>
      </div>

    {:else if activeTab === 'notifications'}
      <div class="settings-row">
        <h3>Notifications</h3>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={notifications} />
            <span>Enable notifications</span>
          </label>
        </div>
      </div>

      <div class="settings-row">
        <h3>Position</h3>
        <div class="form-control">
          <label for="notification-position">Notification position</label>
          <select id="notification-position" class="select-box" bind:value={notificationPosition}>
            <option value="top-right">Top Right</option>
            <option value="top-left">Top Left</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
          </select>
        </div>
      </div>

      <div class="text-right">
        <button class="button" onclick={applyNotificationSettings}>Apply</button>
      </div>

    {:else if activeTab === 'accessibility'}
      <div class="settings-row">
        <h3>Visual</h3>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={highContrast} />
            <span>High contrast mode</span>
          </label>
        </div>
        <div class="form-control">
          <label class="toggle-label">
            <input type="checkbox" bind:checked={largeText} />
            <span>Large text</span>
          </label>
        </div>
      </div>

      <div class="text-right">
        <button class="button" onclick={applyAccessibilitySettings}>Apply</button>
      </div>

    {:else if activeTab === 'shortcuts'}
      <div class="settings-row">
        <h3>Keyboard Shortcuts</h3>
        <div class="form-control">
          <input
            type="text"
            class="input-box"
            placeholder="Search shortcuts..."
            bind:value={shortcutFilter}
          />
        </div>
      </div>

      <div class="settings-row">
        <div class="shortcuts-list">
          {#each filteredShortcuts as shortcut}
            <div class="shortcut-item">
              <span class="shortcut-action">{shortcut.action}</span>
              <kbd class="shortcut-keys">{shortcut.keys}</kbd>
            </div>
          {/each}
        </div>
      </div>

    {:else if activeTab === 'storage'}
      <div class="settings-row">
        <h3>Storage Usage</h3>
        <div class="storage-bar">
          <div class="storage-used" style="width: {Math.min(storageUsage.percentage, 100)}%;"></div>
        </div>
        <p class="storage-info">
          {formatBytes(storageUsage.used)} of {formatBytes(storageUsage.total)} used ({storageUsage.percentage.toFixed(2)}%)
        </p>
      </div>

      <div class="settings-row">
        <h3>Data Management</h3>
        <div class="d-flex" style="gap: 8px; flex-wrap: wrap;">
          <button class="button" onclick={exportSettings}>
            <Download size={16} class="mr-5" />
            Export Settings
          </button>
          <button class="button" onclick={() => showImportDialog = true}>
            <Upload size={16} class="mr-5" />
            Import Settings
          </button>
          <button class="button button-danger" onclick={clearStorage}>
            Clear All Data
          </button>
        </div>
      </div>

      <div class="settings-row">
        <h3>Reset</h3>
        <button class="button button-danger" onclick={resetToDefaults}>
          <RotateCcw size={16} class="mr-5" />
          Reset to Defaults
        </button>
        <p class="text-muted" style="margin-top: 8px; font-size: 12px;">
          This will reset all settings to their default values. Your files and data will not be affected.
        </p>
      </div>

      {#if showImportDialog}
        <div class="import-dialog">
          <h4>Import Settings</h4>
          <p>Paste your settings JSON below:</p>
          <textarea
            class="input-box"
            rows="8"
            bind:value={importText}
            placeholder="Paste JSON settings here..."
          ></textarea>
          {#if importError}
            <p class="error-text">{importError}</p>
          {/if}
          <div class="d-flex" style="gap: 8px; justify-content: flex-end; margin-top: 8px;">
            <button class="button" onclick={() => { showImportDialog = false; importText = ''; importError = ''; }}>
              Cancel
            </button>
            <button class="button button-primary" onclick={handleImport}>
              Import
            </button>
          </div>
        </div>
      {/if}

    {:else if activeTab === 'customize'}
      <div class="settings-row">
        <h3>Custom Font</h3>
        <div class="form-control">
          <label for="custom-font">Font Family</label>
          <input
            id="custom-font"
            type="text"
            class="input-box"
            bind:value={customFont}
            placeholder="e.g., Arial, Helvetica, sans-serif"
          />
        </div>
      </div>

      <div class="settings-row">
        <h3>Custom Stylesheet</h3>
        <div class="form-control">
          <label for="custom-css">CSS URL</label>
          <input
            id="custom-css"
            type="text"
            class="input-box"
            bind:value={customCss}
            placeholder="https://example.com/custom.css"
          />
        </div>

        <div class="text-right">
          <button class="button" onclick={applyCustomization}>Apply</button>
        </div>
      </div>

    {:else if activeTab === 'about'}
      <div class="settings-row text-center">
        <img class="system-icon" src="/assets/logo/icon.svg" alt="flink-de" />
        <h2 class="system-name">flink-de</h2>
        <p class="system-version">Version 2025.5.1 Dev</p>
        <p>A fake operating system/desktop environment simulator</p>
        <p>Built with Svelte 5</p>
      </div>

      <div class="settings-row">
        <h3>Credits</h3>
        <p>Icons: Papirus Icon Theme + Lucide</p>
        <p>Original: flink-de by the flink-de team</p>
      </div>

      <div class="settings-row">
        <h3>System Information</h3>
        <div class="system-info-grid">
          <div class="info-item">
            <span class="info-label">Platform</span>
            <span class="info-value">{typeof navigator !== 'undefined' ? navigator.platform : 'Unknown'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Browser</span>
            <span class="info-value">{typeof navigator !== 'undefined' ? navigator.userAgent.split(' ').pop() : 'Unknown'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Screen</span>
            <span class="info-value">{typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : 'Unknown'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Language</span>
            <span class="info-value">{typeof navigator !== 'undefined' ? navigator.language : 'Unknown'}</span>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .slider {
    width: 100%;
    height: 4px;
    appearance: none;
    background: var(--bg-secondary);
    border-radius: 2px;
    outline: none;
  }

  .slider::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: rgb(var(--accent));
    cursor: pointer;
  }

  .toggle-label {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }

  .toggle-label input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: rgb(var(--accent));
  }

  .shortcuts-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 300px;
    overflow-y: auto;
  }

  .shortcut-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--bg-secondary);
    border-radius: 4px;
  }

  .shortcut-action {
    font-size: 13px;
  }

  .shortcut-keys {
    font-family: monospace;
    font-size: 12px;
    padding: 2px 8px;
    background: var(--bg-tertiary, rgba(0,0,0,0.2));
    border-radius: 3px;
    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .storage-bar {
    width: 100%;
    height: 8px;
    background: var(--bg-secondary);
    border-radius: 4px;
    overflow: hidden;
  }

  .storage-used {
    height: 100%;
    background: rgb(var(--accent));
    transition: width 0.3s;
  }

  .storage-info {
    margin-top: 8px;
    font-size: 12px;
    color: var(--text-secondary);
  }

  .import-dialog {
    margin-top: 16px;
    padding: 16px;
    background: var(--bg-secondary);
    border-radius: 8px;
    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
  }

  .import-dialog h4 {
    margin: 0 0 8px 0;
  }

  .import-dialog textarea {
    width: 100%;
    font-family: monospace;
    font-size: 12px;
    resize: vertical;
  }

  .error-text {
    color: #dc3545;
    font-size: 12px;
    margin-top: 4px;
  }

  .text-muted {
    color: var(--text-secondary);
  }

  .system-info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .info-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .info-label {
    font-size: 11px;
    color: var(--text-secondary);
    text-transform: uppercase;
  }

  .info-value {
    font-size: 13px;
    word-break: break-all;
  }

  .mr-5 {
    margin-right: 5px;
  }
</style>
