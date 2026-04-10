<script lang="ts">
  import { Settings, Maximize, Minimize, LogOut, Power } from 'lucide-svelte';
  import { clickOutside } from '$lib/actions/clickOutside';
  import { APP_DEFINITIONS, type AppId } from '$lib/types/app';
  import { windowsStore, settingsStore } from '$lib/stores';

  interface Props {
    onClose: () => void;
    onAppClick: (appId: string) => void;
  }

  let { onClose, onAppClick }: Props = $props();

  // Settings is not shown in the drawer - it has its own button
  const apps = Object.values(APP_DEFINITIONS).filter(app => app.id !== 'settings');

  let isFullscreen = $state(false);

  function handleAppClick(appId: string) {
    onAppClick(appId);
    onClose();
  }

  function handleSettings() {
    windowsStore.openWindow('settings');
    onClose();
  }

  function handleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      isFullscreen = false;
    } else {
      document.documentElement.requestFullscreen();
      isFullscreen = true;
    }
    onClose();
  }

  function handleLogout() {
    // Will trigger login screen
    onClose();
    location.reload();
  }

  function handleShutdown() {
    document.body.style.opacity = '0';
    setTimeout(() => {
      document.body.style.opacity = '1';
    }, 2000);
    onClose();
  }
</script>

<div
  class="popover drawer"
  use:clickOutside={{ callback: onClose, exclude: ['.app-drawer'] }}
>
  <ul class="drawer-nav">
    {#each apps as app}
      <li>
        <button class="drawer-item" onclick={() => handleAppClick(app.id)}>
          <img class="drawer-item-icon" src={app.icon} alt="" />
          <span>{app.drawerLabel || app.name}</span>
        </button>
      </li>
    {/each}
  </ul>

  <div class="user-options">
    <button class="user-options-button" onclick={handleSettings} title="Settings">
      <Settings size={16} />
    </button>
    <button class="user-options-button" onclick={handleFullscreen} title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
      {#if isFullscreen}
        <Minimize size={16} />
      {:else}
        <Maximize size={16} />
      {/if}
    </button>
    <button class="user-options-button" onclick={handleLogout} title="Log Out">
      <LogOut size={16} />
    </button>
    <button class="user-options-button" onclick={handleShutdown} title="Power Off">
      <Power size={16} />
    </button>
  </div>
</div>

<style>
  .drawer {
    max-height: calc(100vh - 120px);
    overflow-y: auto;
  }

  .drawer-nav {
    margin-bottom: 8px;
  }

  .user-options {
    border-top: 1px solid rgba(var(--contrast-2-rgb), 0.1);
    padding-top: 8px;
    margin-top: 8px;
    display: flex;
    gap: 8px;
  }
</style>
